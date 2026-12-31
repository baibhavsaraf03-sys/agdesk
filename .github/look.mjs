import fs from "node:fs"; const { chromium } = await import("/tmp/pw/node_modules/playwright/index.mjs");
fs.mkdirSync("/tmp/look", { recursive: true }); const br = await chromium.launch();
for (const [name, w, path] of [["map", 390, "debt/zambia?v=map"], ["ledger", 390, "debt/zambia?v=ledger"], ["column", 390, "debt/zambia?v=column"], ["mapw", 1280, "debt/zambia?v=map"], ["ledgerw", 1280, "debt/zambia?v=ledger"], ["columnw", 1280, "debt/zambia?v=column"], ["nepal", 390, "debt/nepal?v=column"], ["india", 390, "debt/india?v=map"], ["index", 390, "debt"], ["email", 390, "debt/sample-email"], ["home", 390, "#HOME"], ["homew", 1280, "#HOME"]]) {
  const p = await br.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 }, deviceScaleFactor: w < 500 ? 2 : 1, reducedMotion: "reduce" });
  if (name.startsWith("home")) await p.route("**/api/**", async (r) => { const u = new URL(r.request().url()); if (r.request().method() !== "GET") return r.abort(); if (u.pathname === "/api/pulse") return r.continue(); try { return r.fulfill({ contentType: "application/json", body: await (await fetch("https://ledgedesk.com" + u.pathname + u.search)).text() }); } catch { return r.abort(); } });
  const res = await p.goto("http://localhost:3131/" + path, { timeout: 90000 }); await p.waitForTimeout(name.startsWith("home") ? 6000 : 2500);
  if (name.startsWith("home")) { await p.locator(".em").scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await p.screenshot({ path: `/tmp/look/${name}.jpg`, type: "jpeg", quality: 90 }); }
  else await p.screenshot({ path: `/tmp/look/${name}.jpg`, type: "jpeg", quality: 90, fullPage: true });
  console.log(name, res?.status(), await p.evaluate(() => document.documentElement.scrollWidth)); await p.close();
}
await br.close();
