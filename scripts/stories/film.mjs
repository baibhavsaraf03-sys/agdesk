/**
 * Films one true story for Instagram: the same drawings and the same words as the web page, told by Theo.
 *   node scripts/stories/film.mjs <story number> <outdir>      -> story-N.mp4, caption.txt
 * Env: PW (playwright index.mjs), CHROME (optional), KOKORO (voice dir or "none"), FRAMES=1,2,3 (stills only).
 * 1080x1920, 30 fps. The CSS animations are paused and stepped by the clock, so every frame is exact.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { STORIES } from "../../lib/stories.mjs";
import { scene } from "../../lib/story-scenes.mjs";

const st = STORIES.find((s) => s.n === Number(process.argv[2])), OUT = path.resolve(process.argv[3] || "/tmp/story");
if (!st) throw new Error("no such story");
const HERE = path.dirname(new URL(import.meta.url).pathname), FPS = 30;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "in.json"), JSON.stringify({ lines: [st.title + ".", ...st.beats.map((b) => b.p)] }));
execFileSync("python3", [path.join(HERE, "voice.py"), path.join(OUT, "in.json"), OUT, process.env.KOKORO || "none"], { stdio: "inherit" });
const tl = JSON.parse(fs.readFileSync(path.join(OUT, "timeline.json"), "utf8"));
// The first line spoken is the title, over the first picture; it is already on screen, so it gets no caption.
const hook = tl.beats.shift(); tl.hookEnd = hook.end;

const F = process.env.FONTS;
const face = (n, f, w) => { const p = F && path.join(F, f); return p && fs.existsSync(p) ? `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(p).toString("base64")})}` : ""; };
const html = `<!DOCTYPE html><meta charset="utf-8"><style>
${face("Barlow Condensed", "barlow-condensed/files/barlow-condensed-latin-700-normal.woff2", 700)}${face("Barlow", "barlow/files/barlow-latin-600-normal.woff2", 600)}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#052d37;color:#fff;font-family:"Barlow Condensed",Arial,sans-serif;font-weight:700}
.b{position:absolute;inset:0;opacity:0;background:#052d37}.pic{position:absolute;left:0;top:0;width:1080px;height:1190px;overflow:hidden}.pic svg{display:block;width:1080px;height:1190px;transform-origin:34% 66%}
.w{position:absolute;left:70px;top:1224px;font:600 34px Barlow,Arial;color:#ffffffb0}.h{position:absolute;left:70px;right:70px;top:1268px;font-size:66px;line-height:1;color:#ffe05c;text-wrap:balance}
#cap{position:absolute;left:70px;right:120px;top:1432px;font-size:90px;line-height:1.05;text-wrap:balance}
#title{position:absolute;left:70px;right:70px;top:64px;font-size:88px;line-height:.98;color:#0b2329;text-wrap:balance}
#end{position:absolute;inset:0;background:#ffe05c;color:#0b2329;padding:520px 80px 0;opacity:0;font-size:112px;line-height:1}#end p{font:600 46px/1.35 Barlow,Arial;margin:44px 0 0}
@keyframes bob{50%{transform:translateY(6px) rotate(.4deg)}}@keyframes drift{50%{transform:translateX(26px)}}@keyframes fall{to{transform:translateY(46px)}}
.bob{animation:bob 6s ease-in-out infinite;transform-origin:640px 560px}.drift{animation:drift 9s ease-in-out infinite}.snowf{animation:fall 7s linear infinite alternate}
</style>${st.beats.map((b) => `<div class="b"><div class="pic">${scene(b.s).replace("0 0 1200 700", "272 0 660 700")}</div><div class="w">${b.w}</div><div class="h">${b.h}</div></div>`).join("")}
<div id="title">${st.title}</div><div id="cap"></div><div id="end">${st.ask}<p>Tell us in the comments.<br>A true story every Wednesday.<br>ledgedesk.com</p></div>
<script>const TL=${JSON.stringify(tl)},B=[...document.querySelectorAll(".b")],A=document.getAnimations();A.forEach(a=>a.pause());
const st=TL.beats.map((b,i)=>i?b.voice-.4:0),last=TL.beats.at(-1).end+.5,E=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
window.at=t=>{A.forEach(a=>a.currentTime=t*1000);let i=0;st.forEach((s,k)=>{if(t>=s)i=k});
B.forEach((e,k)=>{const o=k===i?E((t-st[k])/.35):k===i-1?1:0;e.style.opacity=k===0&&i===0?1:o;e.style.zIndex=k;const d=(st[k+1]??TL.seconds)-st[k];e.querySelector(".pic svg").style.transform="scale("+(1+.09*Math.max(0,Math.min(1,(t-st[k])/d)))+")"});
const b=TL.beats[i];let c="";b.chunks.forEach(x=>{if(t>=x.t-.04)c=x.text});if(t<b.voice-.05||t>b.end+.35)c="";const q=document.getElementById("cap");q.style.zIndex=90;if(q.textContent!==c)q.textContent=c;
const T=document.getElementById("title");T.style.zIndex=95;T.style.opacity=1-E((t-TL.hookEnd-.3)/.4);const Z=document.getElementById("end");Z.style.zIndex=99;Z.style.opacity=E((t-last)/.35)}</script>`;
fs.writeFileSync(path.join(OUT, "film.html"), html);

const { chromium } = await import(process.env.PW || "playwright");
const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto("file://" + path.join(OUT, "film.html")); await page.evaluate(() => document.fonts.ready);
const shot = async (t) => { await page.evaluate((x) => window.at(x), t); return page.screenshot({ type: "jpeg", quality: 92 }); };
if (process.env.FRAMES) {
  for (const t of process.env.FRAMES.split(",")) fs.writeFileSync(path.join(OUT, `f-${t}.jpg`), await shot(Number(t)));
  await br.close(); process.exit(0);
}
// Loudness measured first, then set to Instagram's usual -14 LUFS.
const m = spawnSync("ffmpeg", ["-hide_banner", "-i", path.join(OUT, "audio.wav"), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" });
let af = "loudnorm=I=-14:TP=-1.2:LRA=11";
try { const j = JSON.parse(m.stderr.match(/\{[\s\S]*\}/)[0]); af += `:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`; } catch {}
const file = path.join(OUT, `story-${st.n}.mp4`), tmp = path.join(OUT, "part.mp4");
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-i", path.join(OUT, "audio.wav"), "-af", af, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error("ffmpeg " + c)) : ok())));
const N = Math.floor(tl.seconds * FPS);
for (let i = 0; i < N; i++) { const b = await shot(i / FPS); if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once("drain", r)); }
ff.stdin.end(); await done; await br.close(); fs.renameSync(tmp, file);
const tag = { 1: "argentina", 2: "history", 3: "zambia", 4: "haiti", 5: "newfoundland", 6: "monaco" }[st.n] || "history";
fs.writeFileSync(path.join(OUT, "caption.txt"), `${st.title}.\n\n${st.tease}\n\n${st.ask}\n\nA true story, with its sources, at ledgedesk.com/stories/${st.slug}. Researched and written with AI. For learning, not advice.\n\n#truestory #debt #history #${tag === "history" ? "money" : tag}`);
console.log(`story ${st.n}: ${tl.seconds}s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
