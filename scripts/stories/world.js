/*
 * The 3D world for the true-story films (30 Dec, owner: "there's nothing going on in the video... make the
 * video do something"). The events are acted out: ships, crowds, courtrooms, fires, money. Everything is a
 * function of the clock, so any frame can be drawn alone and the film can be drawn in pieces side by side.
 * A story's shots live in acts/<n>.mjs; each shot is a function (w, t, k, D): seconds into the shot, 0 to 1
 * through it, and its length. Figures are the same blocky plastic people as Fix Theo.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

const W = 1080, H = 1920, PI = Math.PI;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog("#000", 40, 200);
const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 900);

/* ---------- helpers ---------- */
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const mix = (a, b, k) => a + (b - a) * k;
export const rnd = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.02, ...o });
const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; return o; };
const box = (w, h, d, m, r = 0, x = 0, y = 0, z = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 14) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z);
function tex(w, h, paint, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
const label = (text, bg, fg, w = 1024, h = 256, size = 0.6) => tex(w, h, (x) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; let s = h * size; x.textAlign = "center"; x.textBaseline = "middle"; do { x.font = `800 ${s}px Poppins, sans-serif`; s -= 4; } while (x.measureText(text).width > w * 0.9); x.fillText(text, w / 2, h * 0.53); });
const G = {};                                   // every set and prop, by name; a shot shows the ones it needs
const group = (name, build) => { const g = new THREE.Group(); G[name] = g; build(g); g.visible = false; scene.add(g); return g; };

