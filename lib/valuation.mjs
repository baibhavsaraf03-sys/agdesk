/**
 * Discounted cash flow (VAL screen). Inputs come from the company's own SEC
 * filings (XBRL company facts, free, no key) and a delayed Yahoo price; the
 * sums are pure functions so the screen can redo them as the visitor moves
 * the assumptions. A DCF is a way of asking what you must believe for a
 * price to make sense, not a forecast; the screen says so.
 */
import { sec, yahooDaily } from "./sec.mjs";
import { annual, cikFor } from "./debate.mjs";

const REVENUE = ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet", "RevenueFromContractWithCustomerIncludingAssessedTax"];
const T = {
  opCash: ["NetCashProvidedByUsedInOperatingActivities"],
  capex: ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets", "PaymentsToAcquirePropertyPlantAndEquipmentAndIntangibleAssets"],
  cash: ["CashAndCashEquivalentsAtCarryingValue", "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents"],
  securities: ["MarketableSecuritiesCurrent", "AvailableForSaleSecuritiesDebtSecuritiesCurrent", "ShortTermInvestments", "AvailableForSaleSecuritiesCurrent"],
  debt: ["LongTermDebtNoncurrent", "LongTermDebt", "LongTermDebtAndCapitalLeaseObligations", "LongTermDebtAndFinanceLeaseObligationsNoncurrent", "LongTermNotesPayable", "SeniorLongTermNotes"],
  debtCurrent: ["LongTermDebtCurrent", "DebtCurrent", "LongTermDebtAndCapitalLeaseObligationsCurrent"],
  // Banks and insurers: deposits and loans swamp cash flow, so a DCF of free cash flow means little.
  deposits: ["Deposits", "LiabilityForClaimsAndClaimsAdjustmentExpense", "LiabilityForFuturePolicyBenefits"]
};

/** Yahoo spells share classes with a hyphen (BRK-B), filings with a dot. */
export const yahooTicker = (t) => String(t).toUpperCase().replace(/^[A-Z]+:/, "").replace(/\./g, "-");

export async function dcfInputs(ticker) {
  const tk = String(ticker || "").toUpperCase().replace(/[^A-Z.\-]/g, "").slice(0, 10);
  // The SEC's list spells share classes with a hyphen (BRK-B); people type a dot.
  const id = (await cikFor(tk.replace(/\./g, "-"))) || (await cikFor(tk.replace(/-/g, ".")));
  if (!id) return { error: "not_found", ticker: tk };
  const raw = await sec(`https://data.sec.gov/api/xbrl/companyfacts/CIK${id.cik}.json`);
  if (!raw) return { error: "no_filings", ticker: tk, name: id.name };
  const cf = JSON.parse(raw);
  const g = cf.facts?.["us-gaap"] || {};
  const rev = annual(g, REVENUE), ocf = annual(g, T.opCash), capex = annual(g, T.capex);
  const years = [];
  for (const r of rev.slice(0, 4)) {
    const o = ocf.find((x) => x.end === r.end)?.val ?? null;
    const c = capex.find((x) => x.end === r.end)?.val ?? null;
    years.push({ end: r.end, revenue: r.val, opCash: o, capex: c, fcf: o != null ? o - (c || 0) : null });
  }
  if (!years.length || years[0].fcf == null) return { error: "no_cash_flow", ticker: tk, name: id.name };
  const at = (rows) => rows.find((x) => x.end === years[0].end)?.val ?? rows[0]?.val ?? 0;
  const cash = at(annual(g, T.cash)) + (annual(g, T.securities).find((x) => x.end === years[0].end)?.val ?? 0);
  const debt = at(annual(g, T.debt)) + (annual(g, T.debtCurrent).find((x) => x.end === years[0].end)?.val ?? 0);
  const sharesRows = (cf.facts?.dei?.EntityCommonStockSharesOutstanding?.units?.shares || []).sort((a, b) => b.end.localeCompare(a.end));
  // Companies with several share classes report one figure per class on the same date.
  const shares = sharesRows.filter((x) => x.end === sharesRows[0]?.end).reduce((s, x) => s + x.val, 0) || null;
  let price = null, priceAt = null;
  try {
    const px = await yahooDaily(yahooTicker(tk), "5d");
    price = px.at(-1)?.c ?? null;
    priceAt = px.at(-1)?.t ?? null;
  } catch {}
  const financial = annual(g, T.deposits).length > 0;
  return { ticker: tk, name: id.name, years, financial, cash, debt, shares, price, priceAt, source: "SEC 10-K filings (XBRL), Yahoo price delayed" };
}

/**
 * Value per share from a base free cash flow: five years at `g1`, five
 * years fading in a straight line to `gT`, then a Gordon terminal value.
 * Rates are decimals. Returns the pieces so the screen can show them.
 */
export function dcf({ fcf, g1, gT, r, cash = 0, debt = 0, shares }) {
  if (!(r > gT) || !shares || !isFinite(fcf)) return null;
  const flows = [];
  let f = fcf, pv = 0;
  for (let y = 1; y <= 10; y++) {
    const g = y <= 5 ? g1 : g1 + ((gT - g1) * (y - 5)) / 5;
    f *= 1 + g;
    const d = f / (1 + r) ** y;
    flows.push({ y, g, fcf: f, pv: d });
    pv += d;
  }
  const tv = (f * (1 + gT)) / (r - gT);
  const pvTv = tv / (1 + r) ** 10;
  const equity = pv + pvTv + cash - debt;
  return { flows, pvFlows: pv, pvTerminal: pvTv, equity, perShare: equity / shares, terminalShare: pvTv / (pv + pvTv) };
}

/** The first-five-years growth the current price implies, holding the rest fixed. */
export function impliedGrowth(inp, price) {
  if (!price || !inp.shares) return null;
  let lo = -0.5, hi = 1.0;
  const val = (g) => dcf({ ...inp, g1: g })?.perShare ?? NaN;
  if (!(val(lo) < price && val(hi) > price)) return null;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (val(m) < price) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/** Compound growth of free cash flow (or revenue) across the years given, newest first. */
export function cagr(rows, key) {
  const v = rows.map((x) => x[key]).filter((x) => x != null);
  if (v.length < 2 || v[0] <= 0 || v.at(-1) <= 0) return null;
  return (v[0] / v.at(-1)) ** (1 / (v.length - 1)) - 1;
}
