/**
 * The figures on the front page, the dials and the share cards, and the
 * "market mood" word.
 *
 * Official sources only (31 Dec, owner's choice "B": Yahoo's prices are not
 * licensed for public display, so they left the public pages). Everything
 * here is published by a government or central bank and may be republished
 * with credit; no key is needed:
 *   US Treasury daily par yields · ECB euro reference rates ·
 *   the OFR Financial Stress Index (US Treasury, Office of Financial Research)
 * They are daily figures, not live prices, so each carries its own date.
 * Share indexes, gold and oil are shown by TradingView's widgets instead.
 *
 * The mood word is not an opinion. It is read off the stress index, which is
 * zero when stress in world markets is at its long-run average, in fixed bands:
 *   under −2 Calm · to −0.5 Steady · to 0.5 Uneasy · to 2 Nervous ·
 *   to 6 Fearful · 6 and over Alarmed
 * (2020-03-20 was 9.8, 2008-10-10 was 29.3.) It arrives two business days late.
 */

const TIMEOUT = 12000;
const UA = "LedgeDesk/1.0 (+https://ledgedesk.com)";
const DAY = 864e5;

/** What the strip and the dials show, in order. `chart` is the symbol the Chart links open. */
export const PULSE = [
  { k: "us10y", col: "10 Yr", name: "US 10-year yield", short: "US 10-year", unit: "yield", src: "US Treasury" },
  { k: "us2y", col: "2 Yr", name: "US 2-year yield", short: "US 2-year", unit: "yield", src: "US Treasury" },
  { k: "us30y", col: "30 Yr", name: "US 30-year yield", short: "US 30-year", unit: "yield", src: "US Treasury" },
  { k: "curve", name: "10-year minus 2-year", short: "Yield curve", unit: "gap", src: "US Treasury" },
  { k: "eurusd", name: "Euro in dollars", short: "EUR/USD", chart: "FOREXCOM:EURUSD", unit: "fx", src: "ECB" },
  { k: "gbpusd", name: "Pound in dollars", short: "GBP/USD", chart: "FOREXCOM:GBPUSD", unit: "fx", src: "ECB" },
  { k: "usdjpy", name: "Dollar in yen", short: "USD/JPY", chart: "FOREXCOM:USDJPY", unit: "yen", src: "ECB" },
  { k: "eurgbp", name: "Euro in pounds", short: "EUR/GBP", chart: "FOREXCOM:EURGBP", unit: "fx", src: "ECB" }
];

/** Yields and the gap between two of them move in basis points. */
const isRate = (unit) => unit === "yield" || unit === "gap";

export const MOOD_BANDS = [
  [-2, "Calm"], [-0.5, "Steady"], [0.5, "Uneasy"], [2, "Nervous"], [6, "Fearful"], [Infinity, "Alarmed"]
];

export function moodFor(stress) {
  if (stress == null || !isFinite(stress)) return null;
  return MOOD_BANDS.find(([max]) => stress < max)[1];
}

