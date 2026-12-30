/**
 * Films one true story for Instagram, acted out in 3D (30 Dec; the first version was still drawings with captions and
 * the owner found nothing happened in it).
 *   node scripts/stories/film.mjs <story number> <outdir>      -> story-N.mp4, caption.txt
 * The words, shots and sound cues are in acts/<n>.mjs, the world in world.js, the voice and sound in voice.py.
 * Env: PW, CHROME, KOKORO (voice dir or "none"), FONTS (@fontsource dir), THREE; FRAMES=1.5,20 (stills only, seconds);
 * JOBS (browsers drawing at once, default 2). 1080x1920, 30 fps; every frame is a function of the clock.
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { STORIES } from "../../lib/stories.mjs";

const st = STORIES.find((s) => s.n === Number(process.argv[2])), OUT = path.resolve(process.argv[3] || "/tmp/story");
if (!st) throw new Error("no such story");
const HERE = path.dirname(new URL(import.meta.url).pathname), FPS = 30;
const { lines } = await import(`./acts/${st.n}.mjs`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "in.json"), JSON.stringify({ lines: lines.map(({ shots, ...l }) => l), ask: st.ask }));
execFileSync("python3", [path.join(HERE, "voice.py"), path.join(OUT, "in.json"), OUT, process.env.KOKORO || "none"], { stdio: "inherit" });
const tl = JSON.parse(fs.readFileSync(path.join(OUT, "timeline.json"), "utf8"));

const FONTS = path.resolve(process.env.FONTS || "node_modules/@fontsource"), THREE = path.resolve(process.env.THREE || path.join(FONTS, "../three"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
fs.writeFileSync(path.join(OUT, "film.html"), `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:Poppins;font-weight:800;src:url(/fonts/poppins/files/poppins-latin-800-normal.woff2)}@font-face{font-family:Poppins;font-weight:600;src:url(/fonts/poppins/files/poppins-latin-600-normal.woff2)}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000;color:#fff;font-family:Poppins,Arial,sans-serif;font-weight:800}#gl{position:absolute;inset:0;width:1080px;height:1920px}
#cap{position:absolute;left:60px;right:60px;top:1270px;text-align:center;font-size:104px;line-height:1.08;text-shadow:0 5px 0 rgba(0,0,0,.45),0 0 34px rgba(0,0,0,.8);-webkit-text-stroke:12px rgba(8,10,16,.85);paint-order:stroke fill;text-wrap:balance}
#cap i{font-style:normal;color:#ffd23f}
#title{position:absolute;left:60px;right:60px;top:210px;text-align:center;font-size:80px;line-height:1.08;text-wrap:balance;-webkit-text-stroke:12px rgba(8,10,16,.8);paint-order:stroke fill;text-shadow:0 0 40px rgba(0,0,0,.8)}#title b{display:block;width:max-content;margin:0 auto 22px;font-size:38px;color:#111;background:#ffd23f;padding:8px 24px;-webkit-text-stroke:0;text-shadow:none;letter-spacing:2px}
#end{position:absolute;inset:0;background:rgba(6,8,14,.72);padding:640px 80px 0;text-align:center;opacity:0;font-size:104px;line-height:1.08;text-wrap:balance}#end p{font-size:46px;font-weight:600;line-height:1.4;margin:50px 0 0;color:#ffd23f}
</style><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<canvas id="gl" width="1080" height="1920"></canvas><div id="title"><b>TRUE STORY</b>${esc(st.title)}</div><div id="cap"></div><div id="end">${esc(st.ask)}<p>Tell us in the comments.<br>A true story every Wednesday.</p></div>
<script type="module">
const TL=${JSON.stringify(tl)};await Promise.all([document.fonts.load("800 40px Poppins"),document.fonts.load("600 40px Poppins")]);
await import("/world.js");const act=await import("/act.js");const S=[];
act.lines.forEach((l,i)=>{const b=TL.beats[i],next=TL.beats[i+1]?TL.beats[i+1].start:TL.seconds,sum=l.shots.reduce((a,s)=>a+s[0],0);let t=b.start;l.shots.forEach(([wt,fn],j)=>{const d=(next-b.start)*wt/sum;S.push({t0:t,t1:t+d,fn});t+=d})});
// The last picture keeps moving behind the closing question.
S.at(-1).t1=TL.endAt;const lastT0=S.at(-1).t0;
window.setup(S,act.extra||null);const cap=document.getElementById("cap"),ti=document.getElementById("title"),en=document.getElementById("end"),E=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};let was="";
window.at=t=>{window.frame(t);let c=null;TL.beats.forEach(b=>b.chunks.forEach(x=>{if(t>=x.t-.03&&t<x.e)c=x}));const h=c?c.html:"";if(h!==was){cap.innerHTML=h;was=h}
if(c){const q=Math.min(1,(t-c.t+.03)/.12);cap.style.transform="scale("+(0.86+.14*(1-Math.pow(1-q,3))+(q<1?.05*Math.sin(q*Math.PI):0))+")"}
ti.style.opacity=1-E((t-TL.titleEnd)/.25);en.style.opacity=E((t-TL.endAt+.1)/.3)};window.ok=true</script>`);

const roots = [["/three/", THREE], ["/fonts/", FONTS], ["/world.js", path.join(HERE, "world.js")], ["/act.js", path.join(HERE, `acts/${st.n}.mjs`)], ["/", OUT]];
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), [pre, d] = roots.find(([p]) => u.startsWith(p)), f = pre.endsWith(".js") ? d : path.join(d, u.slice(pre.length));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".woff2": "font/woff2" }[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { chromium } = await import(process.env.PW || "playwright");
const open = async () => { const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const page = await br.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; page.on("pageerror", (e) => { errs.push(e.message); console.warn("  page error:", e.message); });
  await page.goto(`http://127.0.0.1:${server.address().port}/film.html`); await page.waitForFunction(() => window.ok, null, { timeout: 120000 });
  return { br, shot: async (t) => { await page.evaluate((x) => window.at(x), t); if (errs.length) throw new Error("the film page failed: " + errs[0]); return page.screenshot({ type: "jpeg", quality: 92, timeout: 120000 }); } }; };
if (process.env.FRAMES) {
  const p = await open(), t0 = Date.now(), T = process.env.FRAMES === "shots" ? tl.beats.flatMap((b, i) => { const e = tl.beats[i + 1]?.start ?? tl.endAt, l = lines[i], s = l.shots.reduce((a, x) => a + x[0], 0); let t = b.start; return l.shots.map(([q]) => { const d = (e - b.start) * q / s; t += d; return (t - d * 0.4).toFixed(2); }); }) : process.env.FRAMES.split(",");
  for (const [i, t] of T.entries()) fs.writeFileSync(path.join(OUT, `f-${String(i).padStart(2, "0")}.jpg`), await p.shot(Number(t)));
  console.log(`${T.length} stills, ${((Date.now() - t0) / T.length / 1000).toFixed(2)}s each; film ${tl.seconds}s`); await p.br.close(); server.close(); process.exit(0);
}
// The film is drawn in pieces at the same time, one encoded file each, then joined without encoding again.
const N = Math.floor(tl.seconds * FPS), JOBS = Number(process.env.JOBS || 2), parts = Array.from({ length: JOBS }, (_, j) => [Math.floor(N * j / JOBS), Math.floor(N * (j + 1) / JOBS)]);
await Promise.all(parts.map(async ([a, b], j) => { const p = await open(), f = path.join(OUT, `part-${j}.mp4`);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", f], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error("ffmpeg " + c)) : ok())));
  for (let i = a; i < b; i++) { if (!ff.stdin.write(await p.shot(i / FPS))) await new Promise((r) => ff.stdin.once("drain", r)); if ((i - a) % 300 === 0) console.log(`  piece ${j + 1}: ${i - a}/${b - a}`); }
  ff.stdin.end(); await done; await p.br.close(); }));
server.close();
fs.writeFileSync(path.join(OUT, "parts.txt"), parts.map((_, j) => `file 'part-${j}.mp4'`).join("\n"));
// Loudness measured first, then set to Instagram's usual -14 LUFS.
const m = spawnSync("ffmpeg", ["-hide_banner", "-i", path.join(OUT, "audio.wav"), "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" });
let af = "loudnorm=I=-14:TP=-1.2:LRA=11";
try { const j = JSON.parse(m.stderr.match(/\{[\s\S]*\}/)[0]); af += `:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`; } catch {}
const file = path.join(OUT, `story-${st.n}.mp4`), tmp = path.join(OUT, "joined.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(OUT, "parts.txt"), "-i", path.join(OUT, "audio.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", tmp]);
fs.renameSync(tmp, file);
const tag = { 1: "argentina", 2: "scam", 3: "zambia", 4: "haiti", 5: "newfoundland", 6: "monaco" }[st.n] || "money";
fs.writeFileSync(path.join(OUT, "caption.txt"), `${st.title}.\n\n${st.tease}\n\n${st.ask}\n\nA true story, with its sources, at ledgedesk.com/stories/${st.slug}. Researched and written with AI; the scenes are re-created. For learning, not advice.\n\n#truestory #debt #history #${tag}`);
console.log(`story ${st.n}: ${tl.seconds}s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
