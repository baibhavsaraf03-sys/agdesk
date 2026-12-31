import fs from "node:fs"; const { chromium } = await import("/tmp/pw/node_modules/playwright/index.mjs");
fs.mkdirSync("/tmp/look", { recursive: true }); const br = await chromium.launch(), cache = {};
for (const [name, w, hash, theme, full] of [["home", 390, "#HOME", "dark", 1], ["desk", 1280, "#HOME", "dark", 0], ["light", 390, "#HOME", "light", 1], ["dial", 390, "#DIAL", "dark", 1], ["dialw", 1280, "#DIAL", "dark", 1], ["menu", 1280, "#HOME", "dark", 0], ["trk", 390, "#TRK", "dark", 0]]) {
  const p = await br.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 }, deviceScaleFactor: w < 500 ? 2 : 1 });
  await p.addInitScript((t) => { try { localStorage.setItem("agdesk-theme", t); localStorage.setItem("agdesk.navmode", "pro"); } catch {} }, theme);
  await p.route("**/api/**", async (r) => { const u = new URL(r.request().url()); if (r.request().method() !== "GET") return r.abort(); if (u.pathname === "/api/pulse") return r.continue(); const k = u.pathname + u.search; try { cache[k] ||= await (await fetch("https://ledgedesk.com" + k)).text(); return r.fulfill({ contentType: "application/json", body: cache[k] }); } catch { return r.abort(); } });
  await p.goto("http://localhost:3131/" + hash); await p.waitForTimeout(3500);
  const g = p.locator(".tgate input[type=checkbox]"); if (await g.count()) { await g.first().check(); await p.locator(".gate-acts .btn").first().click(); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector(".stage")?.scrollTo(0, 0)); }
  if (name === "menu") { await p.locator(".navtoggle").click(); await p.waitForTimeout(600); }
  if (full) { const h = await p.evaluate(() => document.querySelector(".stage")?.scrollHeight || document.body.scrollHeight); await p.setViewportSize({ width: w, height: Math.min(w < 500 ? 5200 : 3600, h + 60) }); await p.waitForTimeout(3500); }
  await p.screenshot({ path: `/tmp/look/${name}.jpg`, type: "jpeg", quality: 88 });
  console.log(name, JSON.stringify(await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, imgs: [...document.querySelectorAll(".fp-pic img")].map((i) => [new URL(i.src).host, i.naturalWidth].join(":")) })))); await p.close();
}
await br.close();
