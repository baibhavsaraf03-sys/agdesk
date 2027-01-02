/** Tries every source link in the case records, the official ratings and the Nepal reports, straight from the files. Run from GitHub (Site check). */
import fs from "node:fs";
const files = ["lib/sovereign.js", "lib/dsa.json", "app/debt/nepal/page.jsx", "app/debt/page.jsx", "lib/watch.mjs"];
const urls = [...new Set(files.flatMap((f) => [...fs.readFileSync(f, "utf8").matchAll(/https?:\/\/[^"'`\s<>]+/g)].map((m) => m[0])))].filter((u) => !u.includes("${"));
const ua = { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/141 Safari/537.36", accept: "text/html,*/*" };
let ok = 0; const list = [...urls];
while (list.length) await Promise.all(list.splice(0, 8).map(async (u) => { let s; for (let i = 0; i < 2; i++) { s = await fetch(u, { headers: ua, signal: AbortSignal.timeout(25000) }).then((r) => { r.body?.cancel(); return r.status; }, (e) => e.cause?.code || e.name); if (s === 200) break; } if (s === 200) ok++; else console.log(`  ${s}  ${u}`); }));
console.log(`${ok} of ${urls.length} links answer. 403, 401 and 429 mean the site turns robots away, not that the link is dead.`);