/* ---------- light, sky, grade ---------- */
const hemi = new THREE.HemisphereLight("#fff", "#333", 1); scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff", 3); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
// A soft light from the camera, so faces are never black against a bright sky.
const fill = new THREE.DirectionalLight("#fff", 1); scene.add(fill, fill.target);
const fire = [0, 1].map(() => { const l = new THREE.PointLight("#ff8a3a", 0, 60, 1.6); scene.add(l); return l; });
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: "uniform vec3 top; uniform vec3 bot; varying vec3 p; void main(){ float h = clamp(normalize(p).y*1.9+0.04,0.0,1.0); gl_FragColor = vec4(mix(bot,top,pow(h,0.7)),1.0); }" }));
scene.add(sky);
const disc = new THREE.Mesh(new THREE.CircleGeometry(26, 32), glow("#fff", { fog: false })); scene.add(disc);
const puffM = glow("#fff", { fog: false, transparent: true, opacity: 0.9 });
const clouds = new THREE.Group(); scene.add(clouds);
for (let c = 0; c < 14; c++) for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(34 + rnd(c * 9 + k) * 40, 9 + rnd(c + k * 7) * 8, 14), puffM); b.position.set(-330 + c * 50 + k * 18, 95 + rnd(c * 3) * 130 + k * 6, -340); clouds.add(b); }
const MOOD = {
  day: { top: "#2a86d8", bot: "#cfeeff", sun: "#fff2d8", i: 2.5, fill: 0.5, dir: [40, 60, 40], hemi: ["#dff1ff", "#5b7a86", 1.2], fog: [90, 420], water: "#1487a0", cloud: "#ffffff", disc: null, gain: [1.04, 1, 0.98], sat: 1.12 },
  gold: { top: "#e8683f", bot: "#ffd98a", sun: "#ffc27a", i: 3.4, dir: [-50, 22, -40], hemi: ["#ffd9a8", "#5a4660", 1.25], fog: [80, 420], water: "#1b6f86", cloud: "#ffb27a", disc: ["#fff0b8", -120, 46, -420], gain: [1.1, 1, 0.9], sat: 1.12 },
  storm: { top: "#131c28", bot: "#4b6272", sun: "#a9c6dc", i: 1.8, fill: 1.7, dir: [-30, 50, 30], hemi: ["#a9c4d6", "#32444f", 1.35], fog: [40, 230], water: "#1d4a58", cloud: "#22303c", disc: null, gain: [0.97, 1, 1.05], sat: 1.12 },
  night: { top: "#050b1e", bot: "#24407a", sun: "#9fc0ff", i: 1.9, dir: [30, 50, 20], fill: 1.5, hemi: ["#8fb0ee", "#1c2a48", 1.15], fog: [50, 300], water: "#10365a", cloud: "#1a2a50", disc: ["#f4f1dc", 110, 150, -420], gain: [0.95, 1, 1.12], sat: 1 },
  riot: { top: "#0c0a16", bot: "#7a2f1c", sun: "#ff9a5a", i: 1.5, fill: 1.5, dir: [-20, 30, 30], hemi: ["#b98a86", "#2a1c2c", 1.05], fog: [30, 150], water: "#222", cloud: "#3a1a18", disc: null, gain: [1.06, 0.98, 0.94], sat: 1.05 },
  room: { top: "#1a120c", bot: "#1a120c", sun: "#ffd9a0", i: 3.0, dir: [14, 26, 16], hemi: ["#ffe2bd", "#3a2416", 1.0], fog: [40, 120], water: "#222", cloud: null, disc: null, gain: [1.08, 1, 0.9], sat: 1.05 },
  office: { top: "#060b18", bot: "#1b2d52", sun: "#cfe0ff", i: 2.4, fill: 1.9, dir: [10, 22, 16], hemi: ["#c4d2f0", "#3a3448", 1.35], fog: [60, 300], water: "#222", cloud: null, disc: null, gain: [0.96, 1, 1.08], sat: 1 },
  vault: { top: "#120b02", bot: "#4a2c06", sun: "#ffdf9a", i: 3.4, dir: [18, 40, 26], hemi: ["#ffdc9a", "#3a2204", 1.2], fog: [70, 240], water: "#222", cloud: null, disc: null, gain: [1.1, 1, 0.82], sat: 1.12 }
};
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 }));
composer.setPixelRatio(1); composer.setSize(W, H); composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), 0.42, 0.5, 0.86)); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, gain: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, flash: { value: 0 }, red: { value: 0 }, dark: { value: 0 } },
  vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 gain; uniform float sat, flash, red, dark; varying vec2 v; void main(){
    vec2 d = v-0.5; d.x *= 0.62; float r = length(d); vec2 ab = (v-0.5)*red*0.012;
    vec3 c = vec3(texture2D(tDiffuse, v+ab).r, texture2D(tDiffuse, v).g, texture2D(tDiffuse, v-ab).b);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat)*gain; c = (c-0.5)*1.08+0.5;
    c *= 1.0-0.5*smoothstep(0.2,0.75,r); c = mix(c, vec3(0.75,0.04,0.02)*l*1.6, red*0.45*smoothstep(0.1,0.6,r));
    c = mix(c, vec3(1.0), flash)*(1.0-dark); gl_FragColor = vec4(clamp(c,0.0,1.0),1.0); }` });
composer.addPass(grade);

/* ---------- water ---------- */
const waterM = mat("#1487a0", { flatShading: true, roughness: 0.32, metalness: 0.15 });
const waterG = new THREE.PlaneGeometry(520, 520, 110, 110); waterG.rotateX(-PI / 2);
const wBase = waterG.attributes.position.array.slice();
group("sea", (g) => { const m = new THREE.Mesh(waterG, waterM); m.receiveShadow = true; g.add(m); });
export const swell = (x, z, t, a = 1) => a * (Math.sin(x * 0.11 + t * 1.1) * 0.5 + Math.sin(z * 0.17 - t * 1.4 + x * 0.05) * 0.4 + Math.sin((x + z) * 0.31 + t * 2.1) * 0.16);

/* ---------- people: a crowd is eight instanced meshes, so sixty people cost about as much as one ---------- */
const O = new THREE.Object3D(), O2 = new THREE.Object3D(), MM = new THREE.Matrix4();
function crowd(name, n, look) {
  const r = (w, h, d, q) => new RoundedBoxGeometry(w, h, d, 2, q);
  const P = [["leg", r(0.5, 1.5, 0.55, 0.06)], ["leg", r(0.5, 1.5, 0.55, 0.06)], ["top", r(1.14, 1.3, 0.62, 0.1)], ["top", r(0.42, 0.85, 0.46, 0.08)], ["top", r(0.42, 0.85, 0.46, 0.08)], ["skin", r(0.38, 0.45, 0.42, 0.1)], ["skin", r(0.38, 0.45, 0.42, 0.1)], ["skin", r(1, 1, 0.95, 0.24)], ["hair", r(1.06, look.hat ? 0.34 : 0.36, 1.0, 0.12)], ["eye", new THREE.PlaneGeometry(0.62, 0.62)]];
  const faceT = tex(128, 128, (x) => { x.fillStyle = "#16151c"; [38, 90].forEach((c) => { x.beginPath(); x.ellipse(c, 44, 9, 14, 0, 0, 7); x.fill(); }); x.lineWidth = 9; x.strokeStyle = "#16151c"; x.lineCap = "round";
    x.beginPath(); if (look.mad) { x.moveTo(20, 16); x.lineTo(52, 28); x.moveTo(108, 16); x.lineTo(76, 28); x.stroke(); x.beginPath(); x.ellipse(64, 96, 18, 15, 0, 0, 7); x.fill(); } else { x.moveTo(44, 94); x.lineTo(84, 94); x.stroke(); } });
  const g = new THREE.Group(); G[name] = g; g.visible = false; scene.add(g);
  const meshes = P.map(([kind, geo]) => { const m = new THREE.InstancedMesh(geo, kind === "eye" ? new THREE.MeshBasicMaterial({ map: faceT, transparent: true }) : mat("#fff"), n); m.castShadow = kind !== "eye"; m.receiveShadow = kind !== "eye"; m.frustumCulled = false; g.add(m);
    if (kind !== "eye") for (let i = 0; i < n; i++) { const a = look[kind]; m.setColorAt(i, new THREE.Color(a[Math.floor(rnd(i * 7 + kind.length * 3 + (kind === "skin" ? 5 : 0)) * a.length)])); } return m; });
  let gun = null, brim = null, prop = null;
  if (look.gun) { gun = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.2, 2.5), mat("#22242a", { roughness: 0.35, metalness: 0.6 }), n); gun.castShadow = true; gun.frustumCulled = false; g.add(gun); }
  if (look.brim) { brim = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 16), mat(look.brim), n); brim.frustumCulled = false; g.add(brim); }
  if (look.torch) { prop = new THREE.InstancedMesh(new THREE.ConeGeometry(0.28, 0.9, 6), glow("#ffa640"), n); prop.frustumCulled = false; g.add(prop); }
  const put = (m, i, x, y, z, rx = 0, ry = 0, rz = 0, py = 0, pz = 0) => { O2.position.set(x, y, z); O2.rotation.set(rx, ry, rz); O2.scale.set(1, 1, 1); O2.updateMatrix(); MM.makeTranslation(0, py, pz); m.setMatrixAt(i, MM.premultiply(O2.matrix).premultiply(O.matrix)); };
  /* f(i) -> {x,y,z,ry, walk (phase speed), aL, aR (arm lift in radians, forward/up), sL, sR (arms out), lean, aim, hide} */
  g.set = (t, f) => { for (let i = 0; i < n; i++) { const p = f(i) || { hide: 1 }, w = p.walk || 0, ph = rnd(i + 3) * 6.28, s = w ? Math.sin(t * w + ph) : 0, hop = (w ? Math.abs(s) * 0.14 : 0) + (p.jump ? Math.abs(Math.sin(t * 7 + ph)) * p.jump : 0);
      O.position.set(p.x || 0, (p.y || 0) + hop, p.z || 0); O.rotation.set(p.lean || 0, p.ry || 0, p.roll || 0, "YXZ"); O.scale.setScalar(p.hide ? 0 : p.s || 1); O.updateMatrix();
      const aL = p.aim ? 1.5 * p.aim : (p.aL || 0) - s * 0.6 * (p.aL ? 0.2 : 1), aR = p.aim ? 1.5 * p.aim : (p.aR || 0) + s * 0.6 * (p.aR ? 0.2 : 1), inL = p.aim ? 0.45 * p.aim : 0, sL = p.sL || 0, sR = p.sR || 0;
      put(meshes[0], i, -0.27, 1.55, 0, s * 0.7, 0, 0, -0.76); put(meshes[1], i, 0.27, 1.55, 0, -s * 0.7, 0, 0, -0.76); put(meshes[2], i, 0, 2.2, 0);
      put(meshes[3], i, -0.8, 2.72, 0, -aL, 0, inL - sL, -0.4); put(meshes[4], i, 0.8, 2.72, 0, -aR, 0, -inL * 0.6 + sR, -0.4); put(meshes[5], i, -0.8, 2.72, 0, -aL, 0, inL - sL, -1.0); put(meshes[6], i, 0.8, 2.72, 0, -aR, 0, -inL * 0.6 + sR, -1.0);
      const hy = p.look || Math.sin(t * 0.8 + ph) * 0.12; put(meshes[7], i, 0, 3.38, 0, p.nod || 0, hy, 0); put(meshes[8], i, 0, 3.38, 0, p.nod || 0, hy, 0, look.hat ? 0.52 : 0.46, look.hat ? 0 : -0.05); put(meshes[9], i, 0, 3.38, 0, p.nod || 0, hy, 0, 0.02, 0.485);
      if (brim) put(brim, i, 0, 3.38, 0, 0, hy, 0, 0.4); if (prop) put(prop, i, 0.8, 2.72, 0, -aR, 0, sR, i % 3 ? -99 : -1.7);
      if (gun) { const a = p.aim || 0; put(gun, i, mix(0.55, 0.42, a), mix(2.0, 2.95, a), mix(0.42, 0.9, a), mix(-1.1, 0, a), 0, mix(0.35, 0, a), 0, mix(0, 0.45, a)); } }
    [...meshes, gun, brim, prop].forEach((m) => { if (m) m.instanceMatrix.needsUpdate = true; }); };
  return g;
}
const SKIN = ["#f1c9a5", "#e2b08a", "#c68863", "#a86f4c", "#8a5a3c"], DARK = ["#8a5a3c", "#6b4430", "#5a3826", "#7a4e34"], HAIR = ["#141217", "#3b2418", "#23202b", "#6b4a2a"];
crowd("sailors", 40, { skin: ["#f1c9a5", "#e2b08a", "#c68863"], top: ["#f6f7f8"], leg: ["#f6f7f8", "#e8ecf0"], hair: ["#ffffff"], hat: 1, gun: 1 });
crowd("cadets", 40, { skin: ["#f1c9a5", "#e2b08a", "#c68863"], top: ["#f6f7f8", "#1d2f5c"], leg: ["#f6f7f8"], hair: ["#ffffff"], hat: 1 });
crowd("port", 12, { skin: DARK, top: ["#ffb020", "#ff8a1f"], leg: ["#24324a"], hair: ["#ffffff", "#f5d020"], hat: 1 });
crowd("suits", 16, { skin: SKIN, top: ["#1c2333", "#2a2f3c", "#33251f"], leg: ["#161b28", "#22252e"], hair: HAIR });
crowd("mob", 70, { skin: SKIN, top: ["#c43b3b", "#3d6fb0", "#e0a526", "#4b8a5a", "#7a5a9c", "#d9d4c8", "#444a58"], leg: ["#2b2a33", "#3f5d8f", "#4a3628"], hair: HAIR, mad: 1, torch: 1 });

/* A leading figure with a real face, for close-ups. */
const FACE = {};
function faceTex(kind, brow, iris) { const key = kind + brow + iris; return FACE[key] ||= tex(256, 256, (x) => {
  x.lineCap = "round"; const talk = kind.endsWith("_t"), f = kind.replace("_t", "");
  [[88, -1], [168, 1]].forEach(([cx, s]) => { const ry = f === "shock" ? 34 : f === "mad" ? 20 : 28; x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx, 112, 25, ry + 4, 0, 0, 7); x.fill(); x.fillStyle = iris; x.beginPath(); x.ellipse(cx, 114, 16, Math.min(ry, 24) * 0.9, 0, 0, 7); x.fill(); x.fillStyle = "#0c0b10"; x.beginPath(); x.ellipse(cx, 114, 8, 11, 0, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(cx - 6, 104, 6, 0, 7); x.fill();
    x.strokeStyle = "#16151c"; x.lineWidth = 7; x.beginPath(); x.ellipse(cx, 112, 26, ry + 5, 0, PI * 1.06, PI * 1.94); x.stroke(); x.strokeStyle = brow; x.lineWidth = 13; x.beginPath();
    if (f === "mad") { x.moveTo(cx + s * 30, 62); x.lineTo(cx - s * 24, 86); } else if (f === "shock") { x.moveTo(cx - 24, 54); x.quadraticCurveTo(cx, 42, cx + 24, 54); } else if (f === "smug") { x.moveTo(cx - 26, s > 0 ? 60 : 78); x.lineTo(cx + 26, s > 0 ? 66 : 78); } else { x.moveTo(cx - 24, 70); x.lineTo(cx + 24, 70); } x.stroke(); });
  x.strokeStyle = "#3a1a1e"; x.fillStyle = "#5b1f2a"; x.lineWidth = 7; x.beginPath();
  if (talk || f === "shock") { x.ellipse(128, 196, talk ? 24 : 16, talk ? 17 : 22, 0, 0, 7); x.fill(); x.stroke(); if (talk) { x.fillStyle = "#fff"; x.fillRect(110, 182, 36, 8); } }
  else { if (f === "smug") { x.moveTo(100, 196); x.quadraticCurveTo(140, 208, 158, 182); } else if (f === "mad") { x.moveTo(100, 202); x.quadraticCurveTo(128, 186, 156, 202); } else if (f === "happy") { x.moveTo(98, 186); x.quadraticCurveTo(128, 216, 158, 186); } else { x.moveTo(106, 196); x.lineTo(150, 196); } x.stroke(); } }); }
function hero(name, L) {
  return group(name, (g) => {
    const m = { skin: mat(L.skin), top: mat(L.top), leg: mat(L.leg || "#22252e"), hair: mat(L.hair || "#23202b", { roughness: 0.85 }) }, body = new THREE.Group(); g.add(body);
    const legs = [-0.27, 0.27].map((x) => { const p = new THREE.Group(); p.position.set(x, 1.55, 0); p.add(box(0.5, 1.45, 0.55, m.leg, 0.06, 0, -0.72, 0), box(0.54, 0.24, 0.7, mat("#17181d"), 0.08, 0, -1.44, 0.06)); body.add(p); return p; });
    body.add(box(L.robe ? 1.5 : 1.14, L.robe ? 2.6 : 1.3, L.robe ? 0.9 : 0.62, m.top, 0.1, 0, L.robe ? 1.6 : 2.2, 0));
    if (L.tie) { body.add(box(0.5, 0.7, 0.04, mat("#f4f1ea"), 0, 0, 2.46, 0.31), box(0.15, 0.72, 0.04, mat(L.tie), 0, 0, 2.42, 0.34)); [-1, 1].forEach((s) => { const lp = box(0.2, 0.8, 0.05, m.top, 0, s * 0.27, 2.44, 0.335); lp.rotation.z = s * 0.24; body.add(lp); }); }
    if (L.medal) { [0, 1, 2].forEach((k) => body.add(box(0.14, 0.16, 0.05, glow(["#e2b53c", "#c8202f", "#5aa9e6"][k]), 0, 0.2 + k * 0.16, 2.55, 0.33))); [-1, 1].forEach((s) => body.add(box(0.42, 0.12, 0.6, mat("#e2b53c", { metalness: 0.5 }), 0.04, s * 0.72, 2.86, 0))); }
    if (L.bands) body.add(box(0.4, 0.6, 0.06, mat("#fff"), 0, 0, 2.5, 0.47));
    const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * (L.robe ? 0.92 : 0.8), 2.7, 0); p.add(box(0.46, 0.86, 0.5, m.top, 0.1, 0, -0.38, 0), box(0.4, 0.5, 0.44, m.skin, 0.12, 0, -1.02, 0)); body.add(p); return p; });
    const head = new THREE.Group(); head.position.y = 3.38; body.add(head); head.add(box(1, 1, 0.95, m.skin, 0.27));
    const fm = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6 }); const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94), fm); fp.position.z = 0.483; head.add(fp);
    if (L.wig) { const w = mat("#e9e4d6"); head.add(box(1.16, 0.4, 1.1, w, 0.16, 0, 0.45, -0.02)); [-1, 1].forEach((s) => { for (let k = 0; k < 4; k++) head.add(box(0.26, 0.26, 0.5, w, 0.12, s * 0.58, 0.24 - k * 0.26, -0.02)); }); }
    else if (L.cap) { head.add(box(1.16, 0.3, 1.1, mat(L.cap), 0.1, 0, 0.6, 0), box(1.04, 0.16, 1.02, mat("#14161c"), 0.04, 0, 0.42, 0), box(0.86, 0.06, 0.4, mat("#14161c"), 0.02, 0, 0.36, 0.6), box(0.22, 0.22, 0.05, glow("#ffd35c"), 0, 0, 0.6, 0.56)); }
    else if (L.curls) { for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, r = i % 2 ? 0.46 : 0.22; const c = box(0.32, 0.28, 0.32, m.hair, 0.12, Math.cos(a) * r, 0.55 + (i % 3) * 0.05, Math.sin(a) * r - 0.05); c.rotation.set(i, i * 2, 0); head.add(c); } head.add(box(1.04, 0.22, 0.4, m.hair, 0.1, 0, 0.42, 0.33)); }
    else if (L.top2) head.add(cyl(0.5, 0.52, 0.9, mat("#15151b"), 0, 0.98, 0), cyl(0.82, 0.82, 0.08, mat("#15151b"), 0, 0.55, 0));
    else { head.add(box(1.08, 0.34, 1.04, m.hair, 0.13, 0, 0.46, -0.03), box(1.06, 0.6, 0.3, m.hair, 0.1, 0, 0.12, -0.42)); }
    if (L.glasses) { const gm = mat("#111318"); [-1, 1].forEach((s) => head.add(box(0.42, 0.3, 0.04, glow("#b8d8ff", { transparent: true, opacity: 0.45 }), 0, s * 0.24, 0.07, 0.51), box(0.46, 0.05, 0.05, gm, 0, s * 0.24, 0.23, 0.52))); }
    /* o: x,y,z,ry, face, talk, aL,aR,sL,sR, walk, lean, look, nod */
    g.set = (t, o) => { g.visible = true; g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.ry || 0; const s = o.walk ? Math.sin(t * o.walk) : 0; legs[0].rotation.x = s * 0.7; legs[1].rotation.x = -s * 0.7; body.position.y = Math.abs(s) * 0.14 + Math.sin(t * 2.4) * 0.02; body.rotation.x = o.lean || 0;
      arms[0].rotation.set(-(o.aL || 0) - s * 0.5, 0, -(o.sL || 0)); arms[1].rotation.set(-(o.aR || 0) + s * 0.5, 0, o.sR || 0); const tk = o.talk && Math.sin(t * 17) > -0.1; head.rotation.set((o.nod || 0) + (o.talk ? Math.sin(t * 9) * 0.05 : 0), o.look || Math.sin(t * 0.9) * 0.06, o.tilt || 0); const f = faceTex((o.face || "calm") + (tk ? "_t" : ""), L.hair || "#23202b", L.iris || "#4a3020"); if (fm.map !== f) { fm.map = f; fm.needsUpdate = true; } };
  });
}
hero("theo", { skin: "#d79a72", top: "#2f9e6a", leg: "#3f5d8f", hair: "#3b2418", curls: 1 });
hero("judge", { skin: "#6b4430", top: "#15131a", robe: 1, bands: 1, wig: 1, hair: "#d8d3c4" });
hero("judge2", { skin: "#e2b08a", top: "#1c2a55", robe: 1, bands: 1, hair: "#b9b4ac", glasses: 1 });
hero("boss", { skin: "#e6bd98", top: "#141a28", leg: "#141a28", tie: "#c8202f", hair: "#8d8f98", iris: "#4b6a86" });
hero("captain", { skin: "#d9a57e", top: "#142448", leg: "#142448", cap: "#ffffff", medal: 1, hair: "#2b2320" });
hero("official", { skin: "#5a3826", top: "#f2f4f6", leg: "#24324a", cap: "#ffffff", hair: "#141217" });

/* ---------- a tall ship ---------- */
const flagT = (rows, extra) => tex(256, 160, (x, w, h) => { rows.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h / rows.length, w, h / rows.length + 1); }); extra && extra(x, w, h); });
const ARG = flagT(["#6cb7ea", "#ffffff", "#6cb7ea"], (x) => { x.fillStyle = "#f2b233"; x.beginPath(); x.arc(128, 80, 19, 0, 7); x.fill(); });
export const flags = { ARG, GHA: flagT(["#ce1126", "#fcd116", "#006b3f"], (x) => { x.fillStyle = "#111"; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 9 : 24; x.lineTo(128 + Math.cos(a) * r, 82 + Math.sin(a) * r); } x.fill(); }) };
const FLAGS = [];
function flag(t, w, h) { const g = new THREE.PlaneGeometry(w, h, 12, 4), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 })); g.translate(w / 2, 0, 0); const base = g.attributes.position.array.slice(); m.wave = (tt) => { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 2] = Math.sin(base[i] * 1.3 / w * 5 - tt * 7) * 0.09 * base[i]; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; FLAGS.push(m); return m; }
function ship(name, L) {
  return group(name, (g) => {
    const body = new THREE.Group(); g.add(body); const N = 28, A = 32, pos = [], uv = [], idx = [], sec = [[1, 0], [0.98, -2.2], [0.86, -4.6], [0.5, -7], [0, -8.4]];
    const beam = (u) => 5.2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.4 : 4)), 0.62), deck = (u) => 0.9 * u * u + (u > 0.8 ? (u - 0.8) * 3 : 0);
    [1, -1].forEach((s) => { const b0 = pos.length / 3; for (let i = 0; i <= N; i++) { const u = -1 + 2 * i / N; sec.forEach(([bw, y]) => { pos.push(u * A + (u > 0.7 ? -y * -0.35 * (u - 0.7) * 3 : 0), deck(u) + 1 + y, s * beam(u) * bw + 0.001 * s); uv.push(i / N, 1 + y / 8.4); }); }
      for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = b0 + i * 5 + j, b = a + 5; s > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } });
    const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
    const ht = tex(2048, 256, (x, w, h) => { x.fillStyle = L.hull; x.fillRect(0, 0, w, h); x.fillStyle = L.line; x.fillRect(0, 26, w, 8); if (L.ports) { x.fillStyle = "#efe6cf"; x.fillRect(0, 62, w, 46); x.fillStyle = "#17130f"; for (let i = 0; i < 26; i++) x.fillRect(120 + i * 70, 68, 34, 34); } else { x.fillStyle = "#16202c"; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(90 + i * 48, 78, 8, 0, 7); x.fill(); } } x.fillStyle = L.boot; x.fillRect(0, 196, w, 60); });
    body.add(mesh(hg, new THREE.MeshStandardMaterial({ map: ht, side: THREE.DoubleSide, roughness: 0.5 })));
    const ds = new THREE.Shape(); for (let i = 0; i <= N; i++) { const u = -1 + 2 * i / N; ds.lineTo(u * A, beam(u) * 0.97); } for (let i = N; i >= 0; i--) { const u = -1 + 2 * i / N; ds.lineTo(u * A, -beam(u) * 0.97); }
    const dk = new THREE.ShapeGeometry(ds); dk.rotateX(PI / 2); const dt = tex(64, 256, (x) => { x.fillStyle = "#b98a56"; x.fillRect(0, 0, 64, 256); x.fillStyle = "#8a6238"; for (let i = 0; i < 16; i++) x.fillRect(0, i * 16, 64, 2); }, [0.05, 0.12]);
    const d = mesh(dk, new THREE.MeshStandardMaterial({ map: dt, side: THREE.DoubleSide, roughness: 0.85 }), 0, 0.05, 0, false); body.add(d);
    [-14, 4, 20].forEach((x, k) => body.add(box(k === 1 ? 7 : 5, 2.2, 4, mat(L.house), 0.1, x - 3, 1.2, 0), box(k === 1 ? 7.6 : 5.6, 0.25, 4.6, mat("#9c7444"), 0, x - 3, 2.4, 0)));
    const wood = mat(L.mast), sailM = new THREE.MeshStandardMaterial({ color: L.sail, side: THREE.DoubleSide, roughness: 0.9, emissive: L.sail, emissiveIntensity: 0.16 }), sails = [];
    const sp = cyl(0.16, 0.34, 17, wood, A + 5.5, 4.4, 0, 8); sp.rotation.z = -PI / 2 + 0.28; body.add(sp);
    [[-19, 33], [0, 40], [17, 36]].forEach(([mx, mh], mi) => { body.add(cyl(0.2, 0.5, mh, wood, mx, mh / 2, 0, 8)); const rows = 5; for (let r = 0; r < rows; r++) { const y0 = 7 + r * (mh - 9) / rows, h = (mh - 9) / rows - 0.6, w = 15.5 - r * 2.3; const y = box(0.22, 0.22, w, wood, 0, mx + 0.35, y0 + h, 0); body.add(y);
        const sg = new THREE.PlaneGeometry(w * 0.95, h, 8, 5), p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getY(i) / h; p.setZ(i, (1 - a * a) * (0.25 - b * b + 0.25) * 4.4); } sg.rotateY(PI / 2); sg.translate(0, -h / 2, 0); sg.computeVertexNormals(); const s = mesh(sg, sailM, mx + 0.5, y0 + h - 0.12, 0); s.full = 1; body.add(s); sails.push(s); }
      const pts = []; [-1, 1].forEach((s) => { for (let q = -3; q <= 3; q++) pts.push(mx + q * 0.9, 0.5, s * 4.9, mx, mh * 0.72, 0); }); pts.push(mx, mh, 0, mi === 2 ? A + 12 : [0, 17][mi], mi === 2 ? 6 : 22, 0); const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); body.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#2a2320" }))); });
    // Rails: posts and a top bar the crew stand behind.
    const rail = mat(L.rail || "#f4f1ea"); for (let i = 1; i < 40; i++) { const u = -1 + i / 20; if (Math.abs(u) > 0.93) continue; [1, -1].forEach((s) => body.add(box(0.12, 1.1, 0.12, rail, 0, u * A, 0.6 + deck(u) * 0.9, s * beam(u) * 0.97))); if (Math.abs(u) < 0.6) [1, -1].forEach((s) => body.add(box(A / 20 + 0.1, 0.14, 0.18, rail, 0, u * A, 1.15 + deck(u) * 0.9, s * beam(u) * 0.97))); }
    const fl = flag(L.flag, 7, 4.4); fl.position.set(-A - 0.5, 8, 0); fl.rotation.y = PI; body.add(fl, cyl(0.1, 0.1, 9, wood, -A - 0.4, 5.6, 0, 6));
    g.sails = (v) => sails.forEach((s, i) => { const q = clamp(v * 1.35 - (i % 5) * 0.07, 0.07, 1); s.scale.set(q < 0.2 ? 0.25 : 1, q, 1); });
    g.body = body; g.side = beam;
  });
}
ship("frigate", { hull: "#fbfbf8", line: "#d9a93c", boot: "#8c2f2a", house: "#fbfbf8", mast: "#d9a35c", sail: "#e2dccb", flag: ARG });

/* ---------- the port ---------- */
group("quay", (g) => {
  const con = tex(256, 256, (x) => { x.fillStyle = "#8f949a"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,255,255"},.05)`; x.fillRect(rnd(i) * 256, rnd(i + 999) * 256, 6, 6); } x.fillStyle = "#6d7278"; x.fillRect(0, 0, 256, 3); x.fillRect(0, 0, 3, 256); }, [26, 7]);
  g.add(mesh(new THREE.BoxGeometry(210, 12, 56), new THREE.MeshStandardMaterial({ map: con, roughness: 0.9 }), 0, -6, 28, false), box(210, 0.5, 0.8, mat("#f2b81f"), 0, 0, 0.26, 0.4));
  for (let i = -6; i <= 6; i++) { g.add(cyl(0.45, 0.55, 1.3, mat("#23262c"), i * 14, 0.65, 2), cyl(0.7, 0.7, 0.3, mat("#23262c"), i * 14, 1.4, 2)); const ty = mesh(new THREE.TorusGeometry(1.1, 0.42, 8, 18), mat("#17181b"), i * 9, -1.8, -0.3); g.add(ty); }
  const C = ["#c8432f", "#2f6fb0", "#e0a526", "#3d8a5a", "#d9d4c8", "#7a3b2a"]; const rib = (c) => new THREE.MeshStandardMaterial({ map: tex(256, 64, (x) => { x.fillStyle = c; x.fillRect(0, 0, 256, 64); x.fillStyle = "rgba(0,0,0,.2)"; for (let i = 0; i < 32; i++) x.fillRect(i * 8, 0, 3, 64); }), roughness: 0.7 }); const RM = C.map(rib);
  for (let i = 0; i < 46; i++) { const c = i % 9, r = Math.floor(rnd(i + 5) * 4); g.add(mesh(new THREE.BoxGeometry(12, 4.6, 4.8), RM[Math.floor(rnd(i * 3) * 6)], -60 + c * 14, 2.3 + r * 4.65, 34 + (i % 3) * 5.4)); if (r) for (let q = 0; q < r; q++) g.add(mesh(new THREE.BoxGeometry(12, 4.6, 4.8), RM[(i + q) % 6], -60 + c * 14, 2.3 + q * 4.65, 34 + (i % 3) * 5.4)); }
  [-58, 52].forEach((x) => { const m = mat("#e2562f"), k = new THREE.Group(); k.position.set(x, 0, 16); [[-6, -7], [6, -7], [-6, 7], [6, 7]].forEach(([a, b]) => k.add(box(1.1, 38, 1.1, m, 0, a, 19, b))); k.add(box(3, 2.4, 62, m, 0, 0, 38, -14), box(12, 1.4, 1.4, m, 0, 0, 30, -7), box(12, 1.4, 1.4, m, 0, 0, 30, 7), box(5, 4, 7, mat("#f4f1ea"), 0, 0, 41, 6)); g.add(k); });
});
const plank = group("gangway", (g) => { const pv = new THREE.Group(); g.add(pv); const L = 12; pv.add(box(2.6, 0.24, L, mat("#b98a56"), 0, 0, 0, L / 2)); [-1.25, 1.25].forEach((x) => { pv.add(box(0.1, 0.1, L, mat("#f4f1ea"), 0, x, 1.2, L / 2)); for (let i = 0; i < 6; i++) pv.add(box(0.1, 1.2, 0.1, mat("#f4f1ea"), 0, x, 0.6, 1 + i * 2)); }); g.pv = pv; });
const chain = group("chain", (g) => { g.links = Array.from({ length: 17 }, (_, i) => { const m = mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 14), mat("#3a3d44", { metalness: 0.7, roughness: 0.35 })); m.scale.set(1, 1.6, 1); g.add(m); return m; });
  g.lay = (a, b, sag, t, snap = 0) => { const n = g.links.length; g.links.forEach((m, i) => { const u = i / (n - 1), p = [0, 1, 2].map((q) => mix(a[q], b[q], u)); p[1] -= Math.sin(u * PI) * sag; if (snap > 0) { const s = u < 0.5 ? -1 : 1; p[0] += s * snap * 5 * rnd(i); p[1] += snap * (7 - 16 * snap) * (0.4 + rnd(i + 7)); p[2] += snap * 4 * (rnd(i + 3) - 0.5); } m.position.set(...p); const D = new THREE.Vector3(b[0] - a[0], b[1] - a[1] - Math.cos(u * PI) * sag * PI, b[2] - a[2]).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); m.rotateY((i % 2) * PI / 2 + snap * 9 * rnd(i)); if (snap) m.rotateX(snap * 8 * rnd(i + 2)); }); }; });

