/**
 * Live look-ups for the analyst (27 Dec, owner: the analyst refused "Nepal's economic output" and "how has
 * Hong Kong performed" as outside its feed). For the countries a question names, it fetches, at the time
 * of the question and free of charge:
 *   - World Bank indicators (latest year available): GDP, growth, GDP per head, inflation, population,
 *     unemployment (api.worldbank.org, no key);
 *   - the country's main stock index from Yahoo (delayed): last level, change over a year and this year;
 *   - the wire's recent headlines that name the country (zone raw_wire).
 * Everything comes back as plain lines with the source and year attached, for the model to quote.
 */
import countries from "i18n-iso-countries";
import { mentions } from "./wire.mjs";

const WB = [
  ["NY.GDP.MKTP.CD", "GDP, current US$", "usd"],
  ["NY.GDP.MKTP.KD.ZG", "GDP growth, real, %", "pct"],
  ["NY.GDP.PCAP.CD", "GDP per head, current US$", "usd"],
  ["FP.CPI.TOTL.ZG", "Inflation, consumer prices, %", "pct"],
  ["SP.POP.TOTL", "Population", "num"],
  ["SL.UEM.TOTL.ZS", "Unemployment, % of labour force (ILO estimate)", "pct"]
];

/** Main index per country (Yahoo symbols that answer from Vercel). */
const INDEX = {
  USA: ["^GSPC", "S&P 500"], GBR: ["^FTSE", "FTSE 100"], JPN: ["^N225", "Nikkei 225"], HKG: ["^HSI", "Hang Seng"],
  CHN: ["000001.SS", "Shanghai Composite"], IND: ["^NSEI", "Nifty 50"], DEU: ["^GDAXI", "DAX"], FRA: ["^FCHI", "CAC 40"],
  CAN: ["^GSPTSE", "S&P/TSX Composite"], AUS: ["^AXJO", "S&P/ASX 200"], KOR: ["^KS11", "KOSPI"], TWN: ["^TWII", "Taiwan Weighted"],
  BRA: ["^BVSP", "Bovespa"], MEX: ["^MXX", "IPC Mexico"], ESP: ["^IBEX", "IBEX 35"], ITA: ["FTSEMIB.MI", "FTSE MIB"],
  NLD: ["^AEX", "AEX"], CHE: ["^SSMI", "SMI"], SWE: ["^OMX", "OMX Stockholm 30"], SGP: ["^STI", "Straits Times"],
  IDN: ["^JKSE", "Jakarta Composite"], SAU: ["^TASI.SR", "Tadawul All Share"], ISR: ["TA35.TA", "TA-35"], TUR: ["XU100.IS", "BIST 100"],
  ARG: ["^MERV", "Merval"], NZL: ["^NZ50", "NZX 50"], MYS: ["^KLSE", "FTSE Bursa Malaysia KLCI"], THA: ["^SET.BK", "SET"],
  EGY: ["^CASE30", "EGX 30"], ZAF: ["^J203.JO", "JSE All Share"], BEL: ["^BFX", "BEL 20"], AUT: ["^ATX", "ATX"], NOR: ["^OSEAX", "Oslo All Share"]
};

/** Regions a question may name, as ISO numeric codes (kept short: each country is a few look-ups). */
const REGIONS = {
  "middle east": ["682", "784", "376", "364", "368", "818", "792", "634", "275"],
  "gulf": ["682", "784", "634", "414", "512", "048"],
  "europe": ["276", "250", "826", "380", "724"],
  "euro area": ["276", "250", "380", "724", "528"], "eurozone": ["276", "250", "380", "724", "528"],
  "asia": ["156", "392", "356", "410", "344"], "east asia": ["156", "392", "410", "344", "158"],
  "south asia": ["356", "586", "050", "524", "144"], "southeast asia": ["360", "764", "458", "702", "704", "608"],
  "latin america": ["076", "484", "032", "152", "170"], "africa": ["710", "566", "818", "404", "231"]
};

