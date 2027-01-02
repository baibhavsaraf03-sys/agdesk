/*
 * The 3D world for Fix Theo (25 Nov, owner: "use 3D or Roblox style rendering to make them less
 * 2D looking and not like cartoons"). Blocky plastic figures in the style of an online block
 * game (original characters, no game's assets), a lit bedroom with real shadows, and a camera
 * that cuts to whoever is talking. kit.js still draws the cards, captions and HUD on top; this
 * module only draws the people and the room. Exposes window.World once ready.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
// Film style (29 Dec): set by kit.js before this module runs.
const FILM = window.EPISODE?.style === "film";
// Oil look (2 Jan 2027, owner: "have the Instagram videos reflect this type of vibe", meaning the site's Rembrandt
// front page): one warm light from the side, near-black brown shadow, brush strokes and canvas. CARTOON_LOOK=film turns it off.
const OIL = FILM && window.LOOK_OIL === true;

// Oil is drawn at 720x1280 and enlarged behind full-size lettering: GitHub's machine has no graphics card, and the brush
// strokes hide the difference (2 Jan 2027: a 76 s episode at full size took over 90 minutes).
const S3 = OIL ? 2 / 3 : 1, W = 1080 * S3, H = 1920 * S3;
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#1d2140");
scene.fog = new THREE.Fog("#1d2140", 18, 34);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);

/* ---------- materials and helpers ---------- */
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.02, ...o });
const box = (w, h, d, m, r = 0.06) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
};
function tex(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- the room ---------- */
function room() {
  const g = new THREE.Group();
  const planks = tex(512, 512, (x, w, h) => {
    x.fillStyle = "#7a5638"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#70502f" : "#80593a"; x.fillRect(0, i * 64, w, 60); x.fillStyle = "#4e351f"; x.fillRect(0, i * 64 + 60, w, 4); x.fillRect((i * 173) % w, i * 64, 4, 60); }
  });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), mat("#fff", { map: planks, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallTex = tex(512, 512, (x, w, h) => { x.fillStyle = "#3d4384"; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 64) { x.fillStyle = "#383d7a"; x.fillRect(i, 0, 30, h); } });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(4, 2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), mat("#fff", { map: wallTex, roughness: 0.9 }));
  back.position.set(0, 5, -4); back.receiveShadow = true; g.add(back);
  const side = back.clone(); side.rotation.y = Math.PI / 2; side.position.set(-6.5, 5, 2); g.add(side);
  const side2 = back.clone(); side2.rotation.y = -Math.PI / 2; side2.position.set(6.5, 5, 2); g.add(side2);
  const skirting = box(20, 0.3, 0.12, mat("#2c3068"), 0); skirting.position.set(0, 0.15, -3.94); g.add(skirting);

  // Window with the city at night (glowing).
  const city = tex(512, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0b1030"); gr.addColorStop(1, "#28245a"); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = "#f6efc9"; x.beginPath(); x.arc(400, 90, 40, 0, 7); x.fill();
    const bl = [[0, 300, 70], [70, 250, 60], [130, 330, 80], [210, 200, 70], [280, 280, 90], [370, 230, 60], [430, 310, 82]];
    bl.forEach(([bx, by, bw]) => { x.fillStyle = "#0a0e26"; x.fillRect(bx, by, bw, h); x.fillStyle = "#ffd96b"; for (let yy = by + 16; yy < h; yy += 34) for (let xx = bx + 10; xx < bx + bw - 10; xx += 22) if ((xx * 7 + yy * 3) % 5 < 2) x.fillRect(xx, yy, 10, 14); });
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.8), new THREE.MeshBasicMaterial({ map: city }));
  win.position.set(3.2, 4.4, -3.95); g.add(win);
  const frameM = mat("#e9e4da");
  [[3.2, 5.85, 2.9, 0.16], [3.2, 2.95, 2.9, 0.16], [3.2, 4.4, 0.12, 2.9], [1.85, 4.4, 0.16, 3.0], [4.55, 4.4, 0.16, 3.0]].forEach(([x, y, w, h]) => { const f = box(w, h, 0.18, frameM, 0.03); f.position.set(x, y, -3.9); g.add(f); });

  // Poster: the crypto dream.
  const poster = tex(256, 360, (x, w, h) => {
    x.fillStyle = "#ffd23f"; x.fillRect(0, 0, w, h); x.fillStyle = "#ff4d5e"; x.beginPath(); x.moveTo(128, 60); x.lineTo(170, 190); x.lineTo(86, 190); x.closePath(); x.fill();
    x.fillStyle = "#fff"; x.fillRect(108, 190, 40, 36); x.fillStyle = "#1c1b25"; x.font = "bold 44px Luckiest Guy, Impact, sans-serif"; x.textAlign = "center"; x.fillText("TO THE", 128, 280); x.fillText("MOON", 128, 330);
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), mat("#fff", { map: poster }));
  p.position.set(-3.1, 4.6, -3.93); p.rotation.z = 0.06; g.add(p);

  // Bed, desk with a laptop and a tower of ramen cups (Theo believes he is broke).
  const bed = new THREE.Group();
  const frame = box(3.2, 0.6, 2.2, mat("#5b3a2a")); frame.position.y = 0.45; bed.add(frame);
  const mattress = box(3.1, 0.45, 2.1, mat("#7a86c9"), 0.15); mattress.position.y = 0.95; bed.add(mattress);
  const pillow = box(1.1, 0.35, 0.7, mat("#eceaf5"), 0.15); pillow.position.set(-0.9, 1.3, -0.6); bed.add(pillow);
  const head = box(0.25, 1.6, 2.2, mat("#5b3a2a")); head.position.set(-1.6, 0.9, 0); bed.add(head);
  bed.position.set(-4.4, 0, -2.4); bed.rotation.y = Math.PI / 2; g.add(bed);
  const desk = new THREE.Group();
  const top = box(2.4, 0.14, 1.1, mat("#c79a6a")); top.position.y = 1.55; desk.add(top);
  [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(([x, z]) => { const l = box(0.12, 1.5, 0.12, mat("#3a3a44"), 0.02); l.position.set(x, 0.77, z); desk.add(l); });
  const lap = box(0.9, 0.06, 0.6, mat("#b9bcc8"), 0.02); lap.position.set(-0.4, 1.66, 0.05); desk.add(lap);
  const scr = box(0.9, 0.6, 0.04, mat("#b9bcc8"), 0.02); scr.position.set(-0.4, 1.98, -0.25); scr.rotation.x = -0.25; desk.add(scr);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: "#7fd3ff" })); glow.position.set(-0.4, 1.98, -0.225); glow.rotation.x = -0.25; desk.add(glow);
  const cupTex = tex(128, 64, (x, w, h) => { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.fillStyle = "#e3342f"; x.fillRect(0, 18, w, 26); x.fillStyle = "#fff"; x.font = "bold 18px sans-serif"; x.fillText("NOODLE", 30, 37); });
  for (let i = 0; i < 5; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 20), mat("#fff", { map: cupTex }));
    cup.castShadow = true; cup.position.set(0.5 + (i % 3) * 0.36, 1.78 + Math.floor(i / 3) * 0.33, 0.1 - (i % 2) * 0.08); cup.rotation.y = i; desk.add(cup);
  }
  desk.position.set(3.8, 0, -3.1); g.add(desk);
  const box1 = box(0.9, 0.6, 0.9, mat("#e8783c"), 0.04); box1.position.set(4.6, 0.3, 0.6); box1.rotation.y = 0.4; g.add(box1);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), mat("#a34d5e", { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 0.8); rug.receiveShadow = true; g.add(rug);
  return g;
}
const ROOM = room(); scene.add(ROOM);