/* ---------- courtroom ---------- */
group("court", (g) => {
  const wd = mat("#6b3f22", { roughness: 0.45 }), wd2 = mat("#4c2a16", { roughness: 0.45 }), fl = tex(256, 256, (x) => { x.fillStyle = "#7a2b28"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#8f3a34"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); }, [6, 6]);
  g.add(mesh(new THREE.BoxGeometry(44, 1, 60), new THREE.MeshStandardMaterial({ map: fl }), 0, -0.5, 8, false), box(44, 30, 1, mat("#c9ad84"), 0, 0, 15, -13));
  g.add(box(17, 5.4, 4, wd, 0.1, 0, 2.7, -7), box(18, 0.5, 5, wd2, 0.1, 0, 5.5, -7), box(16, 14, 0.6, wd2, 0, 0, 9, -12.2)); for (let i = -3; i <= 3; i++) g.add(box(1.8, 3.8, 0.2, wd2, 0, i * 2.4, 2.7, -4.95));
  [-19, -11, 11, 19].forEach((x) => g.add(cyl(1.1, 1.2, 26, mat("#efe4cd"), x, 13, -10.6, 18), box(3.2, 1, 3.2, mat("#efe4cd"), 0, x, 0.5, -10.6), box(3.2, 1, 3.2, mat("#efe4cd"), 0, x, 25.5, -10.6)));
  [-7, 7].forEach((x) => g.add(box(8, 0.35, 3, wd2, 0.05, x, 3, 5), box(7.4, 2.8, 0.3, wd, 0, x, 1.5, 6.2))); [16, 20, 24].forEach((z) => g.add(box(30, 1.2, 1.4, wd, 0.1, 0, 1.2, z), box(30, 2.4, 0.4, wd2, 0.1, 0, 2.4, z + 0.8)));
  g.crest = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshStandardMaterial({ map: tex(256, 256, (x) => { x.fillStyle = "#e2b53c"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#4c2a16"; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill(); x.strokeStyle = "#e2b53c"; x.lineWidth = 9; x.beginPath(); x.moveTo(128, 50); x.lineTo(128, 200); x.moveTo(56, 84); x.lineTo(200, 84); x.stroke(); [[56, 84], [200, 84]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a - 26, b + 58); x.lineTo(a + 26, b + 58); x.closePath(); x.stroke(); }); }), metalness: 0.4, roughness: 0.4 })); g.crest.position.set(0, 13.2, -11.8); g.add(g.crest);
});
const gavel = group("gavel", (g) => { const w = mat("#7a3f1c", { roughness: 0.3 }), b = mat("#e2b53c", { metalness: 0.6, roughness: 0.3 }); g.pv = new THREE.Group(); g.add(g.pv); const h = cyl(0.55, 0.55, 1.9, w, 0, 0, 3.4, 20); g.pv.add(h, cyl(0.6, 0.6, 0.24, b, 0, 0.6, 3.4, 20), cyl(0.6, 0.6, 0.24, b, 0, -0.6, 3.4, 20)); const s = cyl(0.17, 0.2, 3.6, w, 0, 0, 1.5, 12); s.rotation.x = PI / 2; g.pv.add(s); g.add(cyl(1.3, 1.45, 0.45, w, 0, -1.2, 3.4, 28)); });

/* ---------- the plaza: a palace, fires, a helicopter ---------- */
function palace(name, c, trim, roof) { group(name, (g) => {
  const st = mat(c), tr = mat(trim), pv = tex(256, 256, (x) => { x.fillStyle = "#6d6a70"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#5b585f"; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) x.fillRect(i * 32 + (j % 2) * 16, j * 32, 30, 2), x.fillRect(i * 32 + (j % 2) * 16, j * 32, 2, 32); }, [18, 18]);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ map: pv, roughness: 0.9 })); f.rotation.x = -PI / 2; f.position.z = 40; f.receiveShadow = true; g.add(f);
  g.add(box(74, 20, 14, st, 0, 0, 10, -32), box(78, 1.6, 17, tr, 0, 0, 20.6, -32), box(24, 28, 16, st, 0, 0, 14, -31), box(27, 1.6, 19, tr, 0, 0, 28.6, -31));
  if (roof) { const pd = mesh(new THREE.CylinderGeometry(0.1, 15, 6, 3), tr, 0, 32, -31); pd.rotation.y = PI; pd.scale.z = 0.5; g.add(pd); }
  const lit = glow("#ffcf7a"), dk = mat("#241a22"); for (let i = -8; i <= 8; i++) for (let r = 0; r < 2; r++) { if (Math.abs(i) < 3) continue; g.add(box(2, 4.4, 0.3, rnd(i * 5 + r) > 0.5 ? lit : dk, 0, i * 4.2, 6 + r * 7.6, -24.9), box(2.8, 0.4, 0.8, tr, 0, i * 4.2, 8.6 + r * 7.6, -24.7)); }
  for (let i = -2; i <= 2; i++) { g.add(cyl(0.75, 0.85, 14, tr, i * 4.4, 8.5, -21.5, 14)); if (i < 2) g.add(box(2.6, 7, 0.3, i ? lit : dk, 0, i * 4.4 + 2.2, 5.4, -22.8)); } g.add(box(24, 1.6, 6, tr, 0, 0, 16.2, -21.5)); for (let s = 0; s < 4; s++) g.add(box(26 - s * 1.2, 0.5, 9 - s * 1.8, tr, 0, 0, 0.25 + s * 0.5, -18.5 - s * 0.9));
  const fl = flag(ARG, 6, 3.8); fl.position.set(0, 40, -31); g.add(fl, cyl(0.14, 0.14, 14, mat("#ddd"), 0, 35.5, -31)); g.flag = fl; }); }
palace("rosada", "#d98a86", "#f3d9cf", 0);
const FL = []; group("fires", (g) => { [[-9, -9], [8, -6], [-15, 2], [15, 3]].forEach(([x, z], i) => { for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.4, 5), glow(["#ff5a1f", "#ff9a2e", "#ffd35c"][k % 3])); g.add(m); FL.push([m, x, z, k, i]); } g.add(box(4, 1.2, 2.4, mat("#201b1b"), 0, x, 0.6, z)); }); });
const heli = group("heli", (g) => { const b = mat("#eef1f4", { roughness: 0.35 }), bl = mat("#3f7fb8"); g.add(box(3.4, 3.2, 7, b, 0.9, 0, 0, 0), box(2.9, 1.5, 1.4, glow("#2a3a4c"), 0.4, 0, 0.35, 3.2), box(3.5, 0.5, 7.02, bl, 0.1, 0, -0.5, 0), box(0.9, 1, 8, b, 0.2, 0, 0.5, -6.8), box(0.3, 2.8, 1.6, bl, 0.05, 0, 1.7, -10.4)); [-1.3, 1.3].forEach((x) => g.add(box(0.2, 0.2, 6, mat("#333"), 0, x, -2.4, 0), box(0.16, 1, 0.16, mat("#333"), 0, x, -1.9, 1.5), box(0.16, 1, 0.16, mat("#333"), 0, x, -1.9, -1.5))); g.rot = new THREE.Group(); g.rot.position.y = 2.2; [0, 1].forEach((k) => { const r = box(20, 0.1, 0.7, mat("#22242a")); r.rotation.y = k * PI / 2; g.rot.add(r); }); g.add(g.rot); const cone = new THREE.Mesh(new THREE.ConeGeometry(9, 34, 24, 1, true), glow("#cfe0ff", { transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); cone.position.y = -18.5; g.add(cone); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), glow("#ff3b30")).translateY(-1.7)); });

/* ---------- the fund's office ---------- */
const skyT = tex(1024, 1024, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0a1230"); gr.addColorStop(1, "#33518c"); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let b = 0; b < 26; b++) { const bw = 36 + rnd(b) * 60, bh = 260 + rnd(b + 40) * 560, bx = b * 40 - 10; x.fillStyle = ["#0d1630", "#121e40", "#0a1228"][b % 3]; x.fillRect(bx, h - bh, bw, bh); for (let r = 0; r < bh / 20; r++) for (let c = 0; c < bw / 12 - 1; c++) if (rnd(b * 99 + r * 7 + c) > 0.5) { x.fillStyle = rnd(r * 3 + c + b) > 0.4 ? "#ffdc96" : "#9fc4ff"; x.fillRect(bx + 5 + c * 12, h - bh + 8 + r * 20, 6, 10); } } });
group("office", (g) => { const fl = mat("#1c2030", { roughness: 0.25, metalness: 0.3 }); g.add(box(60, 1, 50, fl, 0, 0, -0.5, 4)); const w = new THREE.Mesh(new THREE.PlaneGeometry(56, 34), new THREE.MeshBasicMaterial({ map: skyT, color: "#7c86a6" })); w.position.set(0, 15, -17); g.add(w); for (let i = -3; i <= 3; i++) g.add(box(0.5, 34, 0.5, mat("#0d101a"), 0, i * 9, 16, -16)); g.add(box(60, 0.6, 0.6, mat("#0d101a"), 0, 0, 13, -16)); g.add(box(18, 0.4, 4.4, mat("#8a5530", { roughness: 0.3 }), 0.1, 0, 1.9, 0), box(16, 1.7, 0.5, mat("#5e3820"), 0, 0, 0.9, 1.4)); [-6.5, 6.5].forEach((x) => g.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), glow("#ffe0a0")).translateX(x).translateY(3.7).translateZ(-1.2), cyl(0.12, 0.5, 1.2, mat("#c99a3a", { metalness: 0.7 }), x, 2.7, -1.2))); });
const paper = (paint) => new THREE.MeshStandardMaterial({ map: tex(512, 680, paint), side: THREE.DoubleSide, roughness: 0.9 });
const bondM = paper((x, w, h) => { x.fillStyle = "#fbf5e4"; x.fillRect(0, 0, w, h); x.strokeStyle = "#c99a3a"; x.lineWidth = 12; x.strokeRect(24, 24, w - 48, h - 48); x.fillStyle = "#1d2a33"; x.textAlign = "center"; x.font = "800 100px Poppins"; x.fillText("BOND", w / 2, 160); x.font = "800 38px Poppins"; x.fillText("ARGENTINA", w / 2, 220); x.fillStyle = "#b9b3a2"; for (let i = 0; i < 6; i++) x.fillRect(80, 280 + i * 38, 352 - (i % 3) * 50, 12); x.fillStyle = "#c8202f"; x.beginPath(); x.arc(380, 565, 48, 0, 7); x.fill(); });
group("bonds", (g) => { g.p = Array.from({ length: 60 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.5), bondM); m.castShadow = true; g.add(m); return m; }); g.rain = (t, x0 = 0, z0 = 0, spread = 18, sp = 7) => g.p.forEach((m, i) => { const y = 34 - ((t * sp * (0.7 + rnd(i) * 0.6) + rnd(i + 9) * 38) % 38); m.position.set(x0 + (rnd(i + 20) - 0.5) * spread * 2 + Math.sin(t * 1.6 + i) * 1.4, y, z0 + (rnd(i + 40) - 0.5) * spread); m.rotation.set(t * 1.7 + i, t * 0.9 + i * 2, i); }); });
// The wanted board: what the fund could reach.
group("board", (g) => { g.add(box(26, 17, 0.6, mat("#a9794a", { roughness: 0.95 }), 0, 0, 10.5, -8), box(27, 0.7, 0.9, mat("#4c2a16"), 0, 0, 19.2, -8), box(27, 0.7, 0.9, mat("#4c2a16"), 0, 0, 1.8, -8)); const card = (x, y, r, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshStandardMaterial({ map: tex(512, 512, (c) => { c.fillStyle = "#f7f3e8"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#bfe0ee"; c.fillRect(28, 28, 456, 380); d(c); }), color: "#8c8c94", roughness: 0.9 })); m.position.set(x, y, -7.6); m.rotation.z = r; g.add(m, new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), glow("#e5342b")).translateX(x).translateY(y + 2.9).translateZ(-7.3)); };
  const cap = (c, s) => { c.fillStyle = "#1d2a33"; c.font = "800 52px Poppins"; c.textAlign = "center"; c.fillText(s, 256, 468); };
  card(-7.6, 14.2, 0.07, (c) => { c.fillStyle = "#fff"; c.fillRect(110, 205, 300, 46); c.beginPath(); c.moveTo(410, 205); c.lineTo(455, 228); c.lineTo(410, 251); c.fill(); c.fillStyle = "#6cb7ea"; c.beginPath(); c.moveTo(220, 228); c.lineTo(300, 228); c.lineTo(200, 350); c.fill(); c.beginPath(); c.moveTo(110, 205); c.lineTo(150, 205); c.lineTo(90, 120); c.fill(); cap(c, "JET"); });
  card(7.4, 14.4, -0.06, (c) => { c.fillStyle = "#e9dcc0"; c.fillRect(130, 210, 256, 190); c.fillStyle = "#d9a93c"; c.beginPath(); c.moveTo(100, 210); c.lineTo(256, 110); c.lineTo(412, 210); c.fill(); c.fillStyle = "#6b5a3a"; for (let i = 0; i < 5; i++) c.fillRect(150 + i * 48, 230, 20, 170); cap(c, "BANK MONEY"); });
  card(0.2, 7.6, 0.03, (c) => { c.fillStyle = "#1487a0"; c.fillRect(28, 330, 456, 78); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(100, 300); c.lineTo(430, 300); c.lineTo(390, 350); c.lineTo(130, 350); c.fill(); for (let m = 0; m < 3; m++) { c.fillStyle = "#6b4a2a"; c.fillRect(165 + m * 90, 80, 7, 220); c.fillStyle = "#fffdf4"; for (let r = 0; r < 3; r++) c.fillRect(135 + m * 90 + r * 5, 100 + r * 64, 66 - r * -2, 54); } cap(c, "NAVY SHIP"); });
  g.ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.24, 8, 48), glow("#ff2a1f")); g.ring.position.set(0.2, 7.6, -7.1); g.add(g.ring); });

/* ---------- a jet ---------- */
const jet = group("jet", (g) => { const wh = mat("#f7f9fb", { roughness: 0.3 }), bl = mat("#5aa9e6"); const f = mesh(new THREE.CapsuleGeometry(2.1, 24, 8, 20), wh); f.rotation.z = PI / 2; g.add(f, box(26, 0.7, 4.24, bl, 0.1, 0, -0.3, 0)); const wing = (x, y, sp, ch, s, sw) => { const sh = new THREE.Shape([[0, 0], [ch, 0], [ch * 0.35 - sw, sp], [-sw - 0.4, sp]].map(([a, b]) => new THREE.Vector2(a, b))); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false }), wh, x, y, 0); m.rotation.x = s > 0 ? PI / 2 : -PI / 2; return m; }; g.add(wing(-1, -0.7, 17, 6, 1, 7), wing(-1, -0.7, 17, 6, -1, 7), wing(-13, 0.8, 6, 3, 1, 2.6), wing(-13, 0.8, 6, 3, -1, 2.6)); const tl = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [5, 0], [0.4, 7], [-2.4, 7]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.4, bevelEnabled: false }), bl); tl.position.set(-14, 1.4, -0.2); g.add(tl); [-7, 7].forEach((z) => { const e = cyl(1.1, 0.9, 4, mat("#c9d2da", { metalness: 0.5 }), -0.5, -2, z); e.rotation.z = -PI / 2; g.add(e); }); for (let i = 0; i < 16; i++) [-1, 1].forEach((s) => g.add(box(0.5, 0.6, 0.1, glow("#22303f"), 0, -9 + i * 1.2, 0.6, s * 2.05))); });

