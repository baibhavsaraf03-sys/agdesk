/**
 * Collects every country's debt figures into lib/data/debt.json for the /countries pages (30 Dec: asking the
 * World Bank live made a first visit take 18 to 48 seconds). The figures change once a year, in December.
 * A country that fails keeps its previous entry; the file is only written if at least 110 are present.
 */
import fs from "node:fs";
import { countryList, countryDetail } from "../lib/sovdata.mjs";

const FILE = new URL("../lib/data/debt.json", import.meta.url);
let old = {};
try { old = Object.fromEntries(JSON.parse(fs.readFileSync(FILE, "utf8")).countries.map((c) => [c.iso, c])); } catch {}
const list = await countryList(), out = {}, queue = [...list];
const good = (d) => d.rows.length && d.status.history === "ok" && d.status.lenders === "ok" && d.status.service === "ok";
async function worker() {
  for (let c; (c = queue.shift());) {
    let d = null;
    for (let i = 0; i < 3 && !(d && good(d)); i++) { if (i) await new Promise((r) => setTimeout(r, 5000 * i)); d = await countryDetail(c.iso).catch(() => null); if (d && !good(d) && i < 2) d = null; }
    if (d?.rows.length) out[c.iso] = { iso: c.iso, name: c.name, rows: [d.rows[0], d.rows.at(-1)], service: [...d.rows].reverse().filter((r) => r.service != null).slice(0, 1).map((r) => ({ year: r.year, v: r.service }))[0] || null, lenders: d.lenders.length ? d.lenders : old[c.iso]?.lenders || [] };
    else if (old[c.iso]) { out[c.iso] = old[c.iso]; console.log("kept the old figures for", c.name); }
    else console.log("nothing for", c.name, d?.status || "");
    if (out[c.iso] && !out[c.iso].service) out[c.iso].service = old[c.iso]?.service || null;
    console.log(Object.keys(out).length, c.name, out[c.iso]?.rows.at(-1)?.year || "-", out[c.iso]?.lenders.length ?? "-");
  }
}
await Promise.all(Array.from({ length: 3 }, worker));
const countries = list.map((c) => out[c.iso]).filter(Boolean);
if (countries.length < 110) throw new Error(`only ${countries.length} countries; not writing`);
fs.mkdirSync(new URL("../lib/data/", import.meta.url), { recursive: true });
fs.writeFileSync(FILE, JSON.stringify({ taken: new Date().toISOString().slice(0, 10), countries }));
console.log("wrote", countries.length);