/* ---------- the wedding courtyard (19 Dec, Season 3 wedding week in Jaipur) ---------- */
// Pink sandstone walls with arched windows, a canopy on gold pillars draped in red and gold,
// curtains and swags of marigold garlands, strings of warm fairy lights and a painted floor
// pattern. Instanced meshes keep the thousands of flowers and bulbs cheap to draw.
function wedding() {
  const g = new THREE.Group();
  const stone = tex(512, 512, (x, w, h) => {
    x.fillStyle = "#c98a72"; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? "#c48369" : "#cf927a"; x.fillRect(c * 128 + (r % 2) * 64, r * 64, 126, 62); }
    x.fillStyle = "#a96a54"; for (let r = 1; r < 8; r++) x.fillRect(0, r * 64 - 2, w, 3);
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(4, 2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), mat("#fff", { map: stone, roughness: 0.95 }));
  back.position.set(0, 5, -4); back.receiveShadow = true; g.add(back);
  [[-6.5, Math.PI / 2], [6.5, -Math.PI / 2]].forEach(([x, ry]) => { const sd = back.clone(); sd.rotation.y = ry; sd.position.set(x, 5, 2); g.add(sd); });
  // Arched windows (jharokhas) glowing from inside.
  const arch = tex(256, 384, (x, w, h) => {
    x.fillStyle = "#e9b98f"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffcf7a"; x.beginPath(); x.moveTo(40, h - 20); x.lineTo(40, 150); x.quadraticCurveTo(40, 40, 128, 24); x.quadraticCurveTo(216, 40, 216, 150); x.lineTo(216, h - 20); x.closePath(); x.fill();
    x.strokeStyle = "#8a4a36"; x.lineWidth = 10; x.stroke();
    x.strokeStyle = "rgba(138,74,54,0.55)"; x.lineWidth = 5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(40 + i * 44, 120); x.lineTo(40 + i * 44, h - 20); x.stroke(); }
  });
  [-4.6, -2.3, 2.3, 4.6].forEach((x) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.95), new THREE.MeshBasicMaterial({ map: arch })); a.position.set(x, 5.3, -3.96); g.add(a); });
  // Floor: sandstone tiles with a big painted flower pattern in the middle.
  const floorT = tex(1024, 1024, (x, w, h) => {
    x.fillStyle = "#d9b48f"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#b8916c"; x.lineWidth = 4; for (let i = 0; i <= w; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
    const cx = w / 2, cy = h / 2, cols = ["#e8452c", "#f6a01a", "#f7d046", "#2e9e6a", "#d6336c", "#ffffff"];
    for (let ring = 6; ring >= 1; ring--) { x.fillStyle = cols[ring % cols.length]; const n = 8 + ring * 4, R = ring * 62;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * R * 0.75, cy + Math.sin(a) * R * 0.75, 34, 14, a, 0, 7); x.fill(); }
      x.beginPath(); x.arc(cx, cy, R * 0.55, 0, 7); x.fill(); }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), mat("#fff", { map: floorT, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 0.8; floor.receiveShadow = true; g.add(floor);
  // The canopy: four gold pillars, a red and gold roof cloth, drapes tied back.
  const gold = mat("#d4a13c", { metalness: 0.6, roughness: 0.35 }), red = mat("#b3122e", { roughness: 0.7 }), cream = mat("#f3e3c0", { roughness: 0.8 });
  [[-3.2, -3.1], [3.2, -3.1], [-3.4, -1.2], [3.4, -1.2]].forEach(([x, z]) => { const p = box(0.32, 5.6, 0.32, gold, 0.05); p.position.set(x, 2.8, z); g.add(p);
    const cap = box(0.55, 0.25, 0.55, gold, 0.06); cap.position.set(x, 5.65, z); g.add(cap); });
  const roof = box(7.4, 0.22, 2.6, red, 0.05); roof.position.set(0, 5.85, -2.15); g.add(roof);
  const trim = box(7.5, 0.1, 2.7, gold, 0.02); trim.position.set(0, 5.72, -2.15); g.add(trim);
  [-1, 1].forEach((sd) => { const d = box(1.1, 5.2, 0.08, sd < 0 ? red : cream, 0.04); d.position.set(sd * 2.7, 3.1, -3.0); d.rotation.z = sd * 0.06; g.add(d); });
  const backdrop = box(5.0, 4.6, 0.06, mat("#7a0f24", { roughness: 0.85 }), 0); backdrop.position.set(0, 3.3, -3.25); g.add(backdrop);
  // Marigolds: hanging strings in front of the backdrop, swags along the roof, and two big curtains on the side walls.
  const flower = new THREE.SphereGeometry(0.085, 8, 6);
  const marigold = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const spots = [];
  for (let i = 0; i < 17; i++) { const x = -2.2 + i * 0.275; for (let k = 0; k < 26; k++) spots.push([x, 5.55 - k * 0.165, -3.15, k % 5 === 4 ? "#f7d046" : "#f08c1a"]); }
  for (let sw = 0; sw < 6; sw++) { const x0 = -3.2 + sw * 1.07; for (let k = 0; k <= 24; k++) { const u = k / 24; spots.push([x0 + u * 1.07, 5.55 - Math.sin(u * Math.PI) * 0.55, -0.95, k % 4 === 0 ? "#f7d046" : "#e8721c"]); } }
  [-6.42, 6.42].forEach((wx) => { for (let i = 0; i < 12; i++) { const z = -3.4 + i * 0.5; for (let k = 0; k < 34; k++) spots.push([wx * (1 - 0.001 * k), 6.6 - k * 0.17, z, (i + k) % 6 === 0 ? "#f7d046" : "#f08c1a"]); } });
  const mg = new THREE.InstancedMesh(flower, marigold, spots.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  // Small seeded jitter in place and size, so the strings read as flowers rather than beads.
  const jit = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
  const sc = new THREE.Matrix4();
  spots.forEach(([x, y, z, c], i) => { const f = 0.85 + (jit(i, 3) + 0.5) * 0.35;
    m4.makeTranslation(x + jit(i, 1) * 0.035, y + jit(i, 2) * 0.03, z + jit(i, 4) * 0.04); sc.makeScale(f, f * 0.9, f); m4.multiply(sc);
    mg.setMatrixAt(i, m4); mg.setColorAt(i, col.set(c).offsetHSL(jit(i, 5) * 0.02, 0, jit(i, 6) * 0.08)); });
  mg.castShadow = false; g.add(mg);
  // Fairy lights: catenaries across the courtyard above the camera, bright warm bulbs.
  const bulbs = [];
  for (let line = 0; line < 7; line++) { const z = -3.6 + line * 1.15, sag = 0.7 + (line % 3) * 0.2;
    for (let k = 0; k <= 60; k++) { const u = k / 60; bulbs.push([-6.4 + u * 12.8, 7.6 - Math.sin(u * Math.PI) * sag, z]); } }
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffe3a1" }), bulbs.length);
  bulbs.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); bulb.setMatrixAt(i, m4); });
  g.add(bulb);
  // Brass lamps on low stands either side.
  [-4.4, 4.4].forEach((x) => { const st = box(0.5, 1.2, 0.5, gold, 0.06); st.position.set(x, 0.6, -1.8); g.add(st);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd27a" })); fl.position.set(x, 1.45, -1.8); g.add(fl); });
  g.visible = false;
  return g;
}
const WEDDING = wedding(); scene.add(WEDDING);


/* ---------- more places (26 Dec, owner: "make all the locations completely different, put them in
 * different environments, getting coffee and stuff"). Each is a small stage built the same way as
 * the bedroom: a back wall at z -4, side walls or open sky, a floor, and a few props in front. ---------- */
function shell(g, { wall, wallRep = [4, 2], floor, floorRep = [3, 3], sides = true }) {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.85 }));
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(...floorRep);
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 2); fl.receiveShadow = true; g.add(fl);
  if (wall) {
    wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(...wallRep);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 }));
    back.position.set(0, 5, -4); back.receiveShadow = true; g.add(back);
    if (sides) [[-6.5, Math.PI / 2], [6.5, -Math.PI / 2]].forEach(([x, ry]) => { const sd = back.clone(); sd.rotation.y = ry; sd.position.set(x, 5, 2); g.add(sd); });
  }
  return g;
}
const glowM = (c) => new THREE.MeshBasicMaterial({ color: c });
const tiles = (a, b, n = 8) => tex(512, 512, (x, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * s, j * s, s, s); } });
const plain = (c, lines, lc) => tex(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); if (lines) { x.fillStyle = lc; for (let i = 0; i < 256; i += lines) x.fillRect(0, i, w, 2); } });
function sign(text, bg, fg, w = 1024, h = 256) {
  return tex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `900 ${h * 0.55}px Luckiest Guy, Arial Black, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h * 0.56); });
}
function plane(t, w, h, x, y, z, basic = true) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t })); m.position.set(x, y, z); return m; }

function cafe() {
  const g = shell(new THREE.Group(), { wall: plain("#6b4532", 32, "#5e3b2a"), floor: tiles("#2b2622", "#d8cfc2") });
  g.add(plane(sign("COFFEE", "#22262a", "#f4efe4"), 3.2, 0.8, -2.6, 6.2, -3.95));
  const board = plane(tex(512, 512, (x, w, h) => { x.fillStyle = "#1f2422"; x.fillRect(0, 0, w, h); x.fillStyle = "#e9e4d8"; x.font = "700 44px Arial"; ["LATTE ....... 6.50", "FLAT WHITE .. 5.75", "COLD BREW ... 6.25", "MATCHA ...... 7.00", "MUFFIN ...... 4.50"].forEach((t, i) => x.fillText(t, 40, 90 + i * 85)); }), 2.6, 2.6, 2.8, 5.4, -3.95);
  g.add(board);
  const counter = box(9, 1.9, 1.3, mat("#3b2a20"), 0.05); counter.position.set(0, 0.95, -2.7); g.add(counter);
  const top = box(9.2, 0.15, 1.45, mat("#d9d2c5"), 0.03); top.position.set(0, 1.95, -2.7); g.add(top);
  const mach = box(1.6, 1.1, 0.8, mat("#c9ccd2", { metalness: 0.6, roughness: 0.3 }), 0.06); mach.position.set(-2.4, 2.58, -2.9); g.add(mach);
  [[-2.8], [-2.0]].forEach(([x]) => { const sp = box(0.12, 0.3, 0.12, mat("#2a2a2f"), 0.02); sp.position.set(x, 2.1, -2.45); g.add(sp); });
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.32, 14), mat(i % 2 ? "#f2efe8" : "#c8a27a")); c.position.set(0.6 + i * 0.38, 2.18, -2.5 - (i % 2) * 0.2); c.castShadow = true; g.add(c); }
  [-3.5, 0, 3.5].forEach((x) => { const cord = box(0.03, 1.6, 0.03, mat("#111"), 0); cord.position.set(x, 7.6, -1.6); g.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.45, 18, 1, true), mat("#1d1d22", { side: THREE.DoubleSide })); shade.position.set(x, 6.7, -1.6); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), glowM("#ffd89a")); bulb.position.set(x, 6.5, -1.6); g.add(bulb); });
  const pot = box(0.7, 0.8, 0.7, mat("#c46a43"), 0.08); pot.position.set(-5.2, 0.4, -2.6); g.add(pot);
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.45 + (i % 3) * 0.1, 10, 8), mat("#3f8a4a")); lf.position.set(-5.2 + Math.sin(i * 2) * 0.4, 1.2 + i * 0.22, -2.6 + Math.cos(i * 2) * 0.3); g.add(lf); }
  g.visible = false; return g;
}

function store() {
  const g = shell(new THREE.Group(), { wall: plain("#eef1f5"), floor: tiles("#d9dde3", "#c9ced6", 6) });
  // Cell City closes on Season 3 day 34; after that this set is Theo's own repair counter at Tito's.
  const own = window.EPISODE?.season === 3 && window.EPISODE?.day > 34;
  g.add(plane(own ? sign("PHONE REPAIRS", "#c8202f", "#ffffff") : sign("CELL CITY", "#1f6feb", "#ffffff"), 4.2, 1.0, 0, 6.6, -3.95));
  // A wall of phone cases.
  const cols = ["#ff5a5a", "#ffd23f", "#2a9d68", "#1f6feb", "#b05ad8", "#222", "#ff8a3d", "#5ad8d0"];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const cs = box(0.42, 0.78, 0.06, mat(cols[(r * 3 + c) % cols.length]), 0.04); cs.position.set(-4.6 + c * 0.55, 2.6 + r * 0.95, -3.9); g.add(cs); }
  const scr = box(3.0, 1.8, 0.1, mat("#111"), 0.04); scr.position.set(3.4, 4.4, -3.9); g.add(scr);
  g.add(plane(tex(512, 300, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#ff4fa0"); gr.addColorStop(1, "#4f7bff"); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.font = "900 70px Arial Black, sans-serif"; x.fillText("NEW", 40, 120); x.font = "700 40px Arial"; x.fillText("trade-in deals", 40, 190); }), 2.8, 1.6, 3.4, 4.4, -3.84));
  const table = box(5.4, 1.3, 1.6, mat("#f7f7f9"), 0.08); table.position.set(0, 0.65, -2.4); g.add(table);
  const wood = box(5.6, 0.12, 1.8, mat("#b98a5a"), 0.03); wood.position.set(0, 1.36, -2.4); g.add(wood);
  for (let i = 0; i < 6; i++) { const ph = box(0.34, 0.03, 0.66, mat("#1b1b1f"), 0.03); ph.position.set(-2.2 + i * 0.88, 1.44, -2.4); ph.rotation.x = -0.3; g.add(ph);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.58), glowM(["#7fd3ff", "#ffd27a", "#a6f0b4"][i % 3])); gl.position.set(-2.2 + i * 0.88, 1.47, -2.4); gl.rotation.x = -Math.PI / 2 - 0.3 + Math.PI / 2 - Math.PI / 2; g.add(gl); }
  g.visible = false; return g;
}

function street() {
  const g = shell(new THREE.Group(), { wall: tex(512, 512, (x, w, h) => { x.fillStyle = "#7a3b2e"; x.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 3 ? "#83412f" : "#6e3428"; x.fillRect(c * 64 + (r % 2) * 32, r * 16, 60, 14); } }), wallRep: [5, 3],
    floor: tex(512, 512, (x, w, h) => { x.fillStyle = "#6f7177"; x.fillRect(0, 0, w, h); x.fillStyle = "#5c5e63"; for (let i = 0; i <= 4; i++) { x.fillRect(i * 128, 0, 4, h); x.fillRect(0, i * 128, w, 4); } }), floorRep: [4, 4], sides: false });
  // Lit windows above, a shop front below.
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const lit = (r * 6 + c) % 3 !== 1; const wnd = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), lit ? glowM("#ffd58a") : mat("#20263a")); wnd.position.set(-4.4 + c * 1.75, 5.6 + r * 1.9, -3.95); g.add(wnd); }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), glowM("#ffe7b8")); front.position.set(-1.2, 2.2, -3.94); g.add(front);
  g.add(plane(sign("TITO'S 24H", "#c8202f", "#fff"), 3.0, 0.7, -1.2, 3.75, -3.93));
  const awn = box(5.0, 0.12, 1.0, mat("#2a9d68"), 0.03); awn.position.set(-1.2, 3.35, -3.5); awn.rotation.x = 0.25; g.add(awn);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 10), mat("#2b2d33", { metalness: 0.5 })); pole.position.set(4.3, 3, -2.6); pole.castShadow = true; g.add(pole);
  const head = box(0.9, 0.2, 0.4, mat("#2b2d33"), 0.04); head.position.set(3.95, 6, -2.6); g.add(head);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), glowM("#ffe2a6")); bulb.position.set(3.7, 5.85, -2.6); g.add(bulb);
  const hyd = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.9, 12), mat("#d23b2f")); hyd.position.set(2.6, 0.45, -2.2); hyd.castShadow = true; g.add(hyd);
  const curb = box(20, 0.25, 0.6, mat("#8c8e94"), 0.02); curb.position.set(0, 0.12, 4.6); g.add(curb);
  g.visible = false; return g;
}

function grocery() {
  const g = shell(new THREE.Group(), { wall: plain("#e9efe9"), floor: tiles("#f2f2ee", "#cfe3d4", 6) });
  g.add(plane(sign("FRESH MART", "#2a9d68", "#fff"), 4.0, 0.9, 0, 6.8, -3.95));
  const cols = ["#ff5a5a", "#ffd23f", "#4f7bff", "#ff8a3d", "#2a9d68", "#b05ad8", "#f4efe4", "#c8202f"];
  [-3.6, 3.6].forEach((sx) => { const shelf = box(3.6, 4.8, 1.0, mat("#d6dbe0"), 0.03); shelf.position.set(sx, 2.4, -3.3); g.add(shelf);
    for (let r = 0; r < 4; r++) { const ledge = box(3.6, 0.08, 1.05, mat("#aab2bb"), 0.01); ledge.position.set(sx, 0.9 + r * 1.1, -2.85); g.add(ledge);
      for (let c = 0; c < 7; c++) { const h = 0.5 + ((r * 7 + c) % 3) * 0.12; const pk = box(0.42, h, 0.36, mat(cols[(r * 5 + c * 3 + (sx > 0 ? 1 : 0)) % cols.length]), 0.03); pk.position.set(sx - 1.5 + c * 0.5, 0.94 + r * 1.1 + h / 2, -2.75); g.add(pk); } } });
  for (let i = 0; i < 3; i++) { const lt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.3), glowM("#f6fbff")); lt.position.set(-4 + i * 4, 7.8, -1); g.add(lt); }
  // A shopping cart.
  const cart = new THREE.Group(); const wire = mat("#b9bdc4", { metalness: 0.7, roughness: 0.3 });
  const basket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: "#b9bdc4", metalness: 0.7, roughness: 0.3, wireframe: true })); basket.position.y = 1.3; cart.add(basket);
  [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]].forEach(([x, z]) => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), mat("#222")); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.1, z); cart.add(wh); const leg = box(0.04, 0.8, 0.04, wire, 0); leg.position.set(x, 0.5, z); cart.add(leg); });
  cart.position.set(4.6, 0, 0.2); cart.rotation.y = -0.5; g.add(cart);
  g.visible = false; return g;
}

function gym() {
  const g = shell(new THREE.Group(), { wall: plain("#2b2f38", 64, "#262a32"), floor: plain("#1d1f24", 48, "#25282e") });
  const mirror = box(8, 3.6, 0.06, mat("#b9c4d0", { metalness: 0.9, roughness: 0.08 }), 0.02); mirror.position.set(0, 3.2, -3.92); g.add(mirror);
  g.add(plane(sign("NO EXCUSES", "#ffd23f", "#1d1f24"), 3.6, 0.8, 0, 6.3, -3.9));
  const rack = box(4.2, 0.12, 0.8, mat("#3a3d45"), 0.02); rack.position.set(0, 1.0, -2.9); g.add(rack);
  for (let i = 0; i < 7; i++) { const db = new THREE.Group(); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), mat("#aaa", { metalness: 0.8 })); bar.rotation.z = Math.PI / 2; db.add(bar);
    [-0.3, 0.3].forEach((x) => { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14 + i * 0.012, 0.14 + i * 0.012, 0.14, 12), mat("#18191d")); pl.rotation.z = Math.PI / 2; pl.position.x = x; pl.castShadow = true; db.add(pl); });
    db.position.set(-1.8 + i * 0.6, 1.25, -2.9); g.add(db); }
  const tm = box(1.4, 0.3, 3.0, mat("#2a2c31"), 0.05); tm.position.set(-4.6, 0.15, -1.6); g.add(tm);
  const tmh = box(1.4, 1.6, 0.2, mat("#3a3d45"), 0.05); tmh.position.set(-4.6, 1.2, -3.0); g.add(tmh);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), mat("#c8202f")); ball.position.set(4.5, 0.55, -1.8); ball.castShadow = true; g.add(ball);
  g.visible = false; return g;
}

function park() {
  const g = shell(new THREE.Group(), { floor: tex(512, 512, (x, w, h) => { x.fillStyle = "#5c9e4a"; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? "#549444" : "#67a955"; x.fillRect((i * 97) % w, (i * 57) % h, 6, 10); } }), floorRep: [5, 5], sides: false });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 16), mat("#cdb98f", { roughness: 1 })); path.rotation.x = -Math.PI / 2; path.rotation.z = 0.35; path.position.set(1.5, 0.01, 0); path.receiveShadow = true; g.add(path);
  [[-5, -3.5, 1.2], [-2.6, -6, 1.5], [3.8, -4.6, 1.3], [6, -2.4, 1.0], [0.6, -8, 1.8]].forEach(([x, z, s]) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2.6 * s, 10), mat("#6b4a32")); tr.position.set(x, 1.3 * s, z); tr.castShadow = true; g.add(tr);
    [[0, 3.1, 0, 1.3], [-0.6, 2.7, 0.2, 0.9], [0.6, 2.8, -0.1, 1.0]].forEach(([dx, dy, dz, r]) => { const lf = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), mat("#3f8a4a")); lf.position.set(x + dx * s, dy * s, z + dz * s); lf.castShadow = true; g.add(lf); }); });
  const bench = new THREE.Group(); const bw = mat("#8a5a3a");
  const seat = box(2.4, 0.12, 0.6, bw, 0.03); seat.position.y = 0.9; bench.add(seat);
  const backr = box(2.4, 0.5, 0.1, bw, 0.03); backr.position.set(0, 1.4, -0.28); bench.add(backr);
  [-1, 1].forEach((sd) => { const lg = box(0.1, 0.9, 0.6, mat("#2b2d33"), 0.02); lg.position.set(sd * 1.05, 0.45, 0); bench.add(lg); });
  bench.position.set(-3.6, 0, -1.6); bench.rotation.y = 0.3; g.add(bench);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 12), mat("#4f8c40")); hill.position.set(0, -6, -16); g.add(hill);
  g.visible = false; return g;
}
const PLACES = { cafe: cafe(), store: store(), night: street(), grocery: grocery(), gym: gym(), park: park() };
Object.values(PLACES).forEach((p) => scene.add(p));


/* ---------- the Chandni Lake Palace (26 Dec, owner: "a massive massive multi million dollar wedding") ----------
 * Night. A marble terrace in front, a lake behind it with a floating mandap smothered in marigolds and
 * roses, the white and gold palace across the water with lit arches and domes, chandeliers over the
 * terrace, fireworks and a drone heart in the sky. Instanced meshes for the flowers, bulbs and sparks. */
function palace() {
  const g = new THREE.Group();
  const marble = tex(512, 512, (x, w, h) => { x.fillStyle = "#efe6d6"; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#e6dac6" : "#f5eee2"; x.fillRect(i * 128, j * 128, 126, 126); } x.strokeStyle = "rgba(160,130,90,.25)"; for (let k = 0; k < 30; k++) { x.beginPath(); x.moveTo((k * 61) % w, 0); x.bezierCurveTo((k * 97) % w, 200, (k * 37) % w, 300, (k * 71) % w, h); x.stroke(); } });
  marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(4, 2);
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(20, 7), new THREE.MeshStandardMaterial({ map: marble, roughness: 0.35 })); terrace.rotation.x = -Math.PI / 2; terrace.position.set(0, 0, 3.2); terrace.receiveShadow = true; g.add(terrace);
  const lip = box(20, 0.5, 0.5, mat("#d9c9a8"), 0.04); lip.position.set(0, 0.25, -0.3); g.add(lip);
  for (let i = -9; i <= 9; i += 1.5) { const ur = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 10), mat("#c9a24a", { metalness: 0.7, roughness: 0.3 })); ur.position.set(i, 0.95, -0.3); g.add(ur);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffcf7a" })); fl.position.set(i, 1.48, -0.3); g.add(fl); }
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), mat("#0d1a36", { metalness: 0.85, roughness: 0.12 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, -0.2, -20); g.add(lake);
  // The palace across the water.
  const ivory = mat("#f3ead8", { roughness: 0.6 }), goldM = mat("#d4a13c", { metalness: 0.75, roughness: 0.3 });
  const body = box(34, 7, 2, ivory, 0.1); body.position.set(0, 3.3, -24); g.add(body);
  const wing = box(10, 10, 2.2, ivory, 0.1); wing.position.set(0, 4.8, -23.6); g.add(wing);
  const archTex = tex(128, 192, (x, w, h) => { x.fillStyle = "#ffd58f"; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.4); x.quadraticCurveTo(w / 2, -h * 0.15, w, h * 0.4); x.lineTo(w, h); x.fill(); x.strokeStyle = "#b8862e"; x.lineWidth = 8; x.stroke(); });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { if (r === 0 && (c === 1 || c === 2)) continue; const a = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshBasicMaterial({ map: archTex, transparent: true })); a.position.set(-3.3 + c * 2.2, 1.6 + r * 2.9, -22.45); g.add(a); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.0), new THREE.MeshBasicMaterial({ map: archTex, transparent: true })); door.position.set(0, 2.0, -22.44); g.add(door);
  [-4.6, 4.6].forEach((x) => { const tw = box(1.4, 12.5, 1.4, ivory, 0.1); tw.position.set(x, 6.0, -22.8); g.add(tw);
    const td = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldM); td.position.set(x, 12.25, -22.8); g.add(td); });
  const up = new THREE.PointLight("#ffb35c", 60, 30); up.position.set(0, 1, -18); g.add(up);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 15; c++) { const a = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), new THREE.MeshBasicMaterial({ color: (c + r) % 4 ? "#ffcf86" : "#ffe7b5" })); a.position.set(-15.4 + c * 2.2, 2.0 + r * 2.8, -22.98); g.add(a); }
  const domes = [[-15, 7.3, 1.3], [-9, 7.3, 1.1], [9, 7.3, 1.1], [15, 7.3, 1.3], [0, 10.3, 2.4], [-3.6, 10.0, 1.0], [3.6, 10.0, 1.0]];
  domes.forEach(([x, y, r]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ivory); d.position.set(x, y, -23.6); g.add(d);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12 * r, 0.9 * r, 8), goldM); sp.position.set(x, y + r + 0.4 * r, -23.6); g.add(sp);
    [-1, 1].forEach((sd) => { const pil = box(0.18, 1.0, 0.18, ivory, 0.02); pil.position.set(x + sd * r * 0.8, y - 0.5, -23.0); g.add(pil); }); });
  // Reflections: long glowing streaks on the water under the lit palace.
  for (let c = 0; c < 15; c++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 14), new THREE.MeshBasicMaterial({ color: "#ffcf86", transparent: true, opacity: 0.22 })); st.rotation.x = -Math.PI / 2; st.position.set(-15.4 + c * 2.2, -0.18, -15); g.add(st); }
  // The floating mandap.
  const MX = 5.4, MZ = -3; const raft = box(6, 0.4, 4, mat("#f3ead8"), 0.08); raft.position.set(MX, 0, -8 + MZ); g.add(raft);
  const red = mat("#a0102a", { roughness: 0.7 });
  [[-2.4, -9.5], [2.4, -9.5], [-2.4, -6.5], [2.4, -6.5]].forEach(([x, z]) => { const pl = box(0.3, 4.4, 0.3, goldM, 0.05); pl.position.set(x + MX, 2.4, z + MZ); g.add(pl); });
  const roof = box(5.6, 0.3, 3.6, red, 0.06); roof.position.set(MX, 4.65, -8 + MZ); g.add(roof);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#a0102a", { roughness: 0.6 })); dome.position.set(MX, 4.8, -8 + MZ); g.add(dome);
  // Flowers: marigolds and roses as instanced spheres, garlands down every pillar and along the roof.
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), mat("#ffffff", { roughness: 0.8 }), 2400);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
  const putF = (x, y, z, c, raw) => { if (n >= 2400) return; m4.makeTranslation(raw ? x : x + MX, y, raw ? z : z + MZ); fl.setMatrixAt(n, m4); fl.setColorAt(n, col.set(c)); n++; };
  const fc = ["#ff9f1c", "#ffb627", "#ff7b00", "#e8173d", "#fff1e0"];
  [[-2.4, -9.5], [2.4, -9.5], [-2.4, -6.5], [2.4, -6.5]].forEach(([x, z], k) => { for (let i = 0; i < 90; i++) { const a = i * 0.7; putF(x + Math.cos(a) * 0.25, 0.3 + i * 0.048, z + Math.sin(a) * 0.25, fc[(i + k) % 5]); } });
  for (let i = 0; i < 260; i++) { const t = i / 260; const side = Math.floor(t * 4); const u = (t * 4) % 1; const pts = [[-2.8, -9.8, 2.8, -9.8], [2.8, -9.8, 2.8, -6.2], [2.8, -6.2, -2.8, -6.2], [-2.8, -6.2, -2.8, -9.8]][side];
    putF(pts[0] + (pts[2] - pts[0]) * u, 4.45 - Math.sin(u * Math.PI) * 0.35, pts[1] + (pts[3] - pts[1]) * u, fc[i % 5]); }
  for (let i = 0; i < 700; i++) { putF(-2.9 + ((i * 37) % 58) / 10, 0.25, -9.9 + ((i * 53) % 39) / 10, fc[(i * 7) % 5]); }
  // Floating lamps (diyas) on the water.
  for (let i = 0; i < 160; i++) { const x = -16 + ((i * 97) % 320) / 10, z = -2 - ((i * 61) % 180) / 10; putF(x, -0.12, z, "#ffd27a", true); }
  fl.instanceMatrix.needsUpdate = true; if (fl.instanceColor) fl.instanceColor.needsUpdate = true; g.add(fl);
  // Chandeliers over the terrace.
  const crystal = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: "#fff4d6" }), 900); let cn = 0;
  [-5, 0, 5].forEach((cx) => { const chain = box(0.04, 2.5, 0.04, goldM, 0); chain.position.set(cx, 9.0, 1.2); g.add(chain);
    for (let ring = 0; ring < 4; ring++) for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, r = 1.2 - ring * 0.25; m4.makeTranslation(cx + Math.cos(a) * r, 7.5 - ring * 0.32 - Math.abs(Math.sin(a * 4)) * 0.08, 1.2 + Math.sin(a) * r); crystal.setMatrixAt(cn++, m4); } });
  crystal.instanceMatrix.needsUpdate = true; g.add(crystal);
  // Fireworks and a drone heart in the sky.
  const spark = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 1400); let sn = 0;
  const burst = (cx, cy, cz, r, c) => { for (let i = 0; i < 160; i++) { const th = Math.acos(1 - 2 * ((i + 0.5) / 160)), ph = i * 2.399; const rr = r * (0.75 + ((i * 13) % 7) / 24);
    m4.makeTranslation(cx + Math.sin(th) * Math.cos(ph) * rr, cy + Math.cos(th) * rr, cz + Math.sin(th) * Math.sin(ph) * rr * 0.4); spark.setMatrixAt(sn, m4); spark.setColorAt(sn, col.set(c)); sn++; } };
  burst(-12, 19, -30, 3.2, "#ffd23f"); burst(13, 21, -32, 3.6, "#ff4fa0"); burst(-2, 23, -36, 2.6, "#7fd3ff"); burst(7, 16, -28, 2.2, "#ffffff");
  for (let i = 0; i < 220; i++) { const t = (i / 220) * Math.PI * 2; const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    m4.makeTranslation(hx * 0.32, 15 + hy * 0.32, -34); spark.setMatrixAt(sn, m4); spark.setColorAt(sn, col.set(i % 2 ? "#9fd8ff" : "#ffffff")); sn++; }
  spark.count = sn; spark.instanceMatrix.needsUpdate = true; if (spark.instanceColor) spark.instanceColor.needsUpdate = true; g.add(spark);
  // Stars.
  const star = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 4, 3), new THREE.MeshBasicMaterial({ color: "#e8eeff" }), 300);
  for (let i = 0; i < 300; i++) { m4.makeTranslation(-40 + ((i * 131) % 800) / 10, 12 + ((i * 71) % 220) / 10, -45); star.setMatrixAt(i, m4); } star.instanceMatrix.needsUpdate = true; g.add(star);
  g.visible = false; return g;
}
const PALACE = palace(); scene.add(PALACE);


/* ---------- Nova York (26 Dec, owner: "they need to be walking and going around this universe", with a
 * reference reel that cuts between aerial, wide, low, close and over-the-shoulder shots every second or
 * two). A long avenue along X: road in the middle, pavements either side, shop fronts at street level,
 * towers with windows above, cabs, lamps, trees, a halal cart, a subway entrance, a skyline with the
 * Emperor Building, sky and clouds, and a crowd of blocky extras walking. Theo and company walk along the
 * far pavement (z about -7) heading +x; the camera director in World.frame picks the shots. ---------- */
const rnd = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const WALK_Z = { a: -6.3, b: -7.6 };
const walkX = (t) => -34 + 1.35 * t;
function windowsTex(seed, base, frame) {
  return tex(256, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) { const lit = rnd(seed * 97 + r * 13 + c) > 0.45; x.fillStyle = frame; x.fillRect(16 + c * 60, 18 + r * 41, 44, 32);
      x.fillStyle = lit ? "#ffe2a4" : "#3c4a66"; x.fillRect(20 + c * 60, 22 + r * 41, 36, 24); } });
}
function npc(i, palette) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pick = (arr, k) => arr[Math.floor(rnd(i * 7 + k) * arr.length)];
  const skin = mat(pick(["#f1c9a5", "#e2b08a", "#c68863", "#a86f4c", "#8a5a3c", "#6b4430"], 1));
  const top = mat(pick(palette, 2)), legM = mat(pick(["#2b2a33", "#3f5d8f", "#6c7080", "#2f4a3a", "#4a3628", "#1d1f24"], 3)), hairM = mat(pick(["#141217", "#3b2418", "#6b4a2a", "#d8c08a", "#23202b", "#b03a2a"], 4));
  const legs = [-0.27, 0.27].map((x) => { const pv = new THREE.Group(); pv.position.set(x, 1.55, 0); const lg = box(0.5, 1.55, 0.55, legM, 0.04); lg.position.y = -0.77; pv.add(lg); body.add(pv); return pv; });
  const torso = box(1.12, 1.25, 0.6, top, 0.08); torso.position.y = 2.18; body.add(torso);
  const arms = [-1, 1].map((sd) => { const pv = new THREE.Group(); pv.position.set(sd * 0.8, 2.66, 0); const sl = box(0.42, 1.2, 0.46, top, 0.06); sl.position.y = -0.55; pv.add(sl); body.add(pv); return pv; });
  const head = box(0.95, 0.95, 0.9, skin, 0.22); head.position.y = 3.35; body.add(head);
  const hair = box(1.0, 0.3, 0.95, hairM, 0.1); hair.position.y = 3.86; body.add(hair);
  const eyes = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.14), new THREE.MeshBasicMaterial({ color: "#1b1b22" })); eyes.position.set(0, 3.42, 0.46); body.add(eyes);
  root.userData = { legs, arms };
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return root;
}
const CROWD = [];
function city() {
  const g = new THREE.Group();
  // Sky dome and clouds.
  const skyT = tex(64, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f7fd8"); gr.addColorStop(0.55, "#7cc0f2"); gr.addColorStop(1, "#dff1ff"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })); g.add(sky);
  const cloudM = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false });
  for (let c = 0; c < 16; c++) { const cx = -220 + rnd(c) * 440, cy = 70 + rnd(c + 50) * 50, cz = -260 + rnd(c + 90) * 200;
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(9 + rnd(c * 5 + k) * 8, 10, 8), cloudM); b.position.set(cx + k * 9 - 18, cy + rnd(k + c) * 5, cz); b.scale.y = 0.6; g.add(b); } }
  // Ground: road, lane markings, pavements, kerbs.
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 10), mat("#3a3c42", { roughness: 0.95 })); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; g.add(road);
  for (let x = -190; x < 190; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.25), mat("#f2d34a")); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.01, 0); g.add(d); }
  const paveT = tex(256, 256, (x, w, h) => { x.fillStyle = "#b9b6ae"; x.fillRect(0, 0, w, h); x.fillStyle = "#a39f96"; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128, 0, 3, h); x.fillRect(0, i * 128, w, 3); } });
  paveT.wrapS = paveT.wrapT = THREE.RepeatWrapping; paveT.repeat.set(100, 2);
  [-1, 1].forEach((sd) => { const pv = new THREE.Mesh(new THREE.BoxGeometry(400, 0.2, 5), new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.9 })); pv.position.set(0, 0.1, sd * 7.5); pv.receiveShadow = true; g.add(pv);
    const kerb = box(400, 0.22, 0.25, mat("#8c8e94"), 0); kerb.position.set(0, 0.11, sd * 5.05); g.add(kerb);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), mat("#9a9690")); back.rotation.x = -Math.PI / 2; back.position.set(0, 0.0, sd * 40); g.add(back); });
  // Buildings both sides, shop fronts on the far side's ground floor.
  const shops = [["TITO'S 24H", "#c8202f"], ["BEAN THERE", "#3b2a20"], ["CELL CITY", "#1f6feb"], ["KALIGHAT CHAI CO.", "#b8541c"], ["JOEY'S SLICE", "#2a9d68"], ["LEVIN'S DELI", "#1d1f24"], ["FRESH MART", "#2a9d68"], ["IRON BRONCK", "#ffd23f"]];
  const bases = [["#8a4b3a", "#5e3226"], ["#d8cdb8", "#a89a80"], ["#6f7f99", "#4a566c"], ["#b9805a", "#7d5236"], ["#e8e2d6", "#b8ae9c"], ["#596b5d", "#3c4a40"]];
  [-1, 1].forEach((side) => { let x = -150, i = side < 0 ? 0 : 100;
    while (x < 150) { const w = 7 + rnd(i) * 6, h = 10 + rnd(i + 3) * 30, d = 10; const [bc, fc] = bases[Math.floor(rnd(i + 7) * bases.length)];
      const wt = windowsTex(i, bc, fc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 10)));
      const bm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, h, d), [bm, bm, mat(bc), mat(bc), bm, bm]); b.position.set(x + w / 2, h / 2, side * (10 + d / 2)); b.receiveShadow = true; g.add(b);
      const cornice = box(w - 0.1, 0.5, 0.6, mat(fc), 0.02); cornice.position.set(x + w / 2, h + 0.1, side * 10.1); g.add(cornice);
      // Ground floor: shop window and sign on the far side near the walk, plain doors elsewhere.
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.4, 2.6), new THREE.MeshBasicMaterial({ color: rnd(i + 11) > 0.3 ? "#ffe9bf" : "#9fc7e8" })); front.position.set(x + w / 2, 1.6, side * 9.97); front.rotation.y = side < 0 ? 0 : Math.PI; g.add(front);
      if (side < 0 && x > -60 && x < 90) { const [name, col] = shops[Math.floor((x + 60) / 9.5) % shops.length];
        const sg = plane(sign(name, col, col === "#ffd23f" ? "#1d1f24" : "#ffffff"), Math.min(w - 1.2, 5.6), 1.0, x + w / 2, 3.6, side * 9.94); g.add(sg);
        const awn = box(w - 1.0, 0.1, 1.2, mat(col), 0.03); awn.position.set(x + w / 2, 3.0, side * 9.4); awn.rotation.x = side * -0.3; g.add(awn); }
      x += w; i++; } });
  // Distant skyline and the Emperor Building.
  for (let k = 0; k < 40; k++) { const h = 30 + rnd(k + 300) * 70, w = 8 + rnd(k + 400) * 10; const t = box(w, h, 8, mat(["#7f8ea8", "#9aa6b8", "#6a7890", "#b0b8c6"][k % 4]), 0); t.position.set(-200 + k * 10 + rnd(k) * 4, h / 2, -70 - rnd(k + 500) * 50); t.castShadow = false; g.add(t); }
  const emp = box(12, 110, 12, mat("#c9c3b4"), 0); emp.position.set(30, 55, -95); g.add(emp);
  [[9, 18], [6, 12], [3, 10]].forEach(([w, h], k) => { const tier = box(w, h, w, mat("#c9c3b4"), 0); tier.position.set(30, 110 + h / 2 + k * 12, -95); g.add(tier); });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.8, 22, 8), mat("#d8d2c4")); spire.position.set(30, 160, -95); g.add(spire);
  // Street furniture.
  for (let x = -140; x < 140; x += 13) [-1, 1].forEach((sd) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.5, 8), mat("#2b4a3a")); pole.position.set(x, 3.25, sd * 5.6); pole.castShadow = true; g.add(pole);
    const arm = box(1.4, 0.14, 0.18, mat("#2b4a3a"), 0.02); arm.position.set(x, 6.4, sd * 5.0); arm.rotation.y = Math.PI / 2; g.add(arm);
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff1c8" })); lb.position.set(x, 6.25, sd * 4.5); g.add(lb); });
  for (let x = -136; x < 136; x += 17) [-1, 1].forEach((sd) => { const pit = box(1.2, 0.25, 1.2, mat("#5a4632"), 0.02); pit.position.set(x + 6, 0.32, sd * 8.6); g.add(pit);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 8), mat("#6b4a32")); tr.position.set(x + 6, 1.5, sd * 8.6); tr.castShadow = true; g.add(tr);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), mat("#4f8f3e")); crown.position.set(x + 6, 3.6, sd * 8.6); crown.castShadow = true; g.add(crown); });
  // Mr. Ahmed's cart.
  const cart = box(2.6, 1.6, 1.4, mat("#d9dde3", { metalness: 0.4, roughness: 0.4 }), 0.06); cart.position.set(14, 0.95, -5.8); g.add(cart);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.8, 16), mat("#ffd23f")); umb.position.set(14, 4.0, -5.8); g.add(umb);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat("#777")); up.position.set(14, 2.8, -5.8); g.add(up);
  g.add(plane(sign("CHICKEN OVER RICE", "#c8202f", "#fff", 1024, 200), 2.5, 0.5, 14, 1.4, -5.08));
  // Subway entrance.
  const rail = box(3.4, 1.1, 0.12, mat("#2b4a3a"), 0.02); rail.position.set(-12, 0.75, -8.6); g.add(rail);
  [-1.7, 1.7].forEach((dx) => { const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mat("#2b4a3a")); gp.position.set(-12 + dx, 1.4, -8.6); g.add(gp);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: "#4fd17a" })); globe.position.set(-12 + dx, 2.75, -8.6); g.add(globe); });
  // Yellow cabs (moved in frame) and the crowd.
  const cabs = [];
  for (let k = 0; k < 10; k++) { const cab = new THREE.Group(); const yb = box(4.2, 1.1, 1.9, mat("#ffcc1a"), 0.18); yb.position.y = 0.95; cab.add(yb);
    const roof = box(2.4, 0.8, 1.7, mat("#ffcc1a"), 0.18); roof.position.set(-0.2, 1.8, 0); cab.add(roof);
    const glass = box(2.45, 0.55, 1.75, mat("#26344d", { metalness: 0.5, roughness: 0.2 }), 0.12); glass.position.set(-0.2, 1.85, 0); cab.add(glass);
    [[-1.4, 0.9], [1.4, 0.9], [-1.4, -0.9], [1.4, -0.9]].forEach(([wx, wz]) => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), mat("#18191d")); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.42, wz); cab.add(wh); });
    cab.userData = { lane: k % 2 ? 2.5 : -2.5, dir: k % 2 ? -1 : 1, x0: -150 + k * 31, v: 7 + rnd(k) * 4 };
    cab.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(cab); cabs.push(cab); }
  g.userData.cabs = cabs;
  const pal = ["#c8202f", "#1f6feb", "#ffd23f", "#2a9d68", "#b05ad8", "#ff8a3d", "#f4efe4", "#222", "#5ad8d0", "#e85a8a"];
  for (let k = 0; k < 44; k++) { const p = npc(k, pal); const near = k % 3 === 0; p.userData.lane = near ? 6.4 + rnd(k + 20) * 2.2 : -(8.5 + rnd(k + 20) * 1.0); p.userData.dir = rnd(k + 30) > 0.5 ? 1 : -1;
    p.userData.v = 1.0 + rnd(k + 40) * 0.7; p.userData.x0 = -120 + rnd(k + 50) * 240; p.userData.ph = rnd(k + 60) * 6; g.add(p); CROWD.push(p); }
  g.visible = false; return g;
}
const CITY = city(); scene.add(CITY);
// 800 guests: a crowd of wedding guests on the palace terrace, in jewel colours.
const GUESTS = [];
{ const gp = ["#c2185b", "#d4a13c", "#7a0f24", "#1f6feb", "#2a9d68", "#efe1bd", "#ff8a3d", "#6a1b9a", "#00897b"];
  for (let k = 0; k < 34; k++) { const p = npc(200 + k, gp); const row = Math.floor(k / 12); p.position.set(-11 + (k % 12) * 2.0 + rnd(k) * 0.8, 0, -0.2 - row * 1.3 + rnd(k + 9) * 0.4); p.rotation.y = (rnd(k + 3) - 0.5) * 1.2; p.visible = false; scene.add(p); GUESTS.push(p); } }

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight("#cfd6ff", "#4a3424", 0.75); scene.add(hemi);
const key = new THREE.DirectionalLight("#fff2dd", 2.2);
key.position.set(4, 9, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4, near: 1, far: 30 }); key.shadow.bias = -0.0006; key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.PointLight("#7aa2ff", 18, 14); rim.position.set(3.2, 4.4, -2.6); scene.add(rim);
const lamp = new THREE.PointLight("#ffb46b", 10, 10); lamp.position.set(-3, 3.2, 1.5); scene.add(lamp);
// Wedding lights: warm, from the fairy lights and the brass lamps; off in the bedroom.
const wLights = [[-4.4, 1.6, -1.6, 14], [4.4, 1.6, -1.6, 14], [0, 6.8, 0.5, 26], [0, 4.2, -2.4, 10]].map(([x, y, z, i]) => { const l = new THREE.PointLight("#ffb35c", i, 12); l.position.set(x, y, z); l.visible = false; scene.add(l); return l; });
const SETS = {
  room: { bg: "#1d2140", hemi: ["#cfd6ff", "#4a3424", 0.75], key: "#fff2dd", rim: true },
  wedding: { bg: "#21101c", hemi: ["#ffd9b0", "#5a2c1c", 0.6], key: "#ffe0b8", rim: false },
  cafe: { bg: "#2a1c14", hemi: ["#ffe3c2", "#3a2618", 0.85], key: "#ffe6c8", rim: false, warm: true },
  store: { bg: "#e9edf3", hemi: ["#ffffff", "#c9ced6", 1.25], key: "#ffffff", rim: false },
  night: { bg: "#0f1830", hemi: ["#8aa0d8", "#2a2430", 0.55], key: "#c9d6ff", rim: true, warm: true, keyI: 1.2 },
  grocery: { bg: "#e6efe8", hemi: ["#f6fbff", "#cfe3d4", 1.2], key: "#ffffff", rim: false },
  gym: { bg: "#15171c", hemi: ["#d6e0ff", "#202228", 0.7], key: "#e8eeff", rim: true },
  street: { bg: "#bfe3fb", hemi: ["#eaf6ff", "#8a8578", 1.05], key: "#fff4dc", rim: false, keyI: 2.6, city: true },
  palace: { bg: "#0a1230", hemi: ["#ffd9b0", "#2a1a30", 0.7], key: "#ffe0b8", rim: false, keyI: 1.4, wl: true },
  park: { bg: "#9fd3f2", hemi: ["#e8f6ff", "#5c9e4a", 1.0], key: "#fff6dc", rim: false, keyI: 2.8 }
};

/* ---------- people ---------- */
const LOOK = {
  theo: { skin: "#c68863", top: "#2a9d68", topD: "#1f7a50", leg: "#3f5d8f", shoe: "#f4f1ea", hair: "#23202b" },
  dev: { skin: "#8a5a3c", top: "#ee7a2f", topD: "#c45f1c", leg: "#6c7080", shoe: "#24242c", hair: "#141217" },
  maya: { skin: "#e2b08a", top: "#e0a526", topD: "#b98318", leg: "#2b2a33", shoe: "#f4f1ea", hair: "#3b2418" }
};
if (OIL) {
  LOOK.theo.hair = "#17120f"; LOOK.maya.hair = "#21140d";
  Object.assign(LOOK.theo, { top: "#59632f", topD: "#434b22", leg: "#2f3a4d", shoe: "#cdbf9f" });
  Object.assign(LOOK.dev, { top: "#9a4a24", topD: "#74351a", leg: "#4a4640" });
  Object.assign(LOOK.maya, { top: "#b58428", topD: "#8a631c", shoe: "#cdbf9f" });
}
// Faces painted on the head, one texture per expression, plus a talking (open-mouth) version.
function faceTex(face, talk, who) {
  if (FILM) return filmFace(face, talk, who);
  return tex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256);
    const L = LOOK[who];
    x.fillStyle = "#16151c"; x.strokeStyle = "#16151c"; x.lineCap = "round";
    const eye = (cx) => {
      const ry = face === "shock" ? 30 : 24, rx = face === "shock" ? 20 : 16;
      x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx, 112, rx + 5, ry + 5, 0, 0, 7); x.fill();
      x.fillStyle = "#16151c"; x.beginPath(); x.ellipse(cx + (face === "smug" ? 4 : 0), 116 + (face === "sad" ? 6 : 0), rx * 0.62, ry * 0.68, 0, 0, 7); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(cx - 4, 106, 4.5, 0, 7); x.fill();
      if (face === "smug" || face === "sad" || face === "worried") { x.fillStyle = L.skin; x.fillRect(cx - 26, 80, 52, face === "smug" ? 34 : 24); }
    };
    eye(92); eye(164);
    x.lineWidth = 9; x.strokeStyle = L.hair;
    const br = { happy: [[70, 70, 112, 64], [144, 64, 186, 70]], shock: [[70, 60, 112, 52], [144, 52, 186, 60]], sad: [[72, 72, 112, 82], [144, 82, 184, 72]],
      smug: [[72, 82, 112, 82], [144, 70, 184, 62]], worried: [[72, 80, 112, 66], [144, 66, 184, 80]] }[face] || [[70, 76, 112, 72], [144, 72, 186, 76]];
    br.forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
    x.lineWidth = 7; x.strokeStyle = "#16151c"; x.fillStyle = "#5b1f2a";
    if (talk || face === "shock") {
      x.beginPath(); x.ellipse(128, 186, talk ? 26 : 16, talk ? 20 : 24, 0, 0, 7); x.fill(); x.stroke();
      if (talk) { x.fillStyle = "#fff"; x.fillRect(108, 170, 40, 8); }
    } else if (face === "happy") { x.beginPath(); x.moveTo(96, 176); x.quadraticCurveTo(128, 218, 160, 176); x.closePath(); x.fill(); x.stroke(); }
    else if (face === "sad") { x.beginPath(); x.moveTo(102, 196); x.quadraticCurveTo(128, 172, 154, 196); x.stroke(); }
    else if (face === "smug") { x.beginPath(); x.moveTo(104, 188); x.quadraticCurveTo(140, 198, 160, 172); x.stroke(); }
    else if (face === "worried") { x.beginPath(); x.moveTo(100, 192); x.quadraticCurveTo(114, 180, 128, 190); x.quadraticCurveTo(142, 200, 156, 186); x.stroke(); }
    else { x.beginPath(); x.moveTo(106, 186); x.quadraticCurveTo(128, 194, 150, 186); x.stroke(); }
  });
}
const FACES = ["neutral", "happy", "shock", "sad", "smug", "worried"];
// Film faces (29 Dec, owner's reference: the drama is in the faces): larger eyes with a coloured iris and two
// catch-lights, lashes, a blush when happy or embarrassed, tears when sad, glossy eyes when worried.
function filmFace(face, talk, who) {
  return tex(256, 256, (x) => {
    x.clearRect(0, 0, 256, 256);
    const L = LOOK[who], iris = { theo: "#5a3a22", dev: "#3b5a3a", maya: "#3a2418" }[who] || "#4a3020";
    x.lineCap = "round"; x.lineJoin = "round";
    const closed = face === "happy" && !talk;
    const eye = (cx, side) => {
      const ry = face === "shock" ? 34 : face === "sad" ? 26 : 30, rx = face === "shock" ? 22 : 20, cy = 116;
      if (closed) { x.strokeStyle = "#16151c"; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy + 6, 20, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); return; }
      x.fillStyle = OIL ? "#eadcbc" : "#fff"; x.beginPath(); x.ellipse(cx, cy, rx + 4, ry + 4, 0, 0, 7); x.fill();
      const g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, "#16151c"); g.addColorStop(0.45, iris); g.addColorStop(1, "#c88a52");
      x.fillStyle = g; x.beginPath(); x.ellipse(cx + (face === "smug" ? 4 : 0), cy + (face === "sad" ? 4 : 2), rx * 0.82, ry * 0.9, 0, 0, 7); x.fill();
      x.fillStyle = "#0c0b10"; x.beginPath(); x.ellipse(cx + (face === "smug" ? 4 : 0), cy + 2, rx * 0.36, ry * 0.42, 0, 0, 7); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.ellipse(cx - 7, cy - 11, 7, 9, -0.4, 0, 7); x.fill();
      x.beginPath(); x.arc(cx + 7, cy + 12, 3.5, 0, 7); x.fill();
      if (face === "sad" || face === "worried") { x.fillStyle = "rgba(170,215,255,.55)"; x.beginPath(); x.ellipse(cx, cy + ry * 0.55, rx * 0.8, 6, 0, 0, 7); x.fill(); }
      // upper lid and lashes
      x.strokeStyle = "#16151c"; x.lineWidth = 7; x.beginPath(); x.ellipse(cx, cy, rx + 5, ry + 5, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(cx + side * (rx + 2), cy - ry + 2); x.lineTo(cx + side * (rx + 12), cy - ry - 6); x.stroke();
      if (face === "smug" || face === "sad" || face === "worried") { x.fillStyle = L.skin; x.fillRect(cx - 28, cy - ry - 10, 56, face === "smug" ? 26 : 14); }
    };
    eye(90, -1); eye(166, 1);
    if (face === "happy" || face === "worried" || face === "smug") {
      x.fillStyle = face === "happy" ? "rgba(255,110,130,.42)" : "rgba(255,120,130,.28)";
      [[62, 160], [194, 160]].forEach(([bx, by]) => { x.beginPath(); x.ellipse(bx, by, 24, 11, 0, 0, 7); x.fill(); });
    }
    if (face === "sad") {
      x.strokeStyle = "rgba(160,210,255,.9)"; x.lineWidth = 7;
      [[78, 146], [178, 146]].forEach(([tx, ty]) => { x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx - 4, ty + 34, tx + 2, ty + 62); x.stroke(); });
    }
    x.lineWidth = 8; x.strokeStyle = L.hair;
    const br = { happy: [[66, 70, 110, 62], [146, 62, 190, 70]], shock: [[66, 56, 110, 48], [146, 48, 190, 56]], sad: [[70, 70, 110, 80], [146, 80, 186, 70]],
      smug: [[70, 80, 110, 80], [146, 70, 186, 60]], worried: [[70, 80, 110, 64], [146, 64, 186, 80]] }[face] || [[68, 72, 110, 68], [146, 68, 188, 72]];
    br.forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
    x.lineWidth = 6; x.strokeStyle = "#2a1418"; x.fillStyle = "#5b1f2a";
    if (talk || face === "shock") { x.beginPath(); x.ellipse(128, 192, talk ? 16 : 11, talk ? 13 : 16, 0, 0, 7); x.fill(); x.stroke(); }
    else if (face === "happy") { x.beginPath(); x.moveTo(108, 186); x.quadraticCurveTo(128, 206, 148, 186); x.stroke(); }
    else if (face === "sad") { x.beginPath(); x.moveTo(112, 200); x.quadraticCurveTo(128, 188, 144, 200); x.stroke(); }
    else if (face === "smug") { x.beginPath(); x.moveTo(110, 194); x.quadraticCurveTo(136, 200, 150, 184); x.stroke(); }
    else if (face === "worried") { x.beginPath(); x.moveTo(110, 198); x.quadraticCurveTo(120, 190, 128, 196); x.quadraticCurveTo(136, 202, 146, 194); x.stroke(); }
    else { x.beginPath(); x.moveTo(114, 194); x.lineTo(142, 194); x.stroke(); }
  });
}

function makePerson(who) {
  const L = LOOK[who], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = { skin: mat(L.skin), top: mat(L.top), topD: mat(L.topD), leg: mat(L.leg), shoe: mat(L.shoe), hair: mat(L.hair, { roughness: 0.8 }) };
  // Legs and shoes
  const legs = [-0.27, 0.27].map((x) => { const pivot = new THREE.Group(); pivot.position.set(x, 1.55, 0); const leg = box(0.5, 1.45, 0.55, m.leg); leg.position.y = -0.72; pivot.add(leg);
    const shoe = box(0.54, 0.22, 0.68, m.shoe, 0.08); shoe.position.set(0, -1.44, 0.06); pivot.add(shoe); body.add(pivot); return pivot; });
  // Torso
  const torso = box(1.12, 1.25, 0.6, m.top, 0.1); torso.position.y = 2.18; body.add(torso);
  if (who === "theo") { const pocket = box(0.7, 0.32, 0.05, m.topD, 0.04); pocket.position.set(0, 1.86, 0.31); body.add(pocket); const hood = box(0.9, 0.3, 0.35, m.topD, 0.12); hood.position.set(0, 2.82, -0.26); body.add(hood);
    [-0.14, 0.14].forEach((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), mat(OIL ? "#8a7d5a" : "#f4f1ea")); s.position.set(x, 2.55, 0.32); body.add(s); }); }
  if (who === "dev") { const n = tex(128, 128, (x) => { x.fillStyle = "#fff"; x.font = "bold 84px Luckiest Guy, Impact, sans-serif"; x.textAlign = "center"; x.fillText("24", 64, 98); });
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: n, transparent: true })); num.position.set(0, 2.2, 0.305); body.add(num); }
  if (who === "maya") { const hem = box(1.14, 0.18, 0.62, m.topD, 0.06); hem.position.y = 1.62; body.add(hem); }
  // Arms on shoulder pivots so poses rotate them
  const arms = [-1, 1].map((sd) => { const pivot = new THREE.Group(); pivot.position.set(sd * 0.8, 2.66, 0); const sleeve = box(0.44, 0.8, 0.5, m.top, 0.1); sleeve.position.y = -0.38; pivot.add(sleeve);
    const hand = box(0.4, 0.52, 0.44, m.skin, 0.12); hand.position.y = -1.0; pivot.add(hand); body.add(pivot); return pivot; });
  // Head: a rounded block with the face painted on the front
  const headG = new THREE.Group(); headG.position.y = 3.35; body.add(headG);
  const neck = box(0.4, 0.2, 0.4, m.skin, 0.04); neck.position.y = -0.55; headG.add(neck);
  const head = box(1.0, 1.0, 0.95, m.skin, 0.28); headG.add(head);
  const faces = {}; FACES.forEach((f) => { faces[f] = faceTex(f, false, who); faces[f + "_t"] = faceTex(f, true, who); });
  const faceMat = new THREE.MeshStandardMaterial({ map: faces.neutral, transparent: true, roughness: 0.6 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), faceMat); face.position.z = 0.48; headG.add(face);
  if (who === "theo") {
    // Curls: a cap of little rounded blocks
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 0.36 : 0.18; const c = box(0.3, 0.26, 0.3, m.hair, 0.12);
      c.position.set(Math.cos(a) * r * 1.3, 0.55 + (i % 3) * 0.04, Math.sin(a) * r - 0.05); c.rotation.set(i, i * 2, 0); headG.add(c); }
    const fringe = box(1.02, 0.22, 0.4, m.hair, 0.1); fringe.position.set(0, 0.42, 0.32); headG.add(fringe);
    [-1, 1].forEach((sd) => { const sb = box(0.12, 0.45, 0.6, m.hair, 0.05); sb.position.set(sd * 0.51, 0.18, -0.05); headG.add(sb); });
  } else if (who === "dev") {
    const capM = mat("#c8202f"); const crown = box(1.06, 0.36, 1.0, capM, 0.16); crown.position.y = 0.5; headG.add(crown);
    const brim = box(0.8, 0.07, 0.55, mat("#a0141f"), 0.03); brim.position.set(0, 0.36, -0.68); headG.add(brim);
    const btn = box(0.12, 0.08, 0.12, capM, 0.03); btn.position.y = 0.7; headG.add(btn);
  } else {
    const back = box(1.1, 1.5, 0.35, m.hair, 0.15); back.position.set(0, -0.15, -0.38); headG.add(back);
    const top = box(1.1, 0.3, 1.02, m.hair, 0.14); top.position.y = 0.48; headG.add(top);
    [-1, 1].forEach((sd) => { const s = box(0.18, 1.1, 0.5, m.hair, 0.08); s.position.set(sd * 0.55, -0.1, 0.1); headG.add(s); });
  }
  root.userData = { who, body, legs, arms, headG, faceMat, faces, m };
  root.traverse((o) => { if (o.isMesh && o !== face) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(root);
  return root;
}
const PEOPLE = { theo: makePerson("theo"), dev: makePerson("dev"), maya: makePerson("maya") };
// Wedding clothes: Theo in a cream and gold sherwani, Maya in a magenta and gold lehenga.
const OUTFIT = { theo: { top: "#efe1bd", topD: "#c99a3a", leg: "#efe1bd" }, maya: { top: "#c2185b", topD: "#d4a13c", leg: "#9c1148" } };
function dress(wedding) {
  ["theo", "maya"].forEach((w) => { const m = PEOPLE[w].userData.m, L = LOOK[w], O = OUTFIT[w];
    m.top.color.set(wedding ? O.top : L.top); m.topD.color.set(wedding ? O.topD : L.topD); m.leg.color.set(wedding ? O.leg : L.leg); });
}
let activeSet = "room";
function useSet(name) {
  if (name === activeSet) return; activeSet = name;
  const S = SETS[name] || SETS.room, w = name === "wedding";
  ROOM.visible = name === "room" || !SETS[name]; WEDDING.visible = w; PALACE.visible = name === "palace"; CITY.visible = !!S.city;
  GUESTS.forEach((p) => (p.visible = name === "palace" && Math.hypot(p.position.x, p.position.z - 0.6) > 3.4));   // nobody stands between Theo and Maya
  Object.entries(PLACES).forEach(([k, g]) => (g.visible = k === name));
  scene.background = new THREE.Color(S.bg); scene.fog.color.set(S.bg);
  hemi.color.set(S.hemi[0]); hemi.groundColor.set(S.hemi[1]); hemi.intensity = S.hemi[2];
  key.color.set(S.key); key.intensity = S.keyI || (w ? 1.5 : 2.2); rim.visible = S.rim; lamp.visible = name === "room" || !!S.warm;
  wLights.forEach((l) => (l.visible = w || !!S.wl)); dress(w || name === "palace");
  scene.fog.near = S.city ? 70 : name === "palace" ? 40 : 18; scene.fog.far = S.city ? 260 : name === "palace" ? 90 : 34;
  filmLights();
}


/* ---------- Boss, the narrator (26 Dec, owner: "add a talking tuxedo cat as the narrator") ----------
 * A blocky tuxedo cat: black, white chest, muzzle and paws, green eyes, a red bow tie. He sits on a crate
 * near wherever Theo is, turns to the camera, and his jaw moves while the narrator speaks. */
function makeCat() {
  const g = new THREE.Group(), blk = mat("#16161b", { roughness: 0.7 }), wht = mat("#f4f1ea", { roughness: 0.7 }), pink = mat("#e89aa6");
  const crate = box(1.3, 1.0, 1.1, mat("#a0743f"), 0.04); crate.position.y = 0.5; g.add(crate);
  [0.25, 0.75].forEach((y) => { const sl = box(1.32, 0.05, 1.12, mat("#7d5a30"), 0); sl.position.y = y; g.add(sl); });
  const cat = new THREE.Group(); cat.position.y = 1.0; g.add(cat);
  const haunch = box(0.95, 0.6, 1.0, blk, 0.2); haunch.position.set(0, 0.3, -0.1); cat.add(haunch);
  const chest = box(0.72, 0.85, 0.55, blk, 0.18); chest.position.set(0, 0.72, 0.18); cat.add(chest);
  const bib = box(0.46, 0.6, 0.05, wht, 0.04); bib.position.set(0, 0.68, 0.46); cat.add(bib);
  [-0.17, 0.17].forEach((x) => { const leg = box(0.18, 0.55, 0.2, blk, 0.06); leg.position.set(x, 0.27, 0.38); cat.add(leg);
    const paw = box(0.21, 0.12, 0.26, wht, 0.05); paw.position.set(x, 0.06, 0.45); cat.add(paw); });
  const bowM = mat("#c8202f"); [-1, 1].forEach((sd) => { const w = box(0.16, 0.14, 0.06, bowM, 0.03); w.position.set(sd * 0.1, 1.08, 0.47); w.rotation.z = sd * 0.3; cat.add(w); });
  const knot = box(0.07, 0.08, 0.07, bowM, 0.02); knot.position.set(0, 1.08, 0.49); cat.add(knot);
  const head = new THREE.Group(); head.position.set(0, 1.42, 0.25); cat.add(head);
  const skull = box(0.82, 0.68, 0.7, blk, 0.22); head.add(skull);
  const muzzle = box(0.46, 0.26, 0.16, wht, 0.08); muzzle.position.set(0, -0.14, 0.36); head.add(muzzle);
  const blaze = box(0.14, 0.3, 0.04, wht, 0.02); blaze.position.set(0, 0.1, 0.36); head.add(blaze);
  const nose = box(0.1, 0.06, 0.04, pink, 0.02); nose.position.set(0, -0.05, 0.45); head.add(nose);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.25, 0.3); head.add(jaw);
  const chin = box(0.3, 0.09, 0.16, wht, 0.03); chin.position.set(0, -0.03, 0.05); jaw.add(chin);
  const mouthIn = box(0.26, 0.04, 0.1, mat("#5a1e2a"), 0); mouthIn.position.set(0, 0.03, 0.06); jaw.add(mouthIn);
  const eyeT = tex(128, 128, (x) => { x.fillStyle = "#8fd14f"; x.beginPath(); x.ellipse(64, 64, 58, 52, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = "#111"; x.beginPath(); x.ellipse(64, 64, 12, 40, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(82, 42, 10, 0, Math.PI * 2); x.fill(); });
  const eyes = [-0.19, 0.19].map((x) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.18), new THREE.MeshBasicMaterial({ map: eyeT, transparent: true })); e.position.set(x, 0.08, 0.356); head.add(e); return e; });
  [-1, 1].forEach((sd) => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 4), blk); ear.position.set(sd * 0.27, 0.45, -0.02); ear.rotation.set(0, Math.PI / 4, sd * -0.25); ear.castShadow = true; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), pink); inner.position.set(sd * 0.27, 0.42, 0.06); inner.rotation.set(0, Math.PI / 4, sd * -0.25); head.add(inner);
    for (let k = 0; k < 2; k++) { const wh = box(0.34, 0.012, 0.012, wht, 0); wh.position.set(sd * 0.36, -0.13 + k * 0.05, 0.4); wh.rotation.z = sd * (0.12 - k * 0.2); head.add(wh); } });
  const tail = []; let parent = cat;
  for (let k = 0; k < 7; k++) { const seg = new THREE.Group(); seg.position.set(k ? 0 : 0.3, k ? 0.16 : 0.15, k ? 0 : -0.55); const m = box(0.13, 0.18, 0.13, k === 6 ? wht : blk, 0.05); m.position.y = 0.08; seg.add(m); parent.add(seg); tail.push(seg); parent = seg; }
  g.userData = { cat, head, jaw, eyes, tail };
  g.traverse((o) => { if (o.isMesh && o.material !== eyes[0].material) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); return g;
}
const CAT = makeCat();
const CAT_SPOT = { room: [4.4, -1.6], cafe: [4.6, -1.4], store: [4.2, -1.2], night: [3.6, -1.6], grocery: [3.4, -1.0], gym: [3.6, -1.4], park: [3.8, -1.0], wedding: [4.2, -1.4], palace: [4.4, 0.8] };

/* ---------- poses ---------- */
const POSE = {
  idle: { L: [0.08, 0, 0], R: [0.08, 0, 0] },
  wave: { L: [0.08, 0, 0], R: [0, 0, -2.6] },
  shrug: { L: [-0.15, 0, 0.62], R: [-0.15, 0, -0.62] },
  point: { L: [0.08, 0, 0], R: [-1.45, 0, -0.15] }
};
function pose(p, name, face, talk, t, phase, loud, walking) {
  const u = p.userData, P = POSE[name] || POSE.idle;
  const sway = walking ? Math.sin(t * 7 + phase) * 0.45 : Math.sin(t * 2.2 + phase) * 0.04;
  u.legs.forEach((l, k) => (l.rotation.x = walking ? Math.sin(t * 7 + phase + k * Math.PI) * 0.55 : 0));
  u.arms[0].rotation.set(P.L[0] + sway, P.L[1], P.L[2] + (name === "shrug" ? Math.sin(t * 6) * 0.05 : 0));
  u.arms[1].rotation.set(P.R[0] - sway, P.R[1], P.R[2] + (name === "wave" ? Math.sin(t * 10) * 0.35 : 0));
  // Talking: the head nods and the body leans in; yelling leans harder.
  u.headG.rotation.set(talk ? Math.sin(t * 9) * 0.06 + (loud ? -0.1 : 0) : Math.sin(t * 1.3 + phase) * 0.03, Math.sin(t * 0.9 + phase) * 0.12, Math.sin(t * 1.1 + phase) * 0.03);
  u.body.position.y = walking ? Math.abs(Math.sin(t * 7 + phase)) * 0.12 : Math.abs(Math.sin(t * 2.4 + phase)) * 0.04;
  u.body.rotation.x = talk ? (loud ? 0.12 : 0.04) : 0;
  const blink = (t + phase) % 3.4 < 0.1;
  const f = FACES.includes(face) ? face : "neutral";
  u.faceMat.map = u.faces[talk ? f + "_t" : f]; u.faceMat.needsUpdate = true;
  u.headG.children.find((c) => c.geometry?.type === "PlaneGeometry").scale.y = blink && !talk ? 0.9 : 1;
}

/* ---------- the camera director ----------
 * Each beat is cut into shots of 1.6 to 2.6 seconds, chosen from the beat's own text so a redo or a
 * still frame gets the same shot. Out on the avenue the narrator gets aerial, high crowd, wide, tracking,
 * front and low shots of Theo walking; a character's line gets close-ups, low angles and two-shots.
 * Indoors the same idea with the people standing still. */
scene.add(key.target);
const hashS = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function shotFor(b, lt, D, first) {
  const h = hashS(b.say || b.scene), len = 1.6 + (h % 5) * 0.25;
  const k = Math.floor(lt / len), local = lt - k * len;
  const narr = !b.who || b.who === "narr" || b.who === "coach";
  const outside = ["aerial", "cat", "wide", "track", "front", "crowd", "cat", "low", "track", "front"];
  const talkSh = ["close", "front", "low", "close", "two"];
  let type = (narr ? outside : talkSh)[(h >>> 3) % (narr ? outside.length : talkSh.length) + 0 ];
  type = (narr ? outside : talkSh)[((h >>> 3) + k * 3) % (narr ? outside.length : talkSh.length)];
  if (first && k === 0) type = "aerial";
  if (first && k === 1) type = "cat";
  if (!narr && type === "cat") type = "close";
  if (b.loud && k === 0) type = "low";
  return { type, local, len };
}
function catCamera(sh) {
  const c = CAT.position, u = sh.local / sh.len;
  return [V(c.x + 1.2, c.y + 2.25, c.z + 3.0 - 0.3 * u), V(c.x, c.y + 2.3, c.z)];
}
function cityCamera(sh, P, S, Q, t) {
  const u = sh.local / sh.len;
  switch (sh.type) {
    case "cat": return catCamera(sh);
    case "aerial": return [V(P.x - 20 + 8 * u, 48 - 4 * u, P.z + 13), V(P.x + 3, 0, P.z)];
    case "crowd": return [V(P.x + 4, 9, P.z + 11.5), V(P.x + 2, 2.4, P.z - 1)];
    case "wide": return [V(P.x + 1, 2.7, P.z + 10.8), V(P.x + 1.5, 2.8, P.z)];
    case "track": return [V(P.x - 0.5, 3.4, P.z + 6.8), V(P.x + 0.4, 3.0, P.z - 0.4)];
    case "front": return [V(P.x + 6.5 - 0.6 * u, 2.6, P.z + 1.6), V(P.x, 3.1, P.z - 0.4)];
    case "low": return [V(P.x + 3.4, 0.8, P.z + 2.4), V(S.x, 3.5, S.z)];
    case "close": return [V(S.x + 2.5, 3.35, S.z + 1.0), V(S.x, 3.3, S.z)];
    case "two": return [V(P.x + 5.2, 3.2, (P.z + Q.z) / 2 + 2.6), V(P.x, 3.0, (P.z + Q.z) / 2)];
  }
  return [V(P.x, 3.4, P.z + 7), V(P.x, 3, P.z)];
}
function roomCamera(sh, S, mid, duo, t) {
  const u = sh.local / sh.len;
  switch (sh.type) {
    case "cat": return catCamera(sh);
    case "aerial": case "crowd": return [V(mid.x - 2 + 2 * u, 8.5, mid.z + 9), V(mid.x, 2.2, mid.z)];
    case "wide": return [V(mid.x, 3.4, mid.z + (duo ? 9 : 7.5)), V(mid.x, 3.0, mid.z)];
    case "track": return [V(mid.x - 4 + 1.5 * u, 3.3, mid.z + 6.5), V(mid.x, 3.0, mid.z)];
    case "front": return [V(S.x + 0.6, 3.3, S.z + 5.4 - 0.4 * u), V(S.x, 3.15, S.z)];
    case "low": return [V(S.x + 1.2, 1.0, S.z + 3.6), V(S.x, 3.5, S.z)];
    case "close": return [V(S.x + 0.5, 3.35, S.z + 3.0), V(S.x, 3.3, S.z)];
    case "two": return [V(mid.x + 2.5, 3.3, mid.z + 6.5), V(mid.x, 3.0, mid.z)];
  }
  return [V(mid.x, 3.4, mid.z + 7), V(mid.x, 3, mid.z)];
}

/* ---------- Film look (29 Dec) ----------
 * The owner's reference reels: every part has one colour (fire orange, moonlit teal), glowing lights, floating
 * embers, snow or leaves, faces in close-up, slow push-ins and quick cuts. Here: a mood per episode (the
 * writer picks it) that tints the grade, the fog and the key light; bloom on bright things; particles that
 * are a function of the clock (so any frame renders alone); a vignette and fine grain. */
const MOOD = {
  ember: { lift: [0.06, 0.01, 0.0], gain: [1.18, 0.86, 0.62], sat: 1.15, fog: "#3a1406", key: "#ffb070", hemi: "#ff9a5c", parts: "ember" },
  moon: { lift: [0.0, 0.03, 0.06], gain: [0.72, 0.98, 1.12], sat: 0.95, fog: "#0b2230", key: "#9fd8ff", hemi: "#6fb6d6", parts: "dust" },
  dusk: { lift: [0.05, 0.0, 0.06], gain: [1.12, 0.86, 0.98], sat: 1.1, fog: "#2c1630", key: "#ffa47a", hemi: "#b27ad6", parts: "leaf" },
  dawn: { lift: [0.05, 0.04, 0.02], gain: [1.1, 1.02, 0.86], sat: 1.0, fog: "#d9c39a", key: "#ffe0a8", hemi: "#ffe6c2", parts: "dust" },
  gold: { lift: [0.05, 0.03, 0.0], gain: [1.14, 0.98, 0.72], sat: 1.08, fog: "#2a1a08", key: "#ffc46b", hemi: "#ffd08a", parts: "dust" },
  rain: { lift: [0.0, 0.02, 0.04], gain: [0.82, 0.92, 1.04], sat: 0.75, fog: "#1c252d", key: "#bcd4ea", hemi: "#8aa4b8", parts: "rain" },
  snow: { lift: [0.03, 0.04, 0.07], gain: [0.9, 0.98, 1.1], sat: 0.82, fog: "#c9d6e6", key: "#dfeaff", hemi: "#cfe0ff", parts: "snow" }
};
const M = FILM ? { ...(MOOD[window.EPISODE?.mood] || MOOD.moon) } : null;
// Oil: the seven moods become two palettes, candle (warm) and window (cool grey-green), over the same brown dark.
const COOL = ["moon", "rain", "snow"].includes(window.EPISODE?.mood || "moon");
if (OIL) Object.assign(M, COOL
  ? { lift: [0.022, 0.024, 0.02], gain: [0.98, 0.97, 0.86], sat: 0.5, fog: "#0d0f0d", key: "#f0e6cc", hemi: "#5d6a62" }
  : { lift: [0.032, 0.02, 0.01], gain: [1.04, 0.93, 0.74], sat: 0.6, fog: "#120c07", key: "#ffce8c", hemi: "#6b4a2c" });
let candle = null;
if (OIL) {
  candle = new THREE.SpotLight(M.key, 150, 26, 0.62, 0.95, 1.7);
  candle.castShadow = true; candle.shadow.mapSize.set(1024, 1024); candle.shadow.bias = -0.0006; candle.shadow.radius = 6;
  candle.shadow.camera.near = 1; candle.shadow.camera.far = 24;
  scene.add(candle); scene.add(candle.target); key.castShadow = false;
}
let composer = null, grade = null, PARTS = null;
if (FILM) {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  // Bloom works on a quarter-size image: it is a soft glow, and full size doubled the render time on SwiftShader.
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), OIL ? 0.32 : 0.55, 0.55, OIL ? 0.8 : 0.72));
  composer.addPass(new OutputPass());
  // Brush strokes: a Kuwahara filter (each pixel takes the calmest of its four neighbourhoods), which flattens
  // small detail into dabs and keeps the edges, the way oil paint does.
  if (OIL) composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / 1080, 1 / 1920) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 vUv;
      void quad(vec2 s, inout vec3 best, inout float low){ vec3 m = vec3(0.0), q = vec3(0.0);
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { vec3 c = texture2D(tDiffuse, vUv + vec2(float(i), float(j)) * 3.3 * s * px).rgb; m += c; q += c * c; }
        m /= 9.0; q = abs(q / 9.0 - m * m); float v = q.r + q.g + q.b; if (v < low) { low = v; best = m; } }
      void main(){ vec3 b = vec3(0.0); float low = 9.0;
        // Most of an oil frame is flat or black: where the pixel matches its four far neighbours there is nothing to brush.
        vec3 c0 = texture2D(tDiffuse, vUv).rgb, d = vec3(0.0);
        d = max(d, abs(texture2D(tDiffuse, vUv + 6.6 * px).rgb - c0)); d = max(d, abs(texture2D(tDiffuse, vUv - 6.6 * px).rgb - c0));
        d = max(d, abs(texture2D(tDiffuse, vUv + vec2(6.6, -6.6) * px).rgb - c0)); d = max(d, abs(texture2D(tDiffuse, vUv + vec2(-6.6, 6.6) * px).rgb - c0));
        if (d.r + d.g + d.b < 0.02) { gl_FragColor = vec4(c0, 1.0); return; }
        quad(vec2(1.0, 1.0), b, low); quad(vec2(-1.0, 1.0), b, low); quad(vec2(1.0, -1.0), b, low); quad(vec2(-1.0, -1.0), b, low);
        gl_FragColor = vec4(b, 1.0); }`
  }));
  grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, lift: { value: new THREE.Vector3(...M.lift) }, gain: { value: new THREE.Vector3(...M.gain) }, sat: { value: M.sat }, time: { value: 0 }, vig: { value: OIL ? 0.78 : 0.42 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 lift; uniform vec3 gain; uniform float sat; uniform float time; uniform float vig; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*7.0) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, sat);
        c = c * gain + lift * (1.0 - c);
        c = (c - 0.5) * 1.08 + 0.5;
        vec2 d = vUv - 0.5; d.x *= 0.62; c *= 1.0 - vig * smoothstep(0.18, 0.72, length(d));
        ${OIL ? `vec2 g = vUv * vec2(${W.toFixed(1)}, ${H.toFixed(1)});
        float weave = 0.5 * (sin(g.x * 2.09) + sin(g.y * 2.09));
        c *= 1.0 + 0.045 * weave;` : "c += (h(vUv * 900.0) - 0.5) * 0.012;"}
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`
  });
  composer.addPass(grade);
  // Particles around the camera's subject.
  const N = M.parts === "rain" ? 900 : 420;
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const seeds = Array.from({ length: N }, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 12543.123 % 1, Math.sin(i * 39.425) * 9875.31 % 1, Math.sin(i * 4.1) * 3141.59 % 1].map((v) => Math.abs(v)));
  const dot = tex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const col = { ember: "#ffb35c", dust: "#fff1d0", leaf: "#e08a3c", snow: "#ffffff", rain: "#b8d0e8" }[M.parts];
  const pm = new THREE.PointsMaterial({ map: dot, color: col, size: M.parts === "ember" ? 0.13 : M.parts === "snow" ? 0.11 : M.parts === "leaf" ? 0.16 : M.parts === "rain" ? 0.05 : 0.06,
    transparent: true, depthWrite: false, blending: M.parts === "leaf" || M.parts === "snow" ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: M.parts === "dust" ? 0.7 : 0.95, fog: false });
  PARTS = new THREE.Points(geo, pm); PARTS.frustumCulled = false; PARTS.userData.seeds = seeds; scene.add(PARTS);
}
function filmParticles(t, at) {
  if (!PARTS) return;
  const a = PARTS.geometry.attributes.position, sd = PARTS.userData.seeds, kind = M.parts, R = 9, Hh = 7;
  for (let i = 0; i < sd.length; i++) {
    const [u, v, w, q] = sd[i];
    let x = (u - 0.5) * 2 * R, z = (w - 0.5) * 2 * R, y;
    if (kind === "ember") { y = ((v * Hh + t * (0.5 + q * 0.7)) % Hh); x += Math.sin(t * 0.9 + q * 6) * 0.6; }
    else if (kind === "rain") { y = Hh - ((v * Hh + t * 14) % Hh); }
    else if (kind === "snow") { y = Hh - ((v * Hh + t * (0.35 + q * 0.3)) % Hh); x += Math.sin(t * 0.7 + q * 9) * 0.5; }
    else if (kind === "leaf") { y = Hh - ((v * Hh + t * (0.6 + q * 0.4)) % Hh); x += Math.sin(t * 1.3 + q * 7) * 0.9; z += Math.cos(t * 1.1 + q * 5) * 0.4; }
    else { y = (v * Hh + Math.sin(t * 0.3 + q * 8) * 0.4); x += Math.sin(t * 0.2 + q * 3) * 0.6; }
    a.setXYZ(i, at.x + x, y, at.z + z);
  }
  a.needsUpdate = true;
}
function filmLights() {
  if (!FILM) return;
  const blend = (c, to, k) => c.lerp(new THREE.Color(to), k);
  blend(key.color, M.key, 0.55); blend(hemi.color, M.hemi, 0.5);
  const fc = scene.fog.color.clone().lerp(new THREE.Color(M.fog), 0.6); scene.fog.color.copy(fc);
  if (scene.background?.isColor) scene.background.lerp(new THREE.Color(M.fog), 0.5);
  if (OIL) {
    scene.background = new THREE.Color(M.fog); scene.fog.color.set(M.fog);
    key.intensity = CITY.visible ? 0.5 : 0.22; hemi.intensity = CITY.visible ? 0.55 : 0.5; lamp.visible = activeSet === "room"; lamp.intensity = 3; rim.visible = false;
    wLights.forEach((l) => { l.userData.full ??= l.intensity; l.intensity = l.userData.full * 0.3; });   // the wedding lanterns glow, the candle lights the faces
  }
}
if (FILM) filmLights();
// Film camera: quicker cuts (the reference's median shot was 1.25 s), more close-ups and slow push-ins.
function filmShot(b, lt, first) {
  const h = hashS(b.say || b.scene), len = b.silent ? 1.7 + (h % 3) * 0.3 : 1.05 + (h % 5) * 0.12;
  const k = Math.floor(lt / len), local = lt - k * len;
  const narr = !b.who || b.who === "narr";
  const A = narr ? ["push", "wide", "close", "low", "ots", "push", "aerial", "track"] : ["close", "ots", "push", "close", "two"];
  let type = A[((h >>> 3) + k * 3) % A.length];
  if (b.silent) type = ["orbit", "push", "low", "aerial"][((h >>> 2) + k) % 4];
  if (first && k === 0) type = "push";
  if (b.loud && k === 0) type = "close";
  return { type, local, len };
}
function filmCamera(sh, P, S, Q, inCity, duo) {
  const u = sh.local / sh.len, e = 1 - Math.pow(1 - u, 2);
  const mid = V((P.x + Q.x) / 2, 0, (P.z + Q.z) / 2);
  // In the city the people face along +X; indoors they face +Z.
  const fwd = inCity ? V(1, 0, 0) : V(0, 0, 1), side = inCity ? V(0, 0, 1) : V(1, 0, 0);
  // On the avenue the lamp posts and trees stand at the kerb, so the camera stays in line with the walkers.
  const at = (o, f, s, y) => { if (inCity) s = Math.max(-0.4, Math.min(0.4, s)); return V(o.x + fwd.x * f + side.x * s, y, o.z + fwd.z * f + side.z * s); };
  switch (sh.type) {
    case "push": return [at(S, 7.0 - 2.2 * e, 0.8, 3.5), V(S.x, 3.0, S.z), 36 - 3 * e];
    case "close": return [at(S, 4.3 - 0.3 * e, 0.7, 3.4), V(S.x, 3.05, S.z), 32];
    case "ots": { const O = S === P ? Q : P; if (O === S) return [at(S, 5.0, 1.6, 3.6), V(S.x, 3.0, S.z), 34]; const dx = S.x - O.x, dz = S.z - O.z, L = Math.hypot(dx, dz) || 1;
      return [V(O.x - dx / L * 3.4 + dz / L * 1.9, 4.2, O.z - dz / L * 3.4 - dx / L * 1.9), V(S.x, 3.0, S.z), 34]; }
    case "low": return [at(S, 5.2, 1.4, 1.5 + 0.3 * e), V(S.x, 3.2, S.z), 38];
    case "wide": return [at(mid, 9.5 - 1.2 * e, 1.5, 3.0), V(mid.x, 2.8, mid.z), 38];
    case "two": return [at(mid, 5.8, 2.2, 3.2), V(mid.x, 3.0, mid.z), 36];
    case "track": return [at(mid, 6.5, -2.5 + 2.0 * u, 3.3), V(mid.x, 3.0, mid.z), 38];
    case "aerial": return [at(mid, 7 - 2 * u, 4, inCity ? 26 - 4 * u : 9), V(mid.x, 1.5, mid.z), 46];
    case "orbit": { const ang = -0.9 + 1.0 * u, r = 7.5; return [V(mid.x + Math.sin(ang) * r * (inCity ? 1 : 1), 3.1, mid.z + Math.cos(ang) * r), V(mid.x, 2.9, mid.z), 36]; }
  }
  return [at(mid, 7, 0, 3.4), V(mid.x, 3, mid.z), 40];
}

/* ---------- per-frame ---------- */
let current = null, firstSay = null;
window.World = {
  /** cast: who is on screen; b: the beat. */
  set(b, cast, setName) {
    current = { b, cast };
    // Dev isn't at the wedding: his lines cut back to the flat at home.
    useSet(["wedding", "palace"].includes(setName) ? (cast.includes("dev") ? "room" : setName) : SETS[setName] ? setName : "room");
    Object.values(PEOPLE).forEach((p) => (p.visible = false));
    const spots = cast.length === 2 ? [[-1.45, 0.35], [1.45, -0.35]] : [[0, 0]];
    cast.forEach((w, i) => { const p = PEOPLE[w]; p.visible = true; p.position.set(spots[i][0], 0, 0.6); p.rotation.y = spots[i][1]; });
  },
  frame(t, lt, D, B) {
    if (!current) return;
    const { b, cast } = current;
    if (firstSay === null) firstSay = b.say;
    const inCity = CITY.visible;
    const talking = t >= B.voice && t <= B.vend, mouthOpen = talking && Math.floor(t * 11) % 3 !== 0;
    if (inCity) {
      // Everyone on the avenue moves with the clock, so any frame can be drawn on its own.
      const x = walkX(t);
      cast.forEach((w, i) => { const p = PEOPLE[w]; p.position.set(x + (i ? -0.2 : 0), 0, i ? WALK_Z.b : WALK_Z.a); p.rotation.y = Math.PI / 2; });
      CITY.userData.cabs.forEach((c) => { const u = c.userData; let cx = u.x0 + u.dir * u.v * t; cx = ((cx + 160) % 320 + 320) % 320 - 160; c.position.set(cx, 0, u.lane); c.rotation.y = u.dir > 0 ? 0 : Math.PI; });
      CROWD.forEach((p) => { const u = p.userData; let cx = u.x0 + u.dir * u.v * t; let rel = ((cx - x + 60) % 120 + 120) % 120 - 60; if (u.lane < 0 && Math.abs(rel) < 1.6) rel = 1.6 * Math.sign(rel || 1); p.position.set(x + rel, 0, u.lane); p.rotation.y = u.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        u.legs.forEach((l, k) => (l.rotation.x = Math.sin(t * 6 * u.v + u.ph + k * Math.PI) * 0.5)); u.arms.forEach((a, k) => (a.rotation.x = Math.sin(t * 6 * u.v + u.ph + k * Math.PI + Math.PI) * 0.4)); });
      key.position.set(x + 8, 18, WALK_Z.a + 12); key.target.position.set(x + 2, 0, WALK_Z.a);
    } else { key.position.set(4, 9, 7); key.target.position.set(0, 0, 0); }
    cast.forEach((w, i) => {
      const me = b.who === w;
      const statFace = b.scene === "stat" ? ({ green: "smug", red: "shock", navy: "worried" }[b.bg || "navy"]) : null;
      const face = w === "theo" ? b.face || statFace || "neutral" : b.mface || (b.scene === "stat" ? "smug" : b.face) || "neutral";
      const ps = w === "theo" ? b.pose || "idle" : b.mpose || "idle";
      pose(PEOPLE[w], inCity && !(me && talking && ps !== "idle") ? (ps === "wave" || ps === "point" ? ps : "idle") : ps, face, me && mouthOpen, t, i * 1.7, me && B.loud, inCity);
    });
    // Boss sits on his crate near Theo: by the shop fronts on the avenue, beside the action indoors.
    if (inCity) { let cx = walkX(t - lt) + 5.5;
      // Keep the crate clear of the street trees (every 17 from -130) and the camera clear of lamp posts (every 13 from -140).
      for (let n = 0; n < 40; n++) { const tr = Math.abs(((cx + 130) % 17 + 17) % 17); const lp = Math.abs(((cx + 1.2 + 140) % 13 + 13) % 13);
        if (Math.min(tr, 17 - tr) > 2.2 && Math.min(lp, 13 - lp) > 1.3) break; cx += 0.5; }
      CAT.position.set(cx, 0, -8.7); }
    else { const sp = CAT_SPOT[activeSet] || CAT_SPOT.room; CAT.position.set(sp[0], 0, sp[1]); }
    CAT.lookAt(camera.position.x, 0, camera.position.z);
    { const cu = CAT.userData, narrTalk = talking && (!b.who || b.who === "narr" || b.who === "coach");
      cu.jaw.rotation.x = narrTalk ? 0.15 + 0.35 * Math.abs(Math.sin(t * 13)) : 0;
      cu.head.rotation.set(narrTalk ? Math.sin(t * 7) * 0.05 : 0, Math.sin(t * 0.8) * 0.15, Math.sin(t * 1.1) * 0.05);
      cu.tail.forEach((sg, k) => { sg.rotation.x = k ? -0.35 : -0.9; sg.rotation.z = Math.sin(t * 2.2 - k * 0.5) * 0.25; });
      const blink = t % 3.7 < 0.12; cu.eyes.forEach((e) => (e.scale.y = blink ? 0.1 : 1)); }
    if (FILM) {
      const P = cast.length ? PEOPLE[cast[0]].position : V(0, 0, 0);
      const Q = cast.length > 1 ? PEOPLE[cast[1]].position : P;
      const S = cast.includes(b.who) ? PEOPLE[b.who].position : P;
      const sh = filmShot(b, lt, b.say === firstSay);
      const [pos, target, fov] = filmCamera(sh, P, S, Q, inCity, cast.length === 2);
      // Boss stays in the world but does not narrate: his jaw is still.
      CAT.userData.jaw.rotation.x = 0;
      camera.fov = fov; camera.updateProjectionMatrix();
      camera.position.copy(pos); camera.lookAt(target);
      if (OIL) {
        // The light stands high to one side of whoever is being watched, as in the painting, and flickers a little.
        const o = sh.type === "aerial" || sh.type === "wide" ? V((P.x + Q.x) / 2, 0, (P.z + Q.z) / 2) : S;
        candle.position.set(o.x + (inCity ? 2.1 : -4.6), 5.6, o.z + (inCity ? 4.7 : 2.6)); candle.target.position.set(o.x, 2.6, o.z); candle.target.updateMatrixWorld();
        candle.intensity = (inCity ? 56 : 92) * (1 + 0.035 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 17.1));
      }
      // Close shots: the fog closes in, so the background falls away like a shallow depth of field.
      const close = ["close", "push", "ots"].includes(sh.type);
      const baseNear = inCity ? 70 : activeSet === "palace" ? 40 : 18, baseFar = inCity ? 260 : activeSet === "palace" ? 90 : 34;
      scene.fog.near = close ? Math.min(baseNear, 6) : baseNear; scene.fog.far = close ? Math.min(baseFar, inCity ? 40 : 22) : baseFar;
      filmParticles(t, target);
      grade.uniforms.time.value = t;
      composer.render();
      return;
    }
    const sh = shotFor(b, lt, D, b.say === firstSay);
    const P = cast.length ? PEOPLE[cast[0]].position : V(0, 0, 0);
    const Q = cast.length > 1 ? PEOPLE[cast[1]].position : P;
    const S = cast.includes(b.who) ? PEOPLE[b.who].position : P;
    let pos, target;
    if (inCity) [pos, target] = cityCamera(sh, P, S, Q, t);
    else { const mid = V((P.x + Q.x) / 2, 0, (P.z + Q.z) / 2); [pos, target] = roomCamera(sh, S, mid, cast.length === 2, t); }
    let fov = sh.type === "aerial" ? 50 : sh.type === "close" ? 34 : 40;
    if (B.loud) fov -= 4 * Math.min(1, lt / 0.4);
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.copy(pos); camera.lookAt(target);
    CAT.lookAt(camera.position.x, 0, camera.position.z);
    renderer.render(scene, camera);
  }
};
window.dispatchEvent(new Event("world-ready"));
