/**
 * The drawings for the true stories: one pure function that returns an SVG string, used by the web pages,
 * the link previews and the film (scripts/stories/film.mjs). Flat shapes, one light direction. The picture is
 * 1200x700 and is cropped to the middle on phones and in films, so everything that matters sits between
 * x 250 and 950. Moving parts use the CSS classes .bob .drift .snowf (see app/(site)/site.css), which the
 * film steps through frame by frame.
 */
const WOOD = "#5b3420";
let uid = 0;

function ship(full, night, dark) {
  const hull = dark ? "#2a2430" : "#fff", shade = dark ? "#17131c" : "#b9cbd1", sail = dark ? "#efe0c8" : "#fff", sailS = dark ? "#cdb898" : "#d5e3e6";
  const mast = (x, top, w) => {
    let o = `<path d="M${x} 545V${top}" stroke="${WOOD}" stroke-width="9"/>`;
    for (let i = 0; i < 4; i++) {
      const y = top + 22 + i * 62, h = w * (0.55 + i * 0.15);
      o += `<path d="M${x - h} ${y}H${x + h}" stroke="${WOOD}" stroke-width="6"/>`;
      o += full
        ? `<path d="M${x - h + 4} ${y + 3}H${x + h - 4}Q${x + h + 16} ${y + 30} ${x + h + 3} ${y + 54}Q${x} ${y + 42} ${x - h - 3} ${y + 54}Q${x - h + 14} ${y + 28} ${x - h + 4} ${y + 3}Z" fill="${sail}"/><path d="M${x + h * 0.35} ${y + 3}H${x + h - 4}Q${x + h + 16} ${y + 30} ${x + h + 3} ${y + 54}Q${x + h * 0.6} ${y + 46} ${x + h * 0.35} ${y + 45}Z" fill="${sailS}"/>`
        : `<path d="M${x - h + 4} ${y + 3}H${x + h - 4}Q${x + h * 0.5} ${y + 19} ${x} ${y + 12}Q${x - h * 0.5} ${y + 19} ${x - h + 4} ${y + 3}Z" fill="${sail}"/>`;
    }
    return o;
  };
  const lit = night ? "#ffe05c" : dark ? "#8b2f2f" : "#07404d";
  const ports = [450, 500, 550, 600, 650, 700, 750, 800].map((x) => dark ? `<path d="M${x - 9} 546h18v14h-18Z" fill="${lit}"/>` : `<circle cx="${x}" cy="552" r="7" fill="${lit}"/>`).join("");
  return `${mast(505, 205, 78)}${mast(645, 165, 88)}${mast(775, 215, 72)}<g stroke="${WOOD}" stroke-width="2" fill="none"><path d="M505 205L395 520M505 205L645 330M645 165L505 400M645 165L775 380M775 215L925 480M775 215L960 462"/></g><path d="M880 505L985 455" stroke="${WOOD}" stroke-width="10"/><path d="M378 505Q640 545 925 490Q900 585 845 607H430Q388 580 378 505Z" fill="${hull}"/><path d="M396 560Q640 590 892 552Q872 595 845 607H430Q408 592 396 560Z" fill="${shade}"/><path d="M380 522Q640 562 918 508" stroke="#c99a3b" stroke-width="6" fill="none"/>${ports}`;
}
const argFlag = `<path d="M392 505V440" stroke="${WOOD}" stroke-width="5"/><path d="M392 440h-52v36h52Z" fill="#74acdf"/><path d="M392 452h-52v12h52Z" fill="#fff"/>`;
const theo = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M4 92h17v38H4ZM27 92h17v38H27Z" fill="#26457c"/><path d="M0 46h48v48H0Z" fill="#1f8a4c"/><path d="M32 46h16v48H32Z" fill="#176b3a"/><path d="M-12 48h11v40h-11ZM49 48h11v40H49Z" fill="#1f8a4c"/><path d="M6 6h36v38H6Z" fill="#c98757"/><path d="M4 12Q0-8 14-6Q24-16 34-6Q48-6 44 14L38 10H8Z" fill="#2b1a14"/><circle cx="18" cy="24" r="3.4"/><circle cx="32" cy="24" r="3.4"/><path d="M20 35h10" stroke="#5b2a1c" stroke-width="3"/><path d="M42 66h30v36H42Z" fill="#fff"/><path d="M48 76h18M48 84h18M48 92h11" stroke="#07404d" stroke-width="3"/></g>`;

