/**
 * Renders one cartoon episode (18 Nov): "Fix Theo".
 *
 *   PW=<playwright index.mjs> FONTS=<@fontsource dir> VOICE=<kokoro:<dir>:<voice> | piper .onnx | none> \
 *     node scripts/cartoon/render.mjs <episode.json> <outdir>
 *
 * voice.py speaks the beats and writes timeline.json and audio.wav; the
 * frames are drawn by kit.js in a headless browser at 1080x1920, 30 fps, and
 * ffmpeg joins them with the sound (x264 crf 18 veryfast, AAC). FRAMES=1,2,3
 * renders only those frames as stills, to check the look quickly.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [epFile, outArg] = process.argv.slice(2);
const OUT = path.resolve(outArg || "/tmp/cartoon");
const FPS = 30, W = 1080, H = 1920;
// 25 Nov: "3d" (blocky figures in a lit room, kit3d.js on three.js) is the default; "sketch" and "flat" remain.
const STYLE = process.env.CARTOON_STYLE || "3d";
const TD = STYLE === "3d";
// 2 Jan 2027: "oil" paints the film style like the site's Rembrandt front page; "film" is the look before it.
const OIL = TD && (process.env.CARTOON_LOOK || "oil") === "oil";
const THREE_DIR = path.resolve(process.env.THREE || path.join(path.dirname(process.env.FONTS || "node_modules/@fontsource"), "three"));
const FONTS = path.resolve(process.env.FONTS || "node_modules/@fontsource");
const { chromium } = await import(process.env.PW || "playwright");
fs.mkdirSync(OUT, { recursive: true });
const ep = JSON.parse(fs.readFileSync(epFile, "utf8"));
const name = `${(ep.series || "episode").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-day-${String(ep.day).padStart(2, "0")}`;

execFileSync("python3", [path.join(here, "voice.py"), path.resolve(epFile), OUT, process.env.VOICE || "none"], { stdio: "inherit" });
const tl = JSON.parse(fs.readFileSync(path.join(OUT, "timeline.json"), "utf8"));

const face = (fam, file, w = 400) => {
  const f = path.join(FONTS, file);
  // 3D pages are served over a local http server (WebGL modules), so fonts come from it too.
  return fs.existsSync(f) ? `@font-face{font-family:'${fam}';src:url(${TD ? "/fonts/" + file : pathToFileURL(f)}) format('woff2');font-weight:${w}}` : "";
};
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${face("Luckiest Guy", "luckiest-guy/files/luckiest-guy-latin-400-normal.woff2")}
${face("Nunito", "nunito/files/nunito-latin-800-normal.woff2", 800)}
${face("Nunito", "nunito/files/nunito-latin-900-normal.woff2", 900)}
${face("Cormorant", "cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2", 600)}
${face("Permanent Marker", "permanent-marker/files/permanent-marker-latin-400-normal.woff2")}
${face("Poppins", "poppins/files/poppins-latin-600-normal.woff2", 600)}
${face("Poppins", "poppins/files/poppins-latin-800-normal.woff2", 800)}
${face("Caslon Display", "libre-caslon-display/files/libre-caslon-display-latin-400-normal.woff2")}
${face("Caslon Text", "libre-caslon-text/files/libre-caslon-text-latin-400-normal.woff2")}
${face("Caslon Text", "libre-caslon-text/files/libre-caslon-text-latin-400-italic.woff2").replace("}", ";font-style:italic}")}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#000}
#stage{position:absolute;inset:0;overflow:hidden}
.cap{display:inline-block;font-family:'Luckiest Guy';font-size:118px;line-height:1.05;color:#fff;letter-spacing:2px;
  -webkit-text-stroke:16px #14131b;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.35);transform-origin:50% 60%}
/* Sketch look (24 Nov, after a viewer said the videos "looked like AI"): ink lines that
   boil like hand-drawn animation, paper grain, motion on twos, marker captions on paper. */
