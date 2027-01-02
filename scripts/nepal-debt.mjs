/**
 * Nepal's government debt from the Public Debt Management Office's monthly "Government Debt Statistics" PDFs
 * (pdmo.gov.np/pages/monthlyrepo), saved to lib/nepal-debt.json for /debt/nepal. Run by .github/workflows/nepal-debt.yml.
 * A month is kept only if its tables add up: creditors to the external total, currencies to the same total, external
 * plus domestic to the whole. Otherwise it is skipped and named in the log. Nothing here is written by AI.
 *   node scripts/nepal-debt.mjs            read the site, add new months
 *   node scripts/nepal-debt.mjs <folder>   read text files already made by pdftotext -layout (first line = address)
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const OUT = new URL("../lib/nepal-debt.json", import.meta.url), LIST = "https://pdmo.gov.np/pages/monthlyrepo/";
const MON = { jan: 1, feb: 2, mar: 3, mur: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const num = (x) => Number(String(x).replace(/,/g, ""));
const near = (a, b, tol = 0.002) => Math.abs(a - b) <= Math.abs(b) * tol;
const table = (t, n) => { const all = t.split(new RegExp(`^\\s*Table\\s*-?\\s*${n}\\s*$`, "m")); return all.length > 1 ? all[1].split(/^\s*Table\s*-?\s*\d+\s*$/m)[0] : ""; };

export function parse(text) {
  const h = text.match(/month\s+of[^(]{0,40}\(\s*Mid[-\s]*([A-Za-z]+)\s*,?\s*(20\d\d)/i);
  if (!h || !MON[h[1].slice(0, 3).toLowerCase()]) throw new Error("no month");
  const month = `${h[2]}-${String(MON[h[1].slice(0, 3).toLowerCase()]).padStart(2, "0")}`;
  const t1 = table(text, 1), t5 = table(text, 5), t6 = table(text, 6), t16 = table(text, 16);
  const figs = (line) => (line?.match(/\(?-?[\d,]+\.\d+\)?/g) || []).map((x) => num(x.replace(/[()]/g, "")));
  const e = figs(t1.match(/^.*External Debt.*$/m)?.[0]), d = figs(t1.match(/^.*Domestic Debt.*$/m)?.[0]), all = figs(t1.match(/^.*Total Debt.*$/m)?.[0]);
  const ext = e.at(-3), dom = d.at(-3), tot = all.at(-3), gdp = all.at(-1);   // crore; then share %, then % of GDP
  if (!(ext && dom && tot) || !near(ext + dom, tot)) throw new Error(`${month}: table 1 does not add up (${ext} + ${dom} against ${tot})`);
  const lenders = {}; let usd = 0;
  for (const m of t5.matchAll(/^\s*\d+\s+([A-Z]{2,10})\s+([A-Z]{3})\s+([\d,]+\.\d+)\s+([\d,]+\.\d+)/gm)) {
    lenders[m[1]] = (lenders[m[1]] || 0) + num(m[3]) / 1e7; usd += num(m[4]);
  }
  const sum = Object.values(lenders).reduce((a, b) => a + b, 0);
  if (!near(sum, ext)) throw new Error(`${month}: creditors add up to ${Math.round(sum)} crore against ${Math.round(ext)}`);
  const cur = {};
  for (const m of t6.matchAll(/^\s*\d+\s+([A-Z]{3})\s+([\d,]+\.\d+)\s+([\d,]+\.\d+)/gm)) cur[m[1]] = num(m[3]) / 1e7;
  const csum = Object.values(cur).reduce((a, b) => a + b, 0);
  if (!near(csum, ext)) throw new Error(`${month}: currencies add up to ${Math.round(csum)} against ${Math.round(ext)}`);
  const due = [];
  for (const line of t16.split("\n")) {
    const y = line.match(/^\s*(20\d\d)\/\d\d\s+(.*)$/); if (!y) continue;
    // Later years leave columns blank and one row drops its own total, so the parts are added up here and held against the domestic total.
    const f = figs(y[2]), parts = f.length > 2 && near(f.slice(0, -2).reduce((a, b) => a + b, 0), f.at(-2), 0.001) ? f.at(-2) : f[0];
    due.push([Number(y[1]), parts]);
  }
  const dsum = due.reduce((a, [, v]) => a + v, 0);
  const r = (x) => Math.round(x * 100) / 100;
  return { month, ext: r(ext), dom: r(dom), total: r(tot), gdp, usd: Math.round(usd / 1e5) / 10, lenders: Object.fromEntries(Object.entries(lenders).map(([k, v]) => [k, r(v)])), cur: Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, r(v)])), due: near(dsum, dom, 0.01) ? due : null };
}

async function main() {
  const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { months: {} };
  const months = { ...old.months }, before = JSON.stringify(months), dir = process.argv[2]; let bad = 0;
  const add = (url, text) => { try { const { month, ...v } = parse(text); months[month] = { ...v, src: url }; console.log("ok", month, v.total, v.due ? "" : "(no repayment table)"); } catch (e) { bad++; console.log("skipped:", e.message, url.slice(-60)); } };
  if (dir) {
    for (const f of fs.readdirSync(dir).filter((f) => f.includes("_monthlyrepo")).sort().reverse()) { const [u, ...t] = fs.readFileSync(`${dir}/${f}`, "utf8").split("\n"); add(u, t.join("\n")); }
  } else {
    const ua = { "user-agent": "ledgedesk.com research (public debt pages)" };
    const page = await (await fetch(LIST, { headers: ua, signal: AbortSignal.timeout(90000) })).text();
    const urls = [...new Set(page.match(/https?:\/\/[a-z.]*gov\.np\/media[^"'<>]*?\.pdf/g) || [])], have = new Set(Object.values(months).map((m) => m.src));
    console.log(`${urls.length} reports listed, ${have.size} already read`);
    for (const u of urls.slice(0, 14)) {
      if (have.has(encodeURI(decodeURI(u)))) continue;
      const b = Buffer.from(await (await fetch(encodeURI(decodeURI(u)), { headers: ua, signal: AbortSignal.timeout(120000) })).arrayBuffer());
      if (b.subarray(0, 4).toString() !== "%PDF") { console.log("not a PDF:", u); continue; }
      fs.writeFileSync("/tmp/n.pdf", b); add(encodeURI(decodeURI(u)), execFileSync("pdftotext", ["-layout", "/tmp/n.pdf", "-"], { maxBuffer: 3e7 }).toString());
    }
    if (!urls.length) { console.error("the debt office's list could not be read"); process.exit(1); }
  }
  if (JSON.stringify(months) === before) return console.log("no change");
  const keys = Object.keys(months).sort();
  fs.writeFileSync(OUT, `{"fetched":"${new Date().toISOString().slice(0, 10)}","months":{\n${keys.map((k) => `"${k}":${JSON.stringify(months[k])}`).join(",\n")}\n}}\n`);
  console.log(`${keys.length} months, latest ${keys.at(-1)}, skipped ${bad}`);
}
main();
