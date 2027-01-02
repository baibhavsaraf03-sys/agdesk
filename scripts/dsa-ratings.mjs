/**
 * The joint World Bank-IMF debt distress ratings (Debt Sustainability Framework for low-income countries), copied as
 * published from the World Bank's own file into lib/dsa.json. Ledge Desk never rates a country itself.
 * Run by .github/workflows/debt-data.yml; `node scripts/dsa-ratings.mjs file.json` reads a saved copy.
 */
import fs from "node:fs";
import { debtCountries, plainName } from "../lib/debt-pages.mjs";
const SRC = "https://apiv2.worldbank.org/files?resourceName=dsa.json&locator=shared&raw=true", OUT = new URL("../lib/dsa.json", import.meta.url);
const j = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : await (await fetch(SRC, { signal: AbortSignal.timeout(60000) })).json();
const LEVEL = { "in debt distress": "distress", "in distress": "distress", high: "high", moderate: "moderate", low: "low" };
const key = (s) => s.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
const isos = Object.fromEntries(debtCountries().map((c) => [key(c.name), c.iso])), out = {}, odd = [];
for (const r of j.details) {
  const v = Object.values(r).map((x) => String(x ?? "").trim()), raw = v[0].replace(/\s*\[\[.*$/, ""), ext = LEVEL[v[1].toLowerCase()], all = LEVEL[v[2].toLowerCase()], d = v[3].match(/^(\d{1,2})\/(\d\d)$/);
  if (!ext || !all || !d) { if (v[1] !== "…") odd.push(v.join(" | ")); continue; }
  const name = plainName(raw);
  out[isos[key(name)] || raw] = { name, ext, all, date: `20${d[2]}-${d[1].padStart(2, "0")}`, url: v[4].replace(/^http:/, "https:") };
}
if (odd.length) console.log("not understood:", odd.join("; "));
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { ratings: {} }, n = Object.keys(out).length;
if (n < 60 || odd.length > 2) { console.error(`only ${n} ratings read; not saved`); process.exit(1); }
for (const [k, v] of Object.entries(out)) if (old.ratings[k] && old.ratings[k].ext !== v.ext) console.log(`::notice::Rating changed: ${v.name}, ${old.ratings[k].ext} to ${v.ext} (${v.date})`);
if (JSON.stringify(old.ratings) === JSON.stringify(out)) console.log("ratings: no change");
else { fs.writeFileSync(OUT, `{"fetched":"${new Date().toISOString().slice(0, 10)}","ratings":{\n${Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}}\n`); console.log(`ratings: ${n} saved`); }