const court = (shut) => {
  const cols = [420, 500, 580, 740, 820, 900].map((x) => `<path d="M${x - 17} 320h34v210h-34Z" fill="#fff"/><path d="M${x + 5} 320h12v210h-12Z" fill="#cfdde0"/><path d="M${x - 24} 306h48v16h-48ZM${x - 24} 526h48v14h-48Z" fill="#e4edef"/>`).join("");
  return `<path d="M370 306h580v236H370Z" fill="#8fb0b8"/>${cols}<path d="M620 372h80v170h-80Z" fill="${shut ? "#7a2f2a" : "#1d3a42"}"/>${shut ? `<path d="M602 420l116 26v18l-116-26ZM602 500l116-26v-18l-116 26Z" fill="#b98a55"/><path d="M618 340h84v34h-84Z" fill="#fff"/><text x="660" y="365" text-anchor="middle" font-family="Barlow Condensed,Arial,sans-serif" font-weight="700" font-size="25" fill="#7a2f2a">CLOSED</text>` : ""}<path d="M346 306L660 184L974 306Z" fill="#fff"/><path d="M424 294L660 204L896 294Z" fill="#d5e3e6"/><path d="M346 300h628v16H346ZM350 540h620v18H350ZM326 558h668v18H326ZM300 576h720v20H300Z" fill="#f4f8f9"/><path d="M350 554h620v5H350ZM326 572h668v5H326Z" fill="#b9cbd1"/>`;
};
const bank = `<path d="M430 270h460v300H430Z" fill="#f3e4cf"/><path d="M760 270h130v300H760Z" fill="#dcc6a8"/><path d="M412 244h496v32H412Z" fill="#8b3f34"/><path d="M412 268h496v8H412Z" fill="#6e2f27"/><path d="M540 296h240v52H540Z" fill="#07404d"/><text x="660" y="335" text-anchor="middle" font-family="Barlow Condensed,Arial,sans-serif" font-weight="700" font-size="40" fill="#fff">BANK</text>${[470, 800].map((x) => `<path d="M${x} 384h64v90h-64Z" fill="#3a6f7a"/><path d="M${x + 29} 384h6v90h-6ZM${x} 426h64v6h-64Z" fill="#f3e4cf"/>`).join("")}<path d="M612 392h96v178h-96Z" fill="#5b3420"/><path d="M658 392h4v178h-4Z" fill="#3f2315"/><circle cx="648" cy="486" r="5" fill="#ffe05c"/><circle cx="672" cy="486" r="5" fill="#ffe05c"/>`;
const paper = (t) => `<g transform="rotate(-4 640 350)"><path d="M446 146h420v440H446Z" fill="#00000030"/><path d="M430 130h420v440H430Z" fill="#fffaf0"/><path d="M450 150h380v400H450Z" fill="none" stroke="#c99a3b" stroke-width="6"/><path d="M462 162h356v376H462Z" fill="none" stroke="#c99a3b" stroke-width="2"/><text x="640" y="262" text-anchor="middle" font-family="Barlow Condensed,Arial,sans-serif" font-weight="700" font-size="${t.length > 7 ? 60 : t.length > 5 ? 76 : 92}" fill="#0b2329">${t}</text><path d="M500 306h280M500 338h280M500 370h280M500 402h180" stroke="#9fb0b5" stroke-width="8"/><circle cx="745" cy="468" r="44" fill="#d9482c"/><circle cx="745" cy="468" r="31" fill="none" stroke="#fff" stroke-width="4"/><path d="M500 490q30-34 50 0t60-12" stroke="#0b2329" stroke-width="5" fill="none"/></g>`;
/** Two piles of coins to scale by height, with their labels. */
function stacks(a, b, la, lb) {
  const max = Math.max(a, b), H = 330, pile = (x, v, label) => {
    const n = Math.max(1, Math.round((v / max) * 15)), h = H / 15;
    let o = "";
    for (let i = 0; i < n; i++) { const y = 560 - (i + 1) * h; o += `<path d="M${x - 74} ${y + 9}v${h - 4}a74 13 0 0 0 148 0v-${h - 4}Z" fill="#d99a1c"/><ellipse cx="${x}" cy="${y + 9}" rx="74" ry="13" fill="#ffd34d"/><ellipse cx="${x}" cy="${y + 9}" rx="54" ry="8" fill="none" stroke="#d99a1c" stroke-width="3"/>`; }
    const [m, ...r] = label.split(" ");
    return o + `<text x="${x}" y="${560 - n * h - 48}" text-anchor="middle" font-family="Barlow Condensed,Arial,sans-serif" font-weight="700" font-size="52" fill="#0b2329">${m}</text><text x="${x}" y="${560 - n * h - 18}" text-anchor="middle" font-family="Barlow,Arial,sans-serif" font-weight="600" font-size="23" fill="#0b2329">${r.join(" ")}</text>`;
  };
  return pile(560, a, la) + pile(800, b, lb);
}
const palm = (x, y, k, c = "#0c5a44") => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0Q-14-90 12-180" stroke="#6b4a2c" stroke-width="16" fill="none"/>${[-150, -115, -70, -30, 5, 200].map((a) => `<path d="M12-180q50-40 108-6q-60-8-108 14Z" transform="rotate(${a} 12 -180)" fill="${c}"/>`).join("")}</g>`;
const jungle = `<path d="M330 560Q360 330 470 350Q520 230 640 290Q740 200 830 300Q960 280 1010 400Q1100 380 1200 460V560Z" fill="#0f7a5c"/><path d="M400 560Q440 430 560 440Q650 360 760 430Q880 380 960 470Q1080 460 1200 520V560Z" fill="#0b5f49"/>${palm(520, 566, 1.35)}${palm(700, 570, 1.7, "#0a4f3c")}${palm(860, 566, 1.3)}${palm(1010, 566, 1.5, "#0a4f3c")}`;
const beach = `<path d="M0 556Q260 540 420 566T800 584Q1000 596 1200 566V640Q900 660 640 636T0 650Z" fill="#f2d08a"/><path d="M0 640Q300 622 640 636T1200 632V652Q900 668 640 646T0 660Z" fill="#d9ae62"/>`;
const hills = `<path d="M300 560Q420 380 560 420Q660 280 780 400Q900 330 1010 450Q1110 420 1200 500V560Z" fill="#2f8f63"/><path d="M420 560Q540 460 660 490Q800 420 940 510Q1080 490 1200 540V560Z" fill="#247550"/>${palm(900, 566, 1)}${palm(480, 566, 0.9)}`;
const field = `<g fill="#7f3b1d">${[600, 624, 652, 684].map((y, i) => `<path d="M0 ${y}h1200v${6 + i * 2}H0Z"/>`).join("")}</g><g fill="#6f8f2d">${Array.from({ length: 19 }, (_, i) => `<path d="M${40 + i * 62} 566q-10-22-2-34q6 12 4 34q8-20 18-24q-2 16-14 26Z"/>`).join("")}</g>`;
const tractor = `<g transform="translate(60 0)"><path d="M470 420h230v90H470Z" fill="#d9372c"/><path d="M470 480h230v30H470Z" fill="#a92820"/><path d="M640 300h140v130H640Z" fill="none" stroke="#a92820" stroke-width="14"/><path d="M626 286h170v18H626Z" fill="#d9372c"/><path d="M640 420h150v90H640Z" fill="#d9372c"/><path d="M510 420v-78h14v78Z" fill="#2a2430"/><path d="M484 440h54M484 456h54" stroke="#ffe05c" stroke-width="6"/><circle cx="740" cy="506" r="78" fill="#2a2430"/><circle cx="740" cy="506" r="42" fill="#ffd34d"/><circle cx="740" cy="506" r="12" fill="#2a2430"/><circle cx="512" cy="536" r="46" fill="#2a2430"/><circle cx="512" cy="536" r="23" fill="#ffd34d"/></g>`;
const houses = `<path d="M330 560Q520 420 760 440T1200 400V560Z" fill="#5f7f8c"/>${[["#d9372c", 400, 420], ["#ffd34d", 492, 396], ["#1f8a4c", 584, 408], ["#ff8fa3", 676, 384], ["#26457c", 768, 400], ["#f2a62c", 860, 378], ["#fff", 952, 392], ["#8b3f34", 1044, 372]].map(([c, x, y]) => `<path d="M${x} ${y}h84v${566 - y}h-84Z" fill="${c}"/><path d="M${x + 62} ${y}h22v${566 - y}h-22Z" fill="#00000022"/><path d="M${x - 5} ${y}l47-40l47 40Z" fill="#33434b"/><path d="M${x + 14} ${y + 26}h20v28h-20ZM${x + 46} ${y + 26}h16v28h-16Z" fill="#fff8d8"/><path d="M${x + 28} ${y + 84}h24v${482 - y}h-24Z" fill="#33434b"/>`).join("")}`;
const palace = `<path d="M390 566Q420 470 520 452H900Q1010 470 1040 566Z" fill="#8c6b58"/><path d="M700 452H900Q1010 470 1040 566H760Z" fill="#6f5344"/><path d="M500 320h400v136H500Z" fill="#fff1dc"/><path d="M780 320h120v136H780Z" fill="#e6cfae"/><path d="M480 250h84v206h-84ZM836 250h84v206h-84Z" fill="#ffe3c0"/><path d="M536 250h28v206h-28ZM892 250h28v206h-28Z" fill="#e6cfae"/>${[480, 508, 536, 836, 864, 892].map((x) => `<path d="M${x} 232h18v20h-18Z" fill="#ffe3c0"/>`).join("")}<path d="M660 220h80v236h-80Z" fill="#fff1dc"/><path d="M652 220l48-50l48 50Z" fill="#c23a4b"/><path d="M700 170v-46" stroke="${WOOD}" stroke-width="5"/><path d="M700 124h54v17h-54Z" fill="#d9372c"/><path d="M700 141h54v17h-54Z" fill="#fff"/>${[586, 622, 766, 802].map((x) => `<path d="M${x} 456v-62a13 13 0 0 1 26 0v62Z" fill="#8c6b58"/>`).join("")}<path d="M682 456v-70a18 18 0 0 1 36 0v70Z" fill="#5b3420"/>`;
const crane = (c) => `<g fill="${c}" opacity=".75"><path d="M0 560V440h70v-50h60v50h90v120ZM960 560V455h240v105Z"/><path d="M80 390V215h12l160 34v9L104 232v158ZM1010 455V250h14l130 32v9l-126-22v186Z"/></g>`;
const snow = `<g class="snowf" fill="#fff">${Array.from({ length: 70 }, (_, i) => `<circle cx="${Math.round(Math.abs(Math.sin(i * 12.9)) * 1200)}" cy="${Math.round(Math.abs(Math.sin(i * 78.2 + 1)) * 700)}" r="${2.5 + (i % 4)}"/>`).join("")}</g>`;

