/*
 * The 3D world for Fix Theo (25 Nov, owner: "use 3D or Roblox style rendering to make them less
 * 2D looking and not like cartoons"). Blocky plastic figures in the style of an online block
 * game (original characters, no game's assets), a lit bedroom with real shadows, and a camera
 * that cuts to whoever is talking. kit.js still draws the cards, captions and HUD on top; this
 * module only draws the people and the room. Exposes window.World once ready.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const W = 1080, H = 1920;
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
  g.add(plane(sign("CELL CITY", "#1f6feb", "#ffffff"), 4.2, 1.0, 0, 6.6, -3.95));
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
const PLACES = { cafe: cafe(), store: store(), street: street(), grocery: grocery(), gym: gym(), park: park() };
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
  street: { bg: "#0f1830", hemi: ["#8aa0d8", "#2a2430", 0.55], key: "#c9d6ff", rim: true, warm: true, keyI: 1.2 },
  grocery: { bg: "#e6efe8", hemi: ["#f6fbff", "#cfe3d4", 1.2], key: "#ffffff", rim: false },
  gym: { bg: "#15171c", hemi: ["#d6e0ff", "#202228", 0.7], key: "#e8eeff", rim: true },
  palace: { bg: "#0a1230", hemi: ["#ffd9b0", "#2a1a30", 0.7], key: "#ffe0b8", rim: false, keyI: 1.4, wl: true },
  park: { bg: "#9fd3f2", hemi: ["#e8f6ff", "#5c9e4a", 1.0], key: "#fff6dc", rim: false, keyI: 2.8 }
};

/* ---------- people ---------- */
const LOOK = {
  theo: { skin: "#c68863", top: "#2a9d68", topD: "#1f7a50", leg: "#3f5d8f", shoe: "#f4f1ea", hair: "#23202b" },
  dev: { skin: "#8a5a3c", top: "#ee7a2f", topD: "#c45f1c", leg: "#6c7080", shoe: "#24242c", hair: "#141217" },
  maya: { skin: "#e2b08a", top: "#e0a526", topD: "#b98318", leg: "#2b2a33", shoe: "#f4f1ea", hair: "#3b2418" }
};
// Faces painted on the head, one texture per expression, plus a talking (open-mouth) version.
function faceTex(face, talk, who) {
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

function makePerson(who) {
  const L = LOOK[who], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = { skin: mat(L.skin), top: mat(L.top), topD: mat(L.topD), leg: mat(L.leg), shoe: mat(L.shoe), hair: mat(L.hair, { roughness: 0.8 }) };
  // Legs and shoes
  const legs = [-0.27, 0.27].map((x) => { const pivot = new THREE.Group(); pivot.position.set(x, 1.55, 0); const leg = box(0.5, 1.45, 0.55, m.leg); leg.position.y = -0.72; pivot.add(leg);
    const shoe = box(0.54, 0.22, 0.68, m.shoe, 0.08); shoe.position.set(0, -1.44, 0.06); pivot.add(shoe); body.add(pivot); return pivot; });
  // Torso
  const torso = box(1.12, 1.25, 0.6, m.top, 0.1); torso.position.y = 2.18; body.add(torso);
  if (who === "theo") { const pocket = box(0.7, 0.32, 0.05, m.topD, 0.04); pocket.position.set(0, 1.86, 0.31); body.add(pocket); const hood = box(0.9, 0.3, 0.35, m.topD, 0.12); hood.position.set(0, 2.82, -0.26); body.add(hood);
    [-0.14, 0.14].forEach((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), mat("#f4f1ea")); s.position.set(x, 2.55, 0.32); body.add(s); }); }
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
  ROOM.visible = name === "room" || !SETS[name]; WEDDING.visible = w; PALACE.visible = name === "palace";
  Object.entries(PLACES).forEach(([k, g]) => (g.visible = k === name));
  scene.background = new THREE.Color(S.bg); scene.fog.color.set(S.bg);
  hemi.color.set(S.hemi[0]); hemi.groundColor.set(S.hemi[1]); hemi.intensity = S.hemi[2];
  key.color.set(S.key); key.intensity = S.keyI || (w ? 1.5 : 2.2); rim.visible = S.rim; lamp.visible = name === "room" || !!S.warm;
  wLights.forEach((l) => (l.visible = w || !!S.wl)); dress(w || name === "palace");
  scene.fog.near = name === "palace" ? 40 : 18; scene.fog.far = name === "palace" ? 90 : 34;
}