/** ISO numeric codes named in the question (and the one before it, for "and how has it done?"). */
export function countriesIn(texts) {
  const found = [];
  const add = (id) => { if (id && !found.includes(id)) found.push(id); };
  for (const raw of texts.filter(Boolean)) {
    const t = String(raw);
    const low = t.toLowerCase();
    // "palestines", "nepal's": try the words with a trailing s or 's removed as well.
    const ids = [...mentions(t), ...mentions(t.replace(/(\w)'?s\b/g, "$1"))];
    if (/hong\s*kong/.test(low)) { add("344"); if (!/china|chinese|beijing|shanghai/.test(low)) ids.splice(0, ids.length, ...ids.filter((x) => x !== "156")); }
    ids.forEach(add);
    for (const [name, list] of Object.entries(REGIONS)) if (low.includes(name)) list.forEach(add);
    if (found.length) break; // the latest message wins; earlier ones only fill in "it"
  }
  return found.slice(0, 9);
}

const fmt = (v, kind) => {
  if (v == null) return null;
  if (kind === "usd") return v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(0)} million` : `$${Math.round(v).toLocaleString("en-GB")}`;
  if (kind === "pct") return `${v.toFixed(1)}%`;
  return v >= 1e6 ? `${(v / 1e6).toFixed(2)} million` : Math.round(v).toLocaleString("en-GB");
};

async function getJson(url, ms = 6000) {
  const r = await fetch(url, { headers: { "user-agent": "LedgeDesk/1.0 (+https://ledgedesk.com)" }, signal: AbortSignal.timeout(ms), next: { revalidate: 21600 } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function worldBank(iso3) {
  const got = await Promise.all(WB.map(async ([code, label, kind]) => {
    try {
      const j = await getJson(`https://api.worldbank.org/v2/country/${iso3}/indicator/${code}?format=json&mrnev=1`);
      const row = Array.isArray(j) ? j[1]?.[0] : null;
      return row && row.value != null ? `${label}: ${fmt(row.value, kind)} (${row.date})` : null;
    } catch { return null; }
  }));
  return got.filter(Boolean);
}

async function indexMove(iso3) {
  const ix = INDEX[iso3];
  if (!ix) return null;
  try {
    const j = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ix[0])}?range=1y&interval=1d`);
    const r = j.chart?.result?.[0];
    const ts = r?.timestamp || [], cl = r?.indicators?.quote?.[0]?.close || [];
    const pts = ts.map((t, i) => [t * 1000, cl[i]]).filter((p) => p[1] != null);
    if (pts.length < 20) return null;
    const last = pts[pts.length - 1], first = pts[0];
    const yr = new Date(last[0]).getUTCFullYear();
    const jan = pts.find((p) => new Date(p[0]).getUTCFullYear() === yr) || first;
    const pc = (a, b) => `${((a / b - 1) * 100 >= 0 ? "+" : "")}${((a / b - 1) * 100).toFixed(1)}%`;
    const d = (t) => new Date(t).toISOString().slice(0, 10);
    return `${ix[1]}: ${last[1].toFixed(2)} at the close on ${d(last[0])}; ${pc(last[1], first[1])} since ${d(first[0])}; ${pc(last[1], jan[1])} since the start of ${yr} (Yahoo, delayed).`;
  } catch { return null; }
}

/** Lines for the model about each named country; empty when none is named. */
export async function lookupCountries(texts, wire) {
  const ids = countriesIn(texts);
  if (!ids.length) return "";
  const stories = wire?.stories || [];
  const blocks = await Promise.all(ids.map(async (id) => {
    const iso3 = countries.numericToAlpha3(id.padStart(3, "0"));
    if (!iso3) return null;
    const name = iso3 === "PSE" ? "West Bank and Gaza (World Bank's name for the Palestinian territories)" : countries.getName(iso3, "en") || iso3;
    const [wb, ix] = await Promise.all([worldBank(iso3), indexMove(iso3)]);
    const heads = stories.filter((s) => (s.countries || []).some((c) => (Array.isArray(c) ? c[0] : c) === id)).slice(0, 5).map((s) => `"${s.title}" (${s.n} outlets)`);
    const out = [`${name}:`];
    if (wb.length) out.push("  World Bank, latest year available: " + wb.join("; ") + ".");
    else out.push("  World Bank: no figures returned.");
    out.push(ix ? "  Stock market: " + ix : "  Stock market: no main index tracked here for this country.");
    if (heads.length) out.push("  In the news in the last 36 hours: " + heads.join("; ") + ".");
    return out.join("\n");
  }));
  const body = blocks.filter(Boolean).join("\n");
  return body ? `LOOKUP, fetched just now for the countries named in the question:\n${body}` : "";
}