async function text(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { headers: { "user-agent": UA }, signal: ctl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

/** OFR CSV -> [{ t: "2026-12-28", v: -2.321 }], oldest first. */
export function parseStress(csv) {
  const out = csv.split(/\r?\n/).slice(1)
    .map((l) => l.split(","))
    .filter((r) => /^\d{4}-\d\d-\d\d$/.test(r[0]) && r[1] !== "" && isFinite(Number(r[1])))
    .map((r) => ({ t: r[0], v: Number(r[1]) }))
    .sort((a, b) => a.t.localeCompare(b.t));
  if (!out.length) throw new Error("no observations in the stress index");
  return out;
}

/** Treasury par-yield CSV -> { "10 Yr": [{ t, v }] , … }, oldest first. */
export function parseYields(csv) {
  const rows = csv.split(/\r?\n/).filter(Boolean).map((l) => l.split(",").map((c) => c.replace(/"/g, "").trim()));
  const head = rows[0] || [], out = {};
  for (const col of ["2 Yr", "10 Yr", "30 Yr"]) {
    const i = head.indexOf(col);
    if (i < 0) throw new Error(`no ${col} column`);
    out[col] = rows.slice(1)
      .filter((r) => /^\d\d\/\d\d\/\d{4}$/.test(r[0]) && r[i] !== "" && isFinite(Number(r[i])))
      .map((r) => ({ t: `${r[0].slice(6)}-${r[0].slice(0, 2)}-${r[0].slice(3, 5)}`, v: Number(r[i]) }))
      .sort((a, b) => a.t.localeCompare(b.t));
  }
  return out;
}

/** ECB 90-day XML -> { eurusd, gbpusd, usdjpy, eurgbp } as [{ t, v }], oldest first. */
export function parseEcb(xml) {
  const out = { eurusd: [], gbpusd: [], usdjpy: [], eurgbp: [] };
  for (const m of xml.matchAll(/<Cube time="(\d{4}-\d\d-\d\d)">([\s\S]*?)<\/Cube>\s*(?=<Cube time|<\/Cube>)/g)) {
    const r = Object.fromEntries([...m[2].matchAll(/currency="(\w{3})" rate="([\d.]+)"/g)].map((x) => [x[1], Number(x[2])]));
    if (!r.USD || !r.GBP || !r.JPY) continue;
    out.eurusd.push({ t: m[1], v: r.USD });
    out.gbpusd.push({ t: m[1], v: r.USD / r.GBP });
    out.usdjpy.push({ t: m[1], v: r.JPY / r.USD });
    out.eurgbp.push({ t: m[1], v: r.GBP });
  }
  for (const k of Object.keys(out)) out[k].sort((a, b) => a.t.localeCompare(b.t));
  if (!out.eurusd.length) throw new Error("no ECB rates");
  return out;
}

export async function stressHistory() {
  return parseStress(await text("https://www.financialresearch.gov/financial-stress-index/data/fsi.csv"));
}

async function yields() {
  const now = new Date(), y = now.getUTCFullYear();
  const url = (n) => `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${n}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${n}&page&_format=csv`;
  // Until April last year's file is needed too; the new year's does not exist before its first trading day.
  const years = now.getUTCMonth() < 3 ? [y - 1, y] : [y];
  const got = (await Promise.allSettled(years.map(async (n) => parseYields(await text(url(n)))))).filter((r) => r.status === "fulfilled").map((r) => r.value);
  const all = {};
  for (const c of ["2 Yr", "10 Yr", "30 Yr"]) all[c] = got.flatMap((g) => g[c]);
  if (!all["10 Yr"].length) throw new Error("no Treasury yields");
  const two = new Map(all["2 Yr"].map((p) => [p.t, p.v]));
  all.curve = all["10 Yr"].filter((p) => two.has(p.t)).map((p) => ({ t: p.t, v: Math.round((p.v - two.get(p.t)) * 100) / 100 }));
  return all;
}

const ecb = async () => parseEcb(await text("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml"));

/* Each source is kept half an hour per server; after a failure the last good answer stays up and it is tried again in five minutes. */
const kept = new Map();
async function cached(name, load) {
  const hit = kept.get(name);
  if (hit && Date.now() < hit.until) return hit;
  let e;
  try {
    e = { v: await load(), until: Date.now() + 30 * 60000, status: "ok" };
  } catch (err) {
    e = { v: hit?.v ?? null, until: Date.now() + 5 * 60000, status: `${hit?.v ? "stale" : "failed"}: ${String(err.message).slice(0, 120)}` };
  }
  kept.set(name, e);
  return e;
}

/** Everything the front page, dials and cards need. A source that fails leaves its figures out. */
export async function fetchPulse() {
  const [y, e, s] = await Promise.all([cached("treasury", yields), cached("ecb", ecb), cached("stress", stressHistory)]);
  const instruments = PULSE.map(({ col, ...p }) => {
    const pts = (p.src === "ECB" ? e.v?.[p.k] : y.v?.[col || p.k]) || [];
    const last = pts[pts.length - 1], prev = pts[pts.length - 2];
    if (!last) return { ...p, error: "no figure" };
    const rate = isRate(p.unit);
    return {
      ...p, price: last.v, prev: prev?.v ?? null,
      // Yields move in basis points, exchange rates in per cent.
      bp: rate && prev ? Math.round((last.v - prev.v) * 100) : null,
      change: !rate && prev ? (last.v / prev.v - 1) * 100 : null,
      at: last.t,
      points: pts.slice(-60).map((x) => [Date.parse(x.t), Math.round(x.v * 1e4) / 1e4])
    };
  });
  const now = s.v?.[s.v.length - 1], was = s.v?.[s.v.length - 2];
  const word = now ? moodFor(now.v) : null;
  return {
    at: new Date().toISOString(),
    source: "US Treasury and ECB, daily",
    instruments,
    mood: word ? { word, level: now.v, change: was ? now.v - was.v : null, at: now.t, needle: Math.max(0, Math.min(1, (now.v + 5) / 15)), points: s.v.slice(-120).map((x) => [Date.parse(x.t), x.v]) } : null,
    status: { treasury: y.status, ecb: e.status, stress: s.status }
  };
}

/** "+0.62%" / "−0.21%" with a real minus sign; "" when unknown. */
export function fmtChange(c, digits = 2) {
  if (c == null || !isFinite(c)) return "";
  const s = Math.abs(c).toFixed(digits);
  return (Number(s) === 0 ? "" : c > 0 ? "+" : "−") + s + "%";
}

/** An instrument's move on the day: "+0.62%" for a rate of exchange, "−1 bp" for a yield. */
export function fmtMove(i) {
  if (!i) return "";
  if (!isRate(i.unit)) return fmtChange(i.change);
  if (i.bp == null) return "";
  return i.bp === 0 ? "unchanged" : `${i.bp > 0 ? "+" : "−"}${Math.abs(i.bp)} bp`;
}

/** Which way it moved: 1, −1 or 0. */
export const moveDir = (i) => Math.sign((isRate(i?.unit) ? i.bp : i?.change) || 0);

/** "Monday" for a date in the past six days, otherwise "28 December". */
export const fmtWhen = (iso) => (iso && Date.now() - Date.parse(iso) < 6 * DAY ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }) : fmtDay(iso));

export function fmtPrice(p, unit) {
  if (p == null || !isFinite(p)) return "";
  if (unit === "fx") return p.toFixed(4);
  if (unit === "gap") return `${p < 0 ? "−" : ""}${Math.abs(p).toFixed(2)} pts`;
  if (unit === "yield") return `${p < 0 ? "−" : ""}${Math.abs(p).toFixed(2)}%`;
  return p.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "−2.3" with a real minus sign. */
export const fmtStress = (v) => (v == null || !isFinite(v) ? "" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`);

/** "28 December" from "2026-12-28". */
export const fmtDay = (iso) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }) : "");