/* ---------- poses ---------- */
const POSE = {
  idle: { L: [0.08, 0, 0], R: [0.08, 0, 0] },
  wave: { L: [0.08, 0, 0], R: [0, 0, -2.6] },
  shrug: { L: [-0.15, 0, 0.62], R: [-0.15, 0, -0.62] },
  point: { L: [0.08, 0, 0], R: [-1.45, 0, -0.15] }
};
function pose(p, name, face, talk, t, phase, loud) {
  const u = p.userData, P = POSE[name] || POSE.idle;
  const sway = Math.sin(t * 2.2 + phase) * 0.04;
  u.arms[0].rotation.set(P.L[0] + sway, P.L[1], P.L[2] + (name === "shrug" ? Math.sin(t * 6) * 0.05 : 0));
  u.arms[1].rotation.set(P.R[0] - sway, P.R[1], P.R[2] + (name === "wave" ? Math.sin(t * 10) * 0.35 : 0));
  // Talking: the head nods and the body leans in; yelling leans harder.
  u.headG.rotation.set(talk ? Math.sin(t * 9) * 0.06 + (loud ? -0.1 : 0) : Math.sin(t * 1.3 + phase) * 0.03, Math.sin(t * 0.9 + phase) * 0.12, Math.sin(t * 1.1 + phase) * 0.03);
  u.body.position.y = Math.abs(Math.sin(t * 2.4 + phase)) * 0.04;
  u.body.rotation.x = talk ? (loud ? 0.12 : 0.04) : 0;
  const blink = (t + phase) % 3.4 < 0.1;
  const f = FACES.includes(face) ? face : "neutral";
  u.faceMat.map = u.faces[talk ? f + "_t" : f]; u.faceMat.needsUpdate = true;
  u.headG.children.find((c) => c.geometry?.type === "PlaneGeometry").scale.y = blink && !talk ? 0.9 : 1;
}

/* ---------- per-frame ---------- */
let current = null;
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
    const talking = t >= B.voice && t <= B.vend, mouthOpen = talking && Math.floor(t * 11) % 3 !== 0;
    cast.forEach((w, i) => {
      const me = b.who === w;
      const statFace = b.scene === "stat" ? ({ green: "smug", red: "shock", navy: "worried" }[b.bg || "navy"]) : null;
      const face = w === "theo" ? b.face || statFace || "neutral" : b.mface || (b.scene === "stat" ? "smug" : b.face) || "neutral";
      const ps = w === "theo" ? b.pose || "idle" : b.mpose || "idle";
      pose(PEOPLE[w], ps, face, me && mouthOpen, t, i * 1.7, me && B.loud);
    });
    // Camera (4 Dec, viewers found the shaking and tilted angles hard to watch): steady, eye-level,
    // nearly straight on. A slow gentle push-in on the speaker; a yell gets a soft, quick lean-in, no shake.
    const k = cast.indexOf(b.who), duo = cast.length === 2;
    const target = new THREE.Vector3(), pos = new THREE.Vector3();
    const push = Math.min(1, lt / Math.max(D, 0.001));
    if (k >= 0) {
      const p = PEOPLE[b.who].position, side = duo ? (k ? -1 : 1) : 0;
      target.set(p.x, 3.15, p.z); pos.set(p.x + side * 0.45, 3.3, p.z + 5.8 - 0.25 * push);
    } else if (cast.length) {
      const p = PEOPLE[cast[0]].position;
      target.set(duo ? 0 : p.x, 3.0, p.z); pos.set(duo ? 0 : p.x, 3.4, p.z + (duo ? 8.4 : 7.0) - 0.3 * push);
    } else { target.set(0, 3, 0); pos.set(0, 3.6, 9); }
    let fov = 38;
    if (B.loud) fov -= 3 * Math.min(1, lt / 0.4);
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.copy(pos); camera.lookAt(target);
    renderer.render(scene, camera);
  }
};
window.dispatchEvent(new Event("world-ready"));
