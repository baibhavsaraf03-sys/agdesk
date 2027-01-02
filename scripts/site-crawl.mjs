/**
 * Opens every page a reader can reach from the front page and reports what is broken.
 *   node scripts/site-crawl.mjs [address] [--out]     --out also tries every link to another site
 * Checks: dead pages, links to a #place that isn't there, leftover code or placeholder words in the text, doubled words
 * and punctuation, and any address tag (canonical, og:url, og:image) that isn't on ledgedesk.com.
 * 403 and 429 from another site mean it turns robots away, not that the link is dead, and are listed apart.
 */
const BASE = (process.argv[2] || "https://ledgedesk.com").replace(/\/+$/, ""), OUT = process.argv.includes("--out");
const seen = new Map(), out = new Map(), bad = [], ids = new Map(), hashes = [];
const text = (h) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/g, " ").replace(/<\/?(p|li|div|h\d|dt|dd|td|th|time|summary|figcaption|section|nav|header)\b[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const RULES = [[/\b(undefined|NaN|\[object Object\]|Invalid Date)\b/, "code showing"], [/lorem ipsum|placeholder|coming soon|\bTODO\b|\bTBC\b|\bTBD\b/i, "placeholder"], [/\b([a-z]{3,}) \1\b/, "word twice"], [/[^.]\.\.(?!\.)|,,/, "punctuation"], [/[a-z]{3}(?:Watch|Countries|Nepal|About|Method)\b/, "labels run together"]];
const queue = ["/"];
async function page(path) {
  const r = await fetch(BASE + path, { redirect: "follow", signal: AbortSignal.timeout(30000) }).catch((e) => ({ status: String(e.message), headers: new Map() }));
  seen.set(path, r.status);
  if (r.status !== 200) return bad.push([path, `answers ${r.status}`]);
  if (!String(r.headers.get("content-type")).includes("text/html")) return;
  const h = await r.text(), t = text(h);
  ids.set(path, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  for (const [re, what] of RULES) { const m = t.match(re); if (m) bad.push([path, `${what}: “${t.slice(Math.max(0, m.index - 30), m.index + 50).trim()}”`]); }
  for (const m of h.matchAll(/(?:rel="canonical" href|property="og:(?:url|image)" content|name="twitter:image" content)="([^"]+)"/g)) if (!m[1].startsWith("https://ledgedesk.com")) bad.push([path, `address tag points at ${m[1]}`]);
  if (/vercel\.app/.test(h)) bad.push([path, "mentions vercel.app"]);
  if (!/<title>[^<]+<\/title>/.test(h)) bad.push([path, "no title"]);
  for (const m of h.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
    const u = m[1].replace(/&amp;/g, "&");
    if (!u || u === "#") { bad.push([path, "link with no address"]); continue; }
    if (/^https?:/.test(u) && !u.startsWith("https://ledgedesk.com")) { if (!out.has(u)) out.set(u, path); continue; }
    if (/^(mailto|tel):/.test(u)) continue;
    const q = new URL(u, "https://ledgedesk.com" + path), to = q.pathname + q.search;
    if (q.hash && q.pathname !== "/desk") hashes.push([path, q.pathname, decodeURIComponent(q.hash.slice(1))]);
    if (!seen.has(to) && !queue.includes(to)) queue.push(to);
  }
}
while (queue.length) await Promise.all(queue.splice(0, 8).map((p) => { seen.set(p, 0); return page(p); }));
for (const [from, to, id] of hashes) if (ids.has(to) && !ids.get(to).has(id)) bad.push([from, `jumps to ${to}#${id}, which isn't on that page`]);
console.log(`${seen.size} pages opened, ${out.size} links to other sites`);
bad.forEach(([p, w]) => console.log(`  ${p}  ${w}`));
if (OUT) {
  const list = [...out], dead = [], shy = [];
  while (list.length) await Promise.all(list.splice(0, 10).map(async ([u, from]) => {
    let s; for (let i = 0; i < 2; i++) { s = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/141 Safari/537.36", accept: "text/html,*/*" }, signal: AbortSignal.timeout(25000) }).then((r) => { r.body?.cancel(); return r.status; }, (e) => e.cause?.code || e.name); if (s === 200) break; }
    if (s !== 200) ([401, 403, 405, 406, 429, 202].includes(s) ? shy : dead).push(`${s}  ${u}  (on ${from})`);
  }));
  console.log(`links to other sites: ${dead.length} failed, ${shy.length} turn robots away`); dead.forEach((x) => console.log("  FAILED " + x)); shy.forEach((x) => console.log("  robots " + x));
}
console.log(bad.length ? `${bad.length} things to look at` : "nothing broken found");