export function scene(s, { still = false } = {}) {
  const id = "g" + ++uid, P = s.p.map((x) => x.split(":")), has = (k) => P.some((x) => x[0] === k), night = has("moon");
  const base = s.sea || s.ground;
  let back = "", mid = "", front = "";
  for (const [k, ...a] of P) {
    if (k === "sun") back += `<circle cx="835" cy="${s.sea ? 395 : 300}" r="112" fill="#ffe05c"/>`;
    if (k === "moon") back += `<circle cx="850" cy="140" r="46" fill="#f4f1df"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 211) % 1200}" cy="${(i * 67) % 330}" r="${1.5 + (i % 3) * 0.8}" fill="#fff" opacity=".7"/>`).join("")}`;
    if (k === "crane") back += crane(night ? "#2b2450" : "#d9482c");
    if (k === "jungle") back += jungle;
    if (k === "hills") back += hills;
    if (k === "houses") back += houses;
    if (k === "palace") back += palace;
    if (k === "ship" || k === "shipfull") mid += `<g class="bob">${ship(k === "shipfull", night)}${has("crane") || has("chain") ? argFlag : ""}</g>`;
    if (k === "warships") mid += `<g transform="translate(560 262) scale(.42)" opacity=".9"><g class="bob">${ship(true, night, true)}</g></g><g transform="translate(300 172) scale(.66)"><g class="bob">${ship(true, night, true)}</g></g>`;
    if (k === "court") mid += court(false);
    if (k === "courtshut") mid += court(true);
    if (k === "bank") mid += bank;
    if (k === "paper") mid += paper(a[0]);
    if (k === "stacks") mid += stacks(Number(a[0]), Number(a[1]), a[2], a[3]);
    if (k === "field") mid += field;
    if (k === "tractor") mid += tractor;
    if (k === "beach") front += beach;
    if (k === "dock") front += `<path d="M0 572H352V700H0Z" fill="#42363a"/><path d="M0 572H352V590H0Z" fill="#8d7b78"/>`;
    if (k === "chain") front += `<path d="M330 566Q360 610 398 545" fill="none" stroke="#111" stroke-width="13" stroke-dasharray="15 6"/><path d="M314 572v-26h32v26Z" fill="#111"/>`;
    if (k === "snow") front += snow;
  }
  if (has("theo")) front += theo(290, s.ground ? 452 : has("beach") ? 446 : 442, 1);
  const water = s.sea ? `<path d="M0 548Q300 536 600 548T1200 546V700H0Z" fill="${s.sea}"/>` : `<path d="M0 566H1200V700H0Z" fill="${s.ground}"/>`;
  const waterFront = s.sea ? `<path d="M0 606Q200 594 420 606T860 604T1200 606V700H0Z" fill="${s.sea}"/><g class="drift" stroke="#fff" opacity=".28" stroke-width="4" stroke-linecap="round"><path d="M470 664h120M660 676h170M900 660h90M560 688h80"/></g>` : "";
  return `<svg class="${still ? "still" : ""}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700" width="1200" height="700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${s.sky[0]}"/><stop offset=".85" stop-color="${s.sky[1]}"/></linearGradient></defs><rect width="1200" height="700" fill="url(#${id})"/>${back}${water}${mid}${waterFront}${front}</svg>`;
}