/* ---------- money ---------- */
const coinM = mat("#f0b429", { metalness: 0.75, roughness: 0.28, emissive: "#7a4a00", emissiveIntensity: 0.35 });
group("floor", (g) => { const f = new THREE.Mesh(new THREE.CircleGeometry(140, 48), mat("#3a240c", { roughness: 0.35, metalness: 0.3 })); f.rotation.x = -PI / 2; f.receiveShadow = true; g.add(f); });
const coins = group("coins", (g) => { const n = 1400, m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.25, 1.25, 0.34, 20), coinM, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  /* towers: [{x,z,n}], pour: how many have landed (0 to 1); loose: a rain of coins around */
  g.set = (t, towers, loose = 0, seed = 0) => { let i = 0; towers.forEach(({ x, z, n: c, up = 1, cols = 1 }) => { for (let k = 0; k < c && i < n; k++, i++) { const q = up * c * 1.06 - k, fall = clamp(1 - q / 26, 0, 1), col = k % cols, a = col / cols * PI * 2, r = cols > 1 ? (col ? 2.7 : 0) : 0, a2 = (col - 1) / Math.max(1, cols - 1) * PI * 2; O.position.set(x + (col ? Math.cos(a2) * r : 0) + (rnd(i) - 0.5) * 0.25, Math.floor(k / cols) * 0.35 + 0.17 + (q <= 0 ? 999 : fall * fall * 30), z + (col ? Math.sin(a2) * r : 0) + (rnd(i + 5) - 0.5) * 0.25); O.rotation.set(fall * 6 * rnd(i), rnd(i) * 6, fall * 5); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } });
    for (let k = 0; k < loose && i < n; k++, i++) { const y = 46 - ((t * (16 + rnd(k) * 12) + rnd(k + seed) * 60) % 60); const on = y < 0.3; O.position.set((rnd(k + 11) - 0.5) * 60, Math.max(0.2, y), (rnd(k + 23) - 0.5) * 44); O.rotation.set(on ? 0 : t * 7 + k, k, on ? 0 : t * 5); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
    O.scale.setScalar(0); O.updateMatrix(); for (; i < n; i++) m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; }; });
