import fs from "node:fs"; const { chromium } = await import("/tmp/pw/node_modules/playwright/index.mjs"); const br = await chromium.launch();
for (const [n, h] of [["live-home", "#HOME"], ["live-dial", "#DIAL"]]) { const p = await br.newPage({ viewport: { width: 390, height: 844 } }); p.on("pageerror", (e) => console.log("PREVIEW error", e.message)); await p.goto(process.env.H + "/" + h); await p.waitForTimeout(6000);
  const g = p.locator(".tgate input[type=checkbox]"); if (await g.count()) { await g.first().check(); await p.locator(".gate-acts .btn").first().click(); await p.waitForTimeout(3000); }
  await p.screenshot({ path: `/tmp/look/${n}.jpg`, type: "jpeg" }); console.log("PREVIEW shot", n, await p.evaluate(() => (document.querySelector(".fp-hero h2, .inst-h")?.textContent || "none"))); }
await br.close();
