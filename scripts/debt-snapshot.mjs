/**
 * Saves the World Bank's debt figures for all 120 countries to lib/debt-data.json,
 * which the /debt pages are built from. The World Bank's own service can take
 * 50 seconds a country or fail (1 Jan 2027), and the figures change once a year.
 * Run by .github/workflows/debt-data.yml; refuses to write a thinner file than it needs.
 */
import fs from "node:fs";
import { debtCountries } from "../lib/debt-pages.mjs";
import { SOV_SERIES, lendersOf, shapeRows } from "../lib/sovdata.mjs";

const API = "https://api.worldbank.org/v2", OUT = new URL("../lib/debt-data.json", import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(url) {
  let err;
  for (const wait of [0, 5, 15, 30, 60]) {
    await sleep(wait * 1000);
    try {
      const r = await fetch(url, { headers: { "user-agent": "ledgedesk.com" }, signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return JSON.parse(await r.text());
    } catch (e) { err = e; }
  }
  throw new Error(`${err.message}: ${url.slice(0, 140)}`);
}

const isos = debtCountries().map((c) => c.iso), now = new Date().getUTCFullYear();
const years = Array.from({ length: 11 }, (_, i) => now - 11 + i), series = { ...SOV_SERIES, gni: "DT.DOD.DECT.GN.ZS" };
const key = Object.fromEntries(Object.entries(series).map(([k, v]) => [v, k]));
const hist = {}, svc = {}, countries = {};

for (let i = 0; i < isos.length; i += 10) {
  const set = isos.slice(i, i + 10).join(";");
  const j = await json(`${API}/sources/6/country/${set}/series/${Object.values(series).join(";")}/counterpart-area/WLD/time/${years.map((y) => "yr" + y).join(";")}?format=json&per_page=5000`);
  for (const row of j?.source?.data || []) {
    if (row.value == null) continue;
    const v = Object.fromEntries(row.variable.map((x) => [x.concept, x.id]));
    ((hist[v.Country] ||= {})[Number(String(v.Time).replace(/\D/g, ""))] ||= {})[key[v.Series]] = row.value;
  }
  const s = await json(`${API}/country/${set}/indicator/DT.TDS.DECT.EX.ZS?format=json&per_page=1000&date=${years[0]}:${years.at(-1)}`);
  for (const row of Array.isArray(s?.[1]) ? s[1] : []) if (row.value != null) (svc[row.countryiso3code] ||= {})[Number(row.date)] = row.value;
  console.log(`history ${Math.min(i + 10, isos.length)}/${isos.length}`);
}
const queue = [...isos];
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let iso; (iso = queue.shift());) {
    const rows = shapeRows(hist[iso] || {}, svc[iso] || {});
    if (!rows.length) { console.log(`no figures: ${iso}`); continue; }
    const j = await json(`${API}/sources/6/country/${iso}/series/DT.DOD.DPPG.CD/counterpart-area/all/time/yr${rows.at(-1).year}?format=json&per_page=400`);
    const n = (v) => (v == null ? null : Math.round(v / 1e5) / 10), p = (v) => (v == null ? null : Math.round(v * 10) / 10);   // $ millions, one decimal
    countries[iso] = {
      rows: rows.map((r) => [r.year, n(r.total), n(r.imf), n(r.multilateral), n(r.bilateral), n(r.bonds), n(r.banks), n(r.other), p(r.gni), p(r.service)]),
      lenders: lendersOf(j).map((l) => [l.id, l.name, n(l.value)])
    };
  }
}));
const got = Object.keys(countries).length, latest = Math.max(...Object.values(countries).map((c) => c.rows.at(-1)[0]));
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : null;
console.log(`${got} countries, latest year ${latest}, without lenders: ${Object.entries(countries).filter(([, c]) => !c.lenders.length).map(([k]) => k).join(" ") || "none"}`);
if (got < 115 || (old && (got < Object.keys(old.countries).length || latest < old.latest))) { console.error("thinner than what the site has; not saved"); process.exit(1); }
const body = Object.fromEntries(Object.keys(countries).sort().map((k) => [k, countries[k]]));
if (old && JSON.stringify(old.countries) === JSON.stringify(body)) console.log("no change");
else fs.writeFileSync(OUT, `{"fetched":"${new Date().toISOString().slice(0, 10)}","latest":${latest},"countries":{\n${Object.entries(body).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(",\n")}\n}}\n`);