/* A big word standing in the world. */
export function word(name, text, color, h = 5) { return group(name, (g) => { const w = h * 6; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: label(text, null, color, 1024, 256, 0.8), transparent: true, depthWrite: false, fog: false })); g.add(m); }); }
/* Vultures: slow black birds, for what Argentina called the funds. */
group("birds", (g) => { g.b = Array.from({ length: 9 }, (_, i) => { const b = new THREE.Group(), m = mat("#0d0d12"); b.add(box(0.8, 0.7, 2.6, m, 0.2), box(0.5, 0.5, 0.6, mat("#b0483a"), 0.1, 0, 0.1, 1.5)); b.w = [-1, 1].map((s) => { const p = new THREE.Group(); p.add(box(4.2, 0.14, 1.7, m, 0, s * 2.2, 0, 0), box(1.6, 0.12, 0.35, m, 0, s * 4.8, 0, 0.5), box(1.6, 0.12, 0.35, m, 0, s * 4.8, 0, 0), box(1.6, 0.12, 0.35, m, 0, s * 4.7, 0, -0.5)); b.add(p); return p; }); g.add(b); return b; });
  g.fly = (t, cx, cy, cz, r = 14, s = 1) => g.b.forEach((b, i) => { const a = t * 0.8 + i * 0.7, rr = r * (0.7 + rnd(i) * 0.6); b.position.set(cx + Math.cos(a) * rr, cy + Math.sin(i * 2 + t) * 2 + i * 0.9, cz + Math.sin(a) * rr * 0.7); b.rotation.set(0, -a, 0.35, "YXZ"); b.scale.setScalar(s); const f = Math.sin(t * 4 + i) * 0.35; b.w[0].rotation.z = -f - 0.1; b.w[1].rotation.z = f + 0.1; }); });