.sketch #stage{filter:saturate(.82) contrast(.96) sepia(.1)}
.sketch .cap{font-family:'Permanent Marker';font-size:88px;line-height:1.12;color:#1d1b18;letter-spacing:0;-webkit-text-stroke:0;text-shadow:none;
  background:#f4eddc;padding:14px 30px 6px;box-shadow:0 8px 0 rgba(0,0,0,.28);border-radius:3px}
.sketch .cap .hi{background:linear-gradient(transparent 55%,#ffd23f 55%,#ffd23f 92%,transparent 92%);color:#1d1b18}
#paper{position:absolute;inset:0;pointer-events:none;display:none;mix-blend-mode:multiply;opacity:.55;
  background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(60,40,20,.35)),url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='540' height='540'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .42  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.sketch #paper{display:block}
.td #paper{display:none}.td #stage{filter:none}
/* Coach mode (25 Nov): a name tag over each line, and yelled lines in red, bigger. */
.who{display:inline-block;margin-bottom:34px;padding:6px 22px 2px;font-family:'Permanent Marker','Luckiest Guy';font-size:46px;color:#fff;background:#1d1b18;border-radius:3px;transform-origin:50% 100%;box-shadow:0 6px 0 rgba(0,0,0,.3)}
.who-coach{background:#c8202f}.who-theo{background:#1f7a50}.who-dev{background:#c45f1c}.who-maya{background:#b98318}
#cap .cap{margin:0 auto}
.sketch .cap.loud{background:#c8202f;color:#fff;font-size:104px}
.sketch .cap.loud .hi{background:linear-gradient(transparent 55%,#1d1b18 55%,#1d1b18 92%,transparent 92%);color:#ffd23f}
.cap.loud{color:#ff4d5e}
${TD ? "#gl{position:absolute;inset:0;width:1080px;height:1920px}" : ""}
/* Narrator style (24 Dec): one big word at a time, white with a heavy outline, figures in yellow; stickers for times and places. */
.narr .cap{font-family:'Luckiest Guy';font-size:132px;line-height:1.05;color:#fff;letter-spacing:2px;background:none;padding:0;box-shadow:none;border-radius:0;
  -webkit-text-stroke:18px #14131b;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.35)}
.narr .cap .hi{background:none;color:#ffd23f}
.narr .cap.loud{background:none;color:#ff5a5a;font-size:140px}
.narr .cap.loud .hi{background:none;color:#ffd23f}
.stk{position:fixed;left:0;right:0;margin:0 auto;top:250px;width:max-content;padding:14px 34px 6px;font-family:'Luckiest Guy';font-size:68px;color:#1d1b18;
  background:#ffd23f;border:7px solid #1d1b18;border-radius:14px;box-shadow:0 10px 0 rgba(0,0,0,.35);transform-origin:50% 50%}
/* Film style (29 Dec, owner's knight-and-princess reference): one word at a time in a clean heavy sans,
   white with a soft shadow, emotional words in pink, figures in green; the arc title over the opening. */
.film .cap{font-family:'Poppins';font-weight:800;font-size:92px;line-height:1.1;color:#fff;letter-spacing:1px;-webkit-text-stroke:0;
  text-shadow:0 4px 18px rgba(0,0,0,.85),0 2px 3px rgba(0,0,0,.9);background:none;padding:0;box-shadow:none}
.film .cap .fig{color:#7dff7a}.film .cap .emo{color:#ff6fb5}
.film .cap.loud{color:#fff;font-size:104px}
#ftitle{position:absolute;left:0;right:0;top:190px;text-align:center;font-family:'Cormorant';font-weight:600;font-size:96px;letter-spacing:18px;color:#fff;
  text-shadow:0 0 30px rgba(0,0,0,.8);opacity:0;z-index:40;pointer-events:none}
.film.oil .cap{font-family:'Caslon Display';font-weight:400;font-size:124px;line-height:1.05;letter-spacing:0;color:#f3ead6;text-shadow:0 0 34px rgba(0,0,0,.95),0 3px 10px rgba(0,0,0,.95),0 0 3px rgba(0,0,0,.9)}
.film.oil .cap .fig{color:#f2df9f}.film.oil .cap .emo{font-family:'Caslon Text';font-style:italic;font-size:.88em;color:#f2df9f}
.film.oil .cap.loud{font-size:140px;color:#f3ead6}
.film.oil .who{background:none;box-shadow:none;font-family:'Caslon Text';font-style:italic;font-size:44px;color:#cbbd9c;text-transform:capitalize;margin-bottom:14px;padding:0;text-shadow:0 2px 12px #000}
.film.oil #ftitle{font-family:'Caslon Display';font-weight:400;font-size:128px;letter-spacing:0;color:#f3ead6;top:210px}
/* Cover (4 Dec): kept inside the middle 3:4 so the profile grid crop shows all of it. */
#cover{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,rgba(0,0,0,.15) 0%,rgba(0,0,0,.62) 32%,rgba(0,0,0,.62) 70%,rgba(0,0,0,.15) 100%)}
#cover .cv-in{text-align:center;transform:rotate(-3deg);margin-top:-40px}
#cover .cv-label{display:inline-block;font-family:'Permanent Marker';font-size:52px;color:#1d1b18;background:#f4eddc;padding:8px 28px 0;margin-bottom:26px;box-shadow:0 8px 0 rgba(0,0,0,.3)}
#cover .cv-big{font-family:'Luckiest Guy';font-size:250px;line-height:1;color:#fff;background:var(--cv);padding:40px 50px 10px;margin:0 40px;
  -webkit-text-stroke:14px #14131b;paint-order:stroke fill;box-shadow:0 16px 0 rgba(0,0,0,.35);border-radius:6px;white-space:nowrap}
#cover .cv-small{display:inline-block;margin-top:30px;font-family:'Permanent Marker';font-size:68px;color:#1d1b18;background:#ffd23f;padding:8px 30px 0;box-shadow:0 8px 0 rgba(0,0,0,.3);max-width:900px}
</style>${TD ? `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` : ""}</head><body class="${STYLE === "sketch" || TD ? "sketch" : ""} ${TD ? "td" : ""} ${ep.style === "narr" || ep.style === "film" ? "narr" : ""} ${ep.style === "film" ? "film" : ""} ${ep.style === "film" && OIL ? "oil" : ""}">${TD ? `<canvas id="gl" width="1080" height="1920"></canvas>` : ""}<div id="stage"></div><div id="paper"></div>
<svg width="0" height="0" style="position:absolute">${[0, 1, 2].map((k) => `<filter id="boil${k}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency="0.018" numOctaves="2" seed="${k * 11 + 3}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`).join("")}</svg>
<script>${fs.readFileSync(path.join(here, "kit.js"), "utf8")}</script>
<script>window.LOOK_OIL = ${ep.style === "film" && OIL};</script><script>setup(${JSON.stringify(ep)}, ${JSON.stringify(tl)});</script>${TD ? `<script type="module" src="/kit3d.js"></script>` : ""}</body></html>`;
const page = path.join(OUT, "episode.html");
fs.writeFileSync(page, html);

const dir = path.join(OUT, "frames");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
let server = null, url = pathToFileURL(page).href;
if (TD) {
  const http = await import("node:http");
  const roots = [["/three/", THREE_DIR], ["/fonts/", FONTS], ["/kit3d.js", path.join(here, "kit3d.js")], ["/", OUT]];
  const types = { ".js": "text/javascript", ".html": "text/html", ".woff2": "font/woff2" };
  server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split("?")[0]);
    const [pre, dir] = roots.find(([p]) => u.startsWith(p));
    const f = pre === "/kit3d.js" ? dir : path.join(dir, u.slice(pre.length) || "episode.html");
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  url = `http://127.0.0.1:${server.address().port}/episode.html`;
}
// Frames are a function of the clock, so several browsers can share them out (2 Jan 2027: the painted look took over an hour with one).
const WORKERS = Math.max(1, Number(process.env.WORKERS) || (TD ? Math.min(2, os.cpus().length) : 1));
const T0 = Date.now();
async function draw(worker) {
const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
p.on("pageerror", (e) => console.warn("  page error:", e.message));
await p.goto(url);
if (TD) await p.waitForFunction(() => !!window.World, null, { timeout: 60000 });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
for (let i = worker; i < n; i += WORKERS) {
  if (only && !only.includes(i)) continue;
  // Sketch: the picture moves on twos (15 drawings a second), like hand animation.
  await p.evaluate((t) => window.draw(t), STYLE === "sketch" ? Math.floor(i / 2) * 2 / FPS : i / FPS);   // 3D moves on every frame
  if (!only && worker === 0 && i % 300 < WORKERS) console.log(`  ${i} of ${n} frames, ${Math.round((Date.now() - T0) / 1000)}s`);
  await p.screenshot({ path: path.join(dir, String(i).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 92 });
}
await b.close();
}
const n = Math.round(tl.seconds * FPS);
const only = process.env.FRAMES ? process.env.FRAMES.split(",").map(Number) : null;
await Promise.all(Array.from({ length: WORKERS }, (_, w) => draw(w)));
const missing = only ? 0 : n - fs.readdirSync(dir).length;
if (missing) throw new Error(`${missing} frames were not drawn`);
if (server) server.close();
if (only) { console.log(`stills in ${dir} (${n} frames in the full episode, ${tl.seconds}s)`); process.exit(0); }

const tmp = path.join(OUT, `${name}.part.mp4`);
// Film style (29 Dec): the reference reels were mixed to -14 LUFS; ffmpeg's loudnorm brings ours there.
// Two passes: measure, then apply linearly (single-pass loudnorm landed at -16 with the silent stretches).
let audioF = [];
if (ep.style === "film") {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", path.join(OUT, "audio.wav"), "-af", "loudnorm=I=-13.5:TP=-1.0:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" });
  const m = `${r.stdout || ""}${r.stderr || ""}`;
  let j = null;
  try { j = JSON.parse((m.match(/\{[\s\S]*\}/) || [])[0]); } catch {}
  audioF = j ? ["-af", `loudnorm=I=-13.5:TP=-1.0:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`] : ["-af", "loudnorm=I=-14:TP=-1.2:LRA=11"];
}
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%05d.jpg"), "-i", path.join(OUT, "audio.wav"), ...audioF,
  // Film: particles and grain make every frame different, so the bitrate is capped (a 50 s test was 184 MB at crf 18).
  "-c:v", "libx264", "-preset", "veryfast", ...(ep.style === "film" ? ["-crf", "20", "-maxrate", "9M", "-bufsize", "18M"] : ["-crf", "18"]), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
  "-shortest", "-movflags", "+faststart", tmp]);
fs.renameSync(tmp, path.join(OUT, `${name}.mp4`));
console.log(`${name}.mp4 (${tl.seconds}s)`);