/* ---------- particles: one point cloud, many jobs ---------- */
const PN = 1500, pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PN * 3), 3)); pg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(PN * 3), 3));
const dotT = tex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(0.35, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.5, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pts.frustumCulled = false; scene.add(pts);
const rainG = new THREE.BufferGeometry(); rainG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(900 * 6), 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: "#a9c4d8", transparent: true, opacity: 0.4 })); rain.frustumCulled = false; scene.add(rain);
const smokeM = new THREE.SpriteMaterial({ map: dotT, transparent: true, depthWrite: false, opacity: 0.5, color: "#555" }); const smoke = Array.from({ length: 60 }, () => { const s = new THREE.Sprite(smokeM.clone()); scene.add(s); return s; });

/* ---------- what a shot can call ---------- */
const V = new THREE.Vector3(), tmpC = new THREE.Color(); let partN = 0, shake = 0, smokeN = 0;
export const w = {
  G, THREE, flags,
  show(mood, ...names) {
    const M = MOOD[mood]; names.forEach((n) => { if (!G[n]) throw new Error("no set " + n); G[n].visible = true; });
    skyU.top.value.set(M.top); skyU.bot.value.set(M.bot); scene.fog.color.set(M.bot); [scene.fog.near, scene.fog.far] = M.fog; sun.color.set(M.sun); sun.intensity = M.i; w.dir = M.dir; fill.intensity = M.fill ?? 0.9; hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]); hemi.intensity = M.hemi[2]; waterM.color.set(M.water);
    clouds.visible = !!M.cloud; if (M.cloud) puffM.color.set(M.cloud); disc.visible = !!M.disc; if (M.disc) { disc.material.color.set(M.disc[0]); disc.position.set(M.disc[1], M.disc[2], M.disc[3]); }
    grade.uniforms.gain.value.set(...M.gain); grade.uniforms.sat.value = M.sat; },
  sea(t, a = 1, y = -4) { const p = waterG.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = y + swell(wBase[i], wBase[i + 2], t, a); waterG.attributes.position.needsUpdate = true; },
  /* cam(k, from, to, lookFrom, lookTo, fov) */
  cam(k, a, b, la, lb = la, fov = 45, roll = 0) { camera.position.set(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)); camera.up.set(Math.sin(roll), Math.cos(roll), 0); V.set(mix(la[0], lb[0], k), mix(la[1], lb[1], k), mix(la[2], lb[2], k)); camera.lookAt(V); camera.fov = Array.isArray(fov) ? mix(fov[0], fov[1], k) : fov; sun.target.position.copy(V); w.focus = V.clone(); },
  shadow(size) { w.sh = size; }, shake(a) { shake = Math.max(shake, a); },
  fx: grade.uniforms,
  part(kind, t, o = [0, 0, 0], n = 300, size = 0.5) {
    const p = pg.attributes.position.array, c = pg.attributes.color.array; pts.material.size = Math.max(size, 0.05);
    for (let i = 0; i < n && partN < PN; i++, partN++) { const j = partN * 3, a = rnd(i), b = rnd(i + 111), d = rnd(i + 222), e = rnd(i + 333); let x, y, z, col = "#fff", v = 1;
      if (kind === "ember") { const q = (t * (0.25 + a * 0.3) + b) % 1; x = (d - 0.5) * 50 + Math.sin(t * 2 + i) * 1.5; y = q * 26; z = (e - 0.5) * 40; col = i % 3 ? "#ff8a2e" : "#ffd35c"; v = 1 - q; }
      else if (kind === "dust") { x = (a - 0.5) * 36 + Math.sin(t * 0.4 + i) * 1.2; y = b * 16 + Math.sin(t * 0.5 + i * 2) * 0.6; z = (d - 0.5) * 30; col = "#ffe6b0"; v = 0.35; }
      else if (kind === "burst") { const u = a * PI * 2, s = Math.acos(2 * b - 1), r = out(t / 0.9) * 13 * (0.75 + d * 0.3); x = Math.sin(s) * Math.cos(u) * r; y = Math.cos(s) * r - t * t * 3; z = Math.sin(s) * Math.sin(u) * r; col = o[3] || "#ffd35c"; v = t < 0 ? 0 : clamp(1.7 - t); }
      else if (kind === "spark") { const u = a * PI * 2, r = t * (6 + b * 16); x = Math.cos(u) * r; y = (3 + d * 12) * t - 14 * t * t; z = Math.sin(u) * r; col = i % 2 ? "#ffd35c" : "#fff"; v = t < 0 ? 0 : clamp(1 - t * 1.4); }
      else if (kind === "splash") { const q = (t * 1.1 + a) % 1; x = (b - 0.2) * 6 - q * 10; y = (2 + d * 7) * q * 2 - 11 * q * q; z = (i % 2 ? 1 : -1) * (1 + q * 8 * e); col = "#dff6ff"; v = (1 - q) * 0.5; }
      else { x = y = z = 0; }
      p[j] = o[0] + x; p[j + 1] = o[1] + y; p[j + 2] = o[2] + z; tmpC.set(col); c[j] = tmpC.r * v; c[j + 1] = tmpC.g * v; c[j + 2] = tmpC.b * v; } },
  rain(t, a = 0.4) { rain.visible = true; rain.material.opacity = a; const p = rainG.attributes.position.array, f = w.focus || V; for (let i = 0; i < 900; i++) { const x = f.x + (rnd(i) - 0.5) * 70, z = f.z + (rnd(i + 50) - 0.5) * 70, y = f.y + 26 - ((t * 48 + rnd(i + 99) * 50) % 50); p.set([x, y, z, x + 0.35, y + 2.2, z], i * 6); } rainG.attributes.position.needsUpdate = true; },
  smoke(t, o, n = 12, color = "#4a4a50", size = 6, rise = 9, op = 0.5) { for (let i = 0; i < n && smokeN < smoke.length; i++, smokeN++) { const s = smoke[smokeN], q = (t * 0.28 + rnd(i + o[0])) % 1; s.visible = true; s.position.set(o[0] + (rnd(i) - 0.5) * 4 + q * 3, o[1] + q * rise, o[2] + (rnd(i + 9) - 0.5) * 4); s.scale.setScalar(size * (0.5 + q)); s.material.color.set(color); s.material.opacity = op * Math.sin(q * PI); } },
  fires(t, on = 1) { FL.forEach(([m, x, z, k, i]) => { const q = (t * (1.3 + rnd(k) * 0.8) + rnd(k * 7 + i)) % 1; m.position.set(x + (rnd(k + i * 3) - 0.5) * 3, 1.2 + q * 3.6, z + (rnd(k + 60) - 0.5) * 1.8); m.scale.setScalar(on * (1.35 - q) * (0.8 + 0.3 * Math.sin(t * 19 + k))); m.rotation.y = t * 3 + k; }); fire[0].position.set(-9, 5, -6); fire[1].position.set(9, 5, -3); fire.forEach((l, i) => (l.intensity = on * (120 + Math.sin(t * 17 + i * 2) * 34 + Math.sin(t * 29) * 20))); },
  light(i, x, y, z, color, power) { fire[i].position.set(x, y, z); fire[i].color.set(color); fire[i].intensity = power; },
  clamp, ease, out, mix, rnd, swell, PI,
};

/* ---------- the clock ---------- */
let SHOTS = [];
window.setup = (shots, extra) => { SHOTS = shots; if (extra) extra(w, { word, hero, crowd, ship, group, box, cyl, mat, glow, tex, label, flag, flagT, palace, mesh, THREE }); };
window.frame = (T) => {
  let s = SHOTS[0]; for (const x of SHOTS) if (T >= x.t0 - 1e-6) s = x;
  Object.values(G).forEach((g) => { g.visible = false; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); }); partN = 0; smokeN = 0; shake = 0; rain.visible = false; smoke.forEach((x) => (x.visible = false)); fire.forEach((l) => { l.intensity = 0; l.color.set("#ff8a3a"); }); w.sh = 34;
  Object.assign(grade.uniforms.flash, { value: 0 }); grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;
  const t = T - s.t0, D = s.t1 - s.t0; s.fn(w, t, clamp(t / D), D, T);
  // Handheld: a little always, more on hits.
  const a = 0.05 + shake; camera.position.x += Math.sin(T * 1.7) * a * 0.6 + Math.sin(T * 41) * shake * 0.5; camera.position.y += Math.cos(T * 1.3) * a * 0.5 + Math.cos(T * 47) * shake * 0.5; camera.rotation.z += Math.sin(T * 37) * shake * 0.012;
  sun.position.copy(sun.target.position).add(V.set(...w.dir).normalize().multiplyScalar(90)); const sc = sun.shadow.camera; sc.left = sc.bottom = -w.sh; sc.right = sc.top = w.sh; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix(); sun.target.updateMatrixWorld();
  fill.position.copy(camera.position); fill.position.y += 3; fill.target.position.copy(w.focus || V); fill.target.updateMatrixWorld(); sky.position.copy(camera.position); disc.lookAt(camera.position); camera.updateProjectionMatrix(); FLAGS.forEach((f) => f.wave(T));
  const p = pg.attributes.position.array; pg.setDrawRange(0, partN); pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
  composer.render();
};
window.ready = true;
