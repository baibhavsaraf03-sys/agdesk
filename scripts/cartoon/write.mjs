/**
 * Writes the next "Fix Theo" episode (18 Nov).
 *
 * Code builds the parts that must be right: the opening, the vote result
 * (real comment counts when there are any, otherwise "Theo went with"), the
 * money status, the next vote and the end card. The free AI (Gemini, then
 * Groq) writes only the middle: three to five beats acting out the engine's
 * facts, with a little roasting. Every figure it uses must come from those
 * facts; anything else and the beats are rejected and written again, and if
 * that fails too a plain middle is built from the facts, so an episode always
 * comes out.
 *
 * Coach mode (25 Nov, owner: "insane hooks", "Theo talking to another person", "some yelling",
 * "Theo LARPs being broke because he believes he's broke"): no narrator. An off-screen coach
 * yells at Theo, Theo argues back, and his roommate Dev piles on. Every beat has `who`
 * (coach, theo, dev, maya) and may be `loud`. The first beat is always the coach yelling the
 * day's most damning figure at him, written by code.
 */
import { advance, money, ACTIONS, startSeason2, s2Intro, startSeason3, s3Intro, leftover } from "./theo.mjs";
import { NOTES, DESK, PLOT } from "./story.mjs";
import { PLAN_ARCS, PLAN_FROM } from "./season3-plan.mjs";
import { HAND } from "./plan/hand.mjs";
import { firstPerson as fp, mendI } from "./first-person.mjs";
import { universeBrief, plotFor, PLACE_SETS, WEDDING, WEDDING_NUMS } from "./universe.mjs";
import { geminiJson, groqJson, GEMINI_FEED_MODEL, GROQ_FEED_MODELS } from "../../lib/providers.mjs";

const FACES = ["neutral", "happy", "shock", "sad", "smug", "worried"];
const POSES = ["idle", "wave", "shrug", "point"];
const SCENES = ["room", "dev", "stat", "bank", "receipt", "couple", "maya"];
const WHO = ["coach", "theo", "dev", "maya"];
const AD = /\b(ledge ?desk|ledgedesk|download|sign ?up|link in (my )?bio|app store|google play|subscribe|use code|promo)\b/i;

const SCHEMA = {
  type: "object",
  properties: {
    beats: {
      type: "array",
      items: {
        type: "object",
        properties: {
          who: { type: "string", enum: WHO, description: "Who says this line: coach (off screen, talks TO Theo as 'you'), theo, dev (roommate), maya." },
          loud: { type: "boolean", description: "true when the line is yelled. At most 2 yelled lines." },
          scene: { type: "string", enum: SCENES, description: "room = Theo alone; dev = Theo and Dev; couple = Theo and Maya; maya = Maya alone; stat/bank/receipt = picture cards." },
          say: { type: "string", description: "One spoken line, under 14 words, in the speaker's own voice. Figures in digits ($55, 16 months, 24.9%)." },
          cap: { type: "string", description: "2 or 3 very short UPPERCASE chunks split by ' / ', one key word wrapped in *stars*. Example: 'HE SAVES / *$55* A MONTH'." },
          face: { type: "string", enum: FACES },
          pose: { type: "string", enum: POSES },
          mface: { type: "string", enum: FACES, description: "dev, couple or maya scenes: the other character's face" },
          mpose: { type: "string", enum: POSES, description: "dev, couple or maya scenes: the other character's pose" },
          stamp: { type: "string", description: "Optional red stamp for a roast, 2 or 3 words, UPPERCASE, or empty. At most 2 in the whole episode, and it must fit what that beat says (never STILL BROKE on good news)." },
          big: { type: "string", description: "stat scene: ONE figure from the facts, at most 9 characters, e.g. '$55/MO' or '101 MO'. Never a sentence or a comparison." },
          small: { type: "string", description: "stat scene: a short UPPERCASE label, at most 22 characters." },
          bg: { type: "string", enum: ["red", "navy", "green"] },
          balance: { type: "string", description: "bank scene: the balance shown, e.g. '$90.00'." },
          lines: { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] } }
        },
        required: ["scene", "say", "cap"]
      }
    },
    caption: { type: "string", description: "Instagram caption: 2 to 4 short sentences about today's money lesson, then 'Comment A or B for tomorrow.' No hashtags, no emoji." },
    hashtags: { type: "array", items: { type: "string" } }
  },
  required: ["beats", "caption"]
};

const nums = (s) => (String(s).match(/\d[\d,]*(\.\d+)?/g) || []).map((x) => x.replace(/,/g, "").replace(/\.0+$/, ""));

const weddingDay = (f) => (f.season || 1) === 3 && f.day >= 13 && f.day <= 17;
const placesFor = (f) => weddingDay(f) ? ["palace", "wedding"] : PLACE_SETS;
function allowedNumbers(f) {
  const set = new Set();
  const add = (s) => nums(s).forEach((n) => set.add(n));
  [...f.result.facts, f.result.big, f.result.small, f.event?.text || "", money(f.leftover), money(Math.abs(f.leftover)), money(f.card), money(f.savings),
    String(f.score), String(f.day), String(f.of), String(f.day + 1), "24.9", String(f.monthlyInterest), String(f.event?.onCard || "")].forEach(add);
  for (let i = 0; i <= 12; i++) set.add(String(i));
  if (weddingDay(f)) WEDDING_NUMS.forEach(add);
  if (f.season === 3 && f.day >= PLAN_FROM) add(NOTES[3][f.day] || "");
  // Nova York's own small figures (Tito's 24H, the $8.50 Tito Special, $9 chicken over rice, $6 chai, the $40 espresso, Joey's 99-cent slice at $1.75, 74th street, 3am).
  ["24", "8.50", "9", "6", "40", "99", "1.75", "74", "3", "4"].forEach(add);
  // Cents forms ($54.95 -> 54.95 and 55)
  [...set].forEach((n) => { if (n.includes(".")) set.add(String(Math.round(Number(n)))); });
  return set;
}

function check(beats, f) {
  const ok = allowedNumbers(f), problems = [];
  if (!Array.isArray(beats) || beats.length < 3 || beats.length > 6) problems.push(`need 3 to 5 beats, got ${beats?.length}`);
  const mayaIn = (f.season || 1) >= 2 || f.day >= 8;
  (beats || []).forEach((b, i) => {
    if (!SCENES.includes(b.scene) || (!mayaIn && (b.scene === "couple" || b.scene === "maya"))) problems.push(`beat ${i + 1}: scene ${b.scene} not allowed today`);
    if (AD.test([b.say, b.cap, b.stamp].join(" "))) problems.push(`beat ${i + 1}: do not mention Ledge Desk, apps, downloads or sign-ups (that scene is added separately)`);
    if (!b.say || b.say.split(/\s+/).length > 18) problems.push(`beat ${i + 1}: say missing or longer than 18 words`);
    if (b.who === "maya" && !mayaIn) problems.push(`beat ${i + 1}: who must be coach, theo or dev${mayaIn ? " or maya" : ""}`);
    const chunks = String(b.cap || "").split("/").map((x) => x.trim()).filter(Boolean);
    if (!chunks.length || chunks.length > 3 || chunks.some((c) => c.replace(/\*/g, "").length > 20)) problems.push(`beat ${i + 1}: cap needs 1-3 chunks of at most 20 letters`);
    if (b.stamp && b.stamp.length > 16) problems.push(`beat ${i + 1}: stamp too long`);
    const text = [b.say, b.cap, b.big, b.small, b.balance, ...(b.lines || []).flatMap((l) => [l.label, l.value])].join(" ");
    const bad = nums(text).filter((n) => !ok.has(n));
    if (bad.length) problems.push(`beat ${i + 1}: figures not in the facts: ${bad.join(", ")}`);
    if (b.scene === "stat" && !(b.big || "").trim()) problems.push(`beat ${i + 1}: a stat scene needs its big figure`);
    if (b.scene === "stat" && (b.small || "").length > 22) problems.push(`beat ${i + 1}: small label longer than 22 characters`);
    if (b.scene === "bank" && !/\d/.test(b.balance || "")) problems.push(`beat ${i + 1}: a bank scene needs a balance from the facts`);
    if (b.scene === "receipt" && !(b.lines || []).some((l) => /\d/.test(l.value || ""))) problems.push(`beat ${i + 1}: a receipt scene needs lines with figures from the facts`);
  });
  if ((beats || []).filter((b) => b.stamp && b.stamp.trim()).length > 2) problems.push("at most 2 stamps in the episode");
  if (!(beats || []).some((b) => b.who === "dev")) problems.push("Dev the roommate must say at least one line");
  if (!(beats || []).some((b) => b.who === "theo")) problems.push("Theo must talk back at least once");
  if ((beats || []).filter((b) => b.scene === "stat").length > 2) problems.push("at most 2 stat scenes");
  // The day's headline figure must be said out loud. (27 Nov: requiring every figure in only
  // 3-4 short lines rejected nearly every AI script, so the episodes fell back to the plain one.)
  const said = new Set(nums((beats || []).map((b) => b.say).join(" ")));
  const key = [...new Set(nums(f.result.big || ""))].filter((n) => Number(n) > 12);
  const missing = key.filter((n) => !said.has(n));
  if (missing.length) problems.push(`these figures from the facts are never said aloud: ${missing.join(", ")}`);
  return problems;
}

function clean(b) {
  const who = WHO.includes(b.who) ? b.who : "coach";
  let scene = b.scene;
  // The speaker must be on screen: Dev's lines are in the dev scene, Maya's with Maya.
  if (who === "dev" && ["room", "couple", "maya"].includes(scene)) scene = "dev";
  if (who === "maya" && ["room", "dev"].includes(scene)) scene = "couple";
  const o = { who, loud: !!b.loud, scene, say: b.say.trim(), cap: b.cap.toUpperCase().trim() };
  // A long "big" ("20 PAYDAYS") keeps just its figure.
  if (b.big && b.big.length > 9) { const m = String(b.big).match(/[-+]?[$€£]?\d[\d,.]*%?/); b = { ...b, big: m ? m[0] : String(b.big).slice(0, 9) }; }
  b = { ...b, scene };
  if (["room", "dev", "couple", "maya"].includes(b.scene)) {
    o.face = FACES.includes(b.face) ? b.face : "neutral"; o.pose = POSES.includes(b.pose) ? b.pose : "idle";
    if (b.scene !== "room") { o.mface = FACES.includes(b.mface) ? b.mface : o.face; o.mpose = POSES.includes(b.mpose) ? b.mpose : "idle"; }
    if (b.stamp?.trim()) o.stamp = b.stamp.toUpperCase().trim();
  }
  if (b.scene === "stat") { o.big = (b.big || "").toUpperCase(); o.small = (b.small || "").toUpperCase(); o.bg = b.bg || "navy"; }
  if (b.scene === "bank") o.balance = b.balance || "$0.00";
  if (b.scene === "receipt") o.lines = (b.lines || []).slice(0, 4).map((l) => [String(l.label).toUpperCase(), l.value]);
  return o;
}

function plainMiddle(f) {
  // Hand-written fallback in dialogue: the coach reads the facts at Theo, Dev and Theo answer with the choice's jokes.
  // 19 Dec: the fact that carries the day's headline figure is kept too (it used to be cut, so the
  // figure on the cover was never said), and the choice's own joke comes before the stock lines.
  const r = f.result, out = [], jokes = f.jokes || [];
  out.push({ who: "coach", scene: "room", say: r.facts[0], cap: "TODAY'S / *MOVE*", face: "worried", pose: "idle", keep: true });   // 4 Dec: survives the short cut
  const bigNums = nums(r.big);
  const rest = r.facts.slice(1, 4);
  const k = rest.findIndex((x) => nums(x).some((n) => bigNums.includes(n)));
  if (k >= 0) out.push({ who: "coach", scene: "stat", say: rest[k], cap: `*${r.big}*`, big: r.big, small: r.small, bg: "green", keep: true });
  if (jokes[0]) out.push({ who: "dev", scene: "dev", say: jokes[0].say, cap: jokes[0].cap, face: jokes[0].face || "worried", pose: "idle", mface: "smug", mpose: "point" });
  out.push({ who: "theo", scene: "room", say: "Okay. But I'm still broke. Spiritually.", cap: "STILL BROKE. / *SPIRITUALLY*", face: "sad", pose: "shrug" });
  out.push({ who: "dev", scene: "dev", say: "Mate, you tip a barista for pouring coffee. You're not broke, you're American.", cap: "NOT BROKE. / *AMERICAN*", face: "shock", pose: "idle", mface: "smug", mpose: "idle" });
  rest.forEach((x, i) => { if (i !== k) out.push({ who: "coach", scene: "room", say: x, cap: "LISTEN / *THEO*", face: "shock", pose: "shrug" }); });
  if (f.event) out.push({ who: "dev", loud: false, scene: "dev", say: "Mate. " + f.event.text, cap: "AND THEN / *THIS*", face: "shock", pose: "shrug", mface: "shock", mpose: "point", stamp: "PLOT TWIST" });
  return out.slice(0, 6);
}

async function aiMiddle(f, last) {
  const system = "You write short, loud, funny dialogue for a cartoon money series on Instagram called Fix Theo. It must hold a scrolling viewer's attention line by line. " +
    "Theo is 23, lives in the US, sells phones, and is slowly getting better with money, but he is convinced he is broke and acts it: dry ramen, 'I can't afford joy', refusing to check his balance, calling himself broke even when the figures say otherwise. That belief is the running joke. " +
    "Coach is an off-screen voice who roasts Theo and talks to him directly as 'you'; he yells when Theo does something silly. Dev is Theo's English roommate, the cool one: calm, unbothered, never shouts, says little, calls Theo 'mate', and lands dry British one-liners that catch Theo out, often with a dig at something American that Theo will defend (tipping, imperial units, 'soccer', huge portions, dinner at 5pm, the price of healthcare). Playful, never cruel, no insults about where anyone is from. Theo argues back, badly. " +
    ((f.season || 1) >= 2 || f.day >= 8 ? "Maya is 24, a nurse, organised, saves 15% of every paycheck, but has a 2am online shopping habit; she and Theo are " + ((f.season || 1) >= 2 ? "a couple making money decisions together. Use scene 'couple' for both of them and set mface/mpose for Maya. " : "getting to know each other. ") : "") +
    (f.season === 3 ? "Season 3: Maya's family is Indian-American, and her cousin Anjali is getting married in Jaipur, India, with four days of events (mehndi, sangeet, the wedding, the reception). Theo's 19-year-old brother is Leo. Treat the family and the traditions warmly and accurately: the jokes are about Theo's budget, nerves and enthusiasm, never about the culture, the country or anyone's background. " : "") +
    "Tone: fast, relatable and funny, people talking over each other, a roast in most lines " +
    "(a stamp like 'BOLD MOVE' or 'STILL BROKE'). Never cruel, nothing about his looks, no swearing, no real brand names, no advice to buy or sell any investment. " +
    "Use ONLY the figures given in the facts, written in digits. Do not invent any other number, percentage or date.";
  const note = NOTES[f.season || 1]?.[f.day];
  const plot = PLOT[f.season || 1]?.[f.day];
  const prompt = `${(f.season || 1) >= 2 ? `Season ${f.season}, ` : ""}Day ${f.day} of ${f.of}. ${note ? "Background for today, use only where it fits the facts: " + note + "\n" : ""}` +
    (plot ? `A scene is added separately where: ${plot.say} Do not repeat it; you may refer to it.\n` : "") +
    `Theo's own choice today (he decided it himself, nobody voted): ${f.choice.label}.\n` +
    `Facts you must act out, in order:\n${f.result.facts.map((x) => "- " + x).join("\n")}\n` +
    (f.event ? `Then a surprise: ${f.event.text}${f.event.onCard ? ` His savings could not cover it, so ${money(f.event.onCard)} went on the credit card.` : ""}\n` : "") +
    `Big number for one stat scene: ${f.result.big} (${f.result.small}).\n` +
    `Most viewers have never seen the show, so every line must make sense on its own. Write 2 or 3 lines of dialogue (each under 12 words, said at a normal pace: the whole episode should stay under 35 seconds). The first line must not be Theo's (he has just spoken). Each line has who: coach, theo or dev${(f.season || 1) >= 2 || f.day >= 8 ? " (or maya)" : ""}. Never the same speaker twice in a row. Dev speaks at least once, Theo talks back at least once, and Theo insists he is broke at least once even if the figures say he is doing better; Coach or Dev shuts that down with a figure. Mark at most 2 lines loud (yelled), the ones with the biggest reaction; Dev's lines are never loud. Every figure in the facts must be said aloud in some line, by whoever fits. Scenes: room (Theo alone), dev (Theo and Dev; use for every Dev line), stat (big figure card), bank (his balance), receipt (up to 4 lines). Set face and pose for Theo and mface/mpose for Dev. Tell one clear story: what he did, what it changes, how he takes it. Never two stat scenes in a row.\n` +
    `Do not write an opening or an ending, and never ask viewers to vote or comment: those are added separately (the episode opens with Coach yelling at Theo). Do not mention any app, website or brand by name.\n` +
    `The ONLY figures you may write: ${[...allowedNumbers(f)].filter((n) => Number(n) > 12 || n.includes(".")).join(", ")} (and small counts up to 12). Never add, subtract or multiply them into new figures.\n` +
    `Ideas for jokes you may use or improve:\n${(f.jokes || []).map((j) => "- " + j.say).join("\n")}` +
    (last ? `\n\nYour last attempt was rejected: ${last.join("; ")}. Fix exactly those problems.` : "");
  const tries = [
    ...GEMINI_FEED_MODEL.split(",").map((m) => m.trim()).filter(Boolean).map((model) => () => geminiJson({ model, system, prompt, schema: SCHEMA, maxTokens: 3000 })),
    ...(process.env.GROQ_API_KEY ? GROQ_FEED_MODELS.map(({ model, tpm }) => () => groqJson({ model, tpm, system, prompt, schema: SCHEMA, maxTokens: 3000 })) : [])
  ];
  for (const t of tries) {
    try { const o = await t(); if (o?.beats) return o; } catch (e) { console.warn("  writer:", String(e.message).slice(0, 100)); }
  }
  return null;
}

const FOLLOW = ["Follow to see if he actually listens.", "Follow. He'll need the supervision, mate.", "Follow to see how long this lasts.", "Follow. Tomorrow he'll undo all of it."];
const COVER_COLORS = ["#c8202f", "#1f7a50", "#2856a8", "#c45f1c", "#6b3fa0", "#b98318", "#0f7c86", "#a0306a"];
const QUESTIONS = [
  "What's the dumbest thing you've spent $100 on?",
  "What subscription are you still paying for and never use?",
  "What's one thing you refuse to spend money on?",
  "What did your first paycheck go on?",
  "What's your most expensive 'I deserve this' purchase?",
  "What money habit did you pick up from your parents?",
  "How much is in your savings right now, roughly? No judgement.",
  "What's the best money advice you've ever been given?",
  "What do you spend too much on every month?",
  "What's a cheap thing that made you genuinely happy this year?",
  "What would you do with an extra $300 a month?",
  "What's the worst financial decision you made at 23?"
];

/** Today's Ledge Desk moment: the one planned for today if it fits today's choice, else any unused one that does, else none. */
function deskFor(season, day, key, used) {
  const all = DESK[season] || {};
  const fitsKey = ([, d]) => !d.fits || d.fits.includes(key);
  const free = Object.entries(all).filter(([d]) => !used.includes(`${season}:${d}`));
  const pick = free.find(([d, x]) => Number(d) === day && fitsKey([d, x])) || free.find(fitsKey);
  if (!pick) return null;
  const { fits, ...d } = pick[1];
  return { id: `${season}:${pick[0]}`, beat: { scene: "desk", ...d } };
}

/** Season 2, day 1: Maya properly, then the first couple vote. Written by hand. */
function season2Intro(s1) {
  const s = startSeason2(s1), r = s2Intro(s), [ka, kb] = s.vote;
  const { ACTIONS2 } = INTRO;
  const beats = [
    { scene: "couple", say: "Season two. Theo has a girlfriend.", cap: "SEASON *2*", face: "happy", pose: "wave", mface: "smug", mpose: "idle", stamp: "SHE'S REAL" },
    { scene: "maya", say: "This is Maya. She's twenty-four, a nurse, and the organised one.", cap: "THIS IS / *MAYA*", face: "happy", pose: "wave" },
    { scene: "stat", say: r.facts[1], cap: "SHE SAVES / *15%*", big: "15%", small: "OF EVERY PAYCHECK", bg: "green" },
    { scene: "stat", say: "She also has $24,000 of student loans, at 5.5%.", cap: "*$24,000* / STUDENT LOANS", big: "$24,000", small: "STUDENT LOANS AT 5.5%", bg: "navy" },
    { scene: "maya", say: "And one weakness. Online shopping, at 2am.", cap: "2AM / *SHOPPING*", face: "smug", pose: "shrug", stamp: "NOBODY'S PERFECT" },
    { scene: "couple", say: `Theo, meanwhile, now has $${Math.round(leftover(s))} left over each month. Two weeks ago he had four dollars and twelve cents.`, cap: `*$${Math.round(leftover(s))}* LEFT / EACH MONTH`, face: "smug", pose: "point", mface: "happy", mpose: "idle" },
    { scene: "couple", say: "So now they make money decisions together. And you still vote.", cap: "YOU STILL / *VOTE*", face: "happy", pose: "wave", mface: "happy", mpose: "wave" },
    { scene: "vote", say: `Day two is your call. A, ${ACTIONS2[ka].label.toLowerCase()}. Or B, ${ACTIONS2[kb].label.toLowerCase()}. Comment A, or B.`, q: "DAY 2: YOU DECIDE", a: ACTIONS2[ka].label.toUpperCase(), b: ACTIONS2[kb].label.toUpperCase(), cap: "COMMENT / *A* OR *B*" },
    { scene: "end", say: "Follow, for day two.", cap: "FOLLOW / FOR *DAY 2*" }
  ];
  const episode = { series: "Fix Theo", season: 2, day: 1, of: 10, score: s.score, cur: "$", food: "Takeout", writer: "hand", facts: r.facts, beats };
  const caption = "Season 2 of Fix Theo. Theo has gone from $4.12 to an actual plan, and now there's Maya: a nurse who saves 15% of every paycheck, has $24,000 in student loans, and shops online at 2am. From here they make money decisions together, and you still decide.\n\nComment A or B for Day 2.";
  return { episode, state: s, caption, hashtags: ["fixtheo", "couplesandmoney", "studentloans"] };
}
const INTRO = {};

/** Season 3, day 1: family, trips and the wedding ahead. Written by hand; no vote card (4 Dec). */
function season3Intro(s2) {
  const s = startSeason3(s2), r = s3Intro(s), lo = Math.round(leftover(s));
  const beats = [
    { who: "coach", loud: true, scene: "couple", say: "Season three! Theo and Maya have a plan. Now life tests it.", cap: "SEASON *3*", face: "happy", pose: "wave", mface: "smug", mpose: "idle", stamp: "SEASON 3" },
    lo >= 0
      ? { who: "coach", scene: "stat", say: `They have $${lo} left over every month.`, cap: `*$${lo}* / EVERY MONTH`, big: `$${lo}`, small: "LEFT EACH MONTH", bg: "green" }
      : { who: "coach", loud: true, scene: "stat", say: `They are $${-lo} short every month!`, cap: `*$${-lo}* SHORT / EVERY MONTH`, big: `-$${-lo}`, small: "EACH MONTH", bg: "red" },
    { who: "theo", scene: "couple", say: lo >= 0 ? "Which means nothing can go wrong. Right?" : "Which is fine. It's fine. Nothing else can go wrong. Right?", cap: "NOTHING CAN / GO *WRONG*", face: "smug", pose: "point", mface: "worried", mpose: "idle" },
    { who: "coach", scene: "couple", say: "The holidays. Maya's parents. Your brother Leo.", cap: "THE *FAMILY*", face: "worried", pose: "shrug", mface: "happy", mpose: "idle" },
    { who: "maya", scene: "couple", say: "And my cousin Anjali's wedding. In Jaipur. In March.", cap: "A WEDDING IN / *JAIPUR*", face: "shock", pose: "shrug", mface: "happy", mpose: "wave" },
    { who: "coach", scene: "stat", say: "Four days of events. About 400 guests.", cap: "*400* GUESTS", big: "400", small: "GUESTS. FOUR DAYS.", bg: "navy" },
    { who: "dev", scene: "dev", say: "Mate. You're going to have to dance.", cap: "YOU'LL HAVE / TO *DANCE*", face: "shock", pose: "shrug", mface: "smug", mpose: "idle", stamp: "OH NO" },
    { who: "dev", scene: "end", say: "Follow to see if he survives it.", cap: "FOLLOW / *FIX THEO*" }
  ];
  const cover = { label: "FIX THEO · SEASON 3", big: "S3", small: "FAMILY. TRIPS. A WEDDING.", color: COVER_COLORS[3] };
  const episode = { series: "Fix Theo", format: "coach", season: 3, day: 1, of: s.of, score: s.score, cur: "$", food: "Takeout", writer: "hand", cover, facts: r.facts, beats };
  const caption = `Season 3 of Fix Theo. Theo and Maya have ${lo >= 0 ? `$${lo} left over a month` : `a $${-lo} monthly gap to close`} and a plan. Now comes the expensive part of life: the holidays with family, Theo's little brother, and Maya's cousin's wedding in Jaipur, India, in March. Four days of events, about 400 guests, and Theo has to dance.\n\nWhat's the most expensive family event you've been to?`;
  const pinned = "Season 3 starts now: holidays, family, and a wedding in Jaipur. What should Theo budget for first?";
  return { episode, state: s, caption, pinned, hashtags: [] };
}


/* ---------------- Narrator style (24 Dec) ----------------
 * Owner sent a reference reel (a party-app ad) for how the videos should sound, and chose:
 * full switch, Michael as narrator (26 Dec: swearing allowed, starred on screen; random side plots; places across Nova York). One hyped narrator tells Theo's day at speed
 * (about 250 words a minute, almost no gaps); Theo, Dev and Maya cut in with one-liners; it
 * opens on the most chaotic moment, then "Okay. Rewind." and builds back to it; the music
 * drops out on punchlines. Same money engine, same figure checks. */
const NWHO = ["narr", "theo", "dev", "maya"];
const SWEAR = /\b(fuck\w*|shit\w*|damn\w*|goddamn\w*|hell|ass|asses|arse\w*|bitch\w*|crap\w*|piss\w*|bastard\w*|wtf|bloody)\b/i;
const NLINE = {
  type: "object",
  properties: {
    who: { type: "string", enum: NWHO, description: "narr = the narrator: Boss, the talking tuxedo bodega cat, hyped, present tense, mostly about Theo in the third person with the odd first-person cat aside; theo, dev, maya = a one-liner in their own voice." },
    say: { type: "string", description: "The spoken words. Narrator: up to 22 words. Characters: up to 9 words. Figures in digits ($55, 24.9%)." },
    scene: { type: "string", enum: SCENES },
    place: { type: "string", enum: [...PLACE_SETS, "palace", "wedding"], description: "Where in Nova York this line happens (the 3D set). Change place as the story moves." },
    face: { type: "string", enum: FACES }, pose: { type: "string", enum: POSES },
    mface: { type: "string", enum: FACES }, mpose: { type: "string", enum: POSES },
    loud: { type: "boolean", description: "the line is shouted. At most 3 in the episode." },
    drop: { type: "boolean", description: "the music cuts out under this line: the punchlines. 2 to 4 in the episode." },
    sticker: { type: "string", description: "Optional on-screen label, at most 14 characters, UPPERCASE: a time ('11:47 PM'), a place ('THE BAZAAR') or a round ('ROUND 2'). At most 3 in the episode." },
    stamp: { type: "string", description: "Optional red roast stamp, 2 or 3 words. At most 2." },
    big: { type: "string", description: "stat scene only: ONE figure from the facts, at most 9 characters." },
    small: { type: "string", description: "stat scene only: short UPPERCASE label, at most 22 characters." },
    bg: { type: "string", enum: ["red", "navy", "green"] },
    balance: { type: "string" },
    lines: { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] } }
  },
  required: ["who", "say", "scene"]
};
const NSCHEMA = {
  type: "object",
  properties: {
    open: { type: "array", items: NLINE, description: "2 or 3 lines: the most chaotic moment of today's story, dropped in with no explanation, ending mid-action." },
    hours: { type: "integer", description: "How many hours to rewind from the opening moment, 1 to 12." },
    story: { type: "array", items: NLINE, description: "6 to 8 lines: from the rewind point, the day builds back up to the opening moment and past it to a callback punchline." },
    caption: { type: "string" }
  },
  required: ["open", "hours", "story"]
};
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const STICKER = /^([0-9]{1,2}:[0-9]{2} ?(AM|PM)|ROUND [0-9]|[A-Z][A-Z' !?.&-]{1,13})$/;

function checkNarr(o, f) {
  const ok = allowedNumbers(f), problems = [];
  const all = [...(o.open || []), ...(o.story || [])];
  const mayaIn = (f.season || 1) >= 2 || f.day >= 8;
  if (!(o.open?.length >= 2 && o.open.length <= 3)) problems.push(`open needs 2 or 3 lines, got ${o.open?.length}`);
  if (!(o.story?.length >= 6 && o.story.length <= 9)) problems.push(`story needs 6 to 8 lines, got ${o.story?.length}`);
  if (!(o.hours >= 1 && o.hours <= 12)) problems.push("hours must be 1 to 12");
  all.forEach((b, i) => {
    const n = String(b.say || "").split(/\s+/).filter(Boolean).length;
    if (!NWHO.includes(b.who)) problems.push(`line ${i + 1}: who must be narr, theo, dev or maya`);
    if (b.who === "maya" && !mayaIn) problems.push(`line ${i + 1}: Maya is not in the story yet`);
    if (!SCENES.includes(b.scene) || (!mayaIn && ["couple", "maya"].includes(b.scene))) problems.push(`line ${i + 1}: scene ${b.scene} not allowed`);
    if (b.who === "narr" ? n > 26 : n > 13) problems.push(`line ${i + 1}: too long (${n} words)`);
    if (AD.test([b.say, b.sticker, b.stamp].join(" "))) problems.push(`line ${i + 1}: do not mention Ledge Desk, apps, downloads or sign-ups`);
    if (b.sticker && !STICKER.test(String(b.sticker).toUpperCase().trim())) problems.push(`line ${i + 1}: sticker must be a time like 11:47 PM, a round, or 2-14 capital letters`);
    const text = [b.say, b.big, b.small, b.balance, b.stamp, ...(b.lines || []).flatMap((l) => [l.label, l.value])].join(" ");
    const bad = nums(text).filter((x) => !ok.has(x));
    if (bad.length) problems.push(`line ${i + 1}: figures not in the facts: ${bad.join(", ")}`);
  });
  if (!weddingDay(f) && new Set(all.map((b) => b.place)).size < 3) problems.push("use at least 3 different places: the story should move around Nova York");
  const narr = all.filter((b) => b.who === "narr").length;
  if (narr < all.length * 0.5) problems.push("the narrator must carry most lines; characters only cut in with one-liners");
  if (!all.some((b) => b.who === "theo")) problems.push("Theo needs at least one one-liner");
  if (!all.some((b) => b.who === "dev") && !mayaIn) problems.push("Dev needs at least one one-liner");
  for (let i = 1; i < all.length; i++) if (all[i].who !== "narr" && all[i].who === all[i - 1].who) problems.push(`line ${i + 1}: the same character twice in a row`);
  if (all.filter((b) => b.scene === "stat").length > 2) problems.push("at most 2 stat scenes");
  const said = new Set(nums(all.map((b) => b.say).join(" ")));
  const missing = [...new Set(nums(f.result.big || ""))].filter((x) => Number(x) > 12 && !said.has(x));
  if (missing.length) problems.push(`these figures are never said aloud: ${missing.join(", ")}`);
  return problems;
}

function cleanNarr(b) {
  const who = NWHO.includes(b.who) ? b.who : "narr";
  let scene = b.scene;
  if (scene === "stat" && !String(b.big || "").trim()) scene = "room";
  if (who === "dev" && ["room", "couple", "maya"].includes(scene)) scene = "dev";
  if (who === "maya" && ["room", "dev"].includes(scene)) scene = "couple";
  const o = clean({ ...b, who: "coach", scene, cap: b.cap || "" });
  o.who = who;
  if (b.place) o.place = b.place;
  if (b.drop) o.drop = true;
  if (b.sticker) o.sticker = String(b.sticker).toUpperCase().trim().slice(0, 14);
  return o;
}

async function aiNarr(f, last) {
  const duo = (f.season || 1) >= 2 || f.day >= 8;
  const system = "You write the script for Fix Theo, a 3D cartoon money series on Instagram, in the style of a hyped storytelling reel: " +
    "one fast, excitable narrator tells the story in short punchy present-tense sentences, like a friend recounting the most ridiculous night of their life. The narrator is BOSS, a talking tuxedo cat who lives in Tito's 24H Deli under Theo's flat and has watched Theo make bad money decisions for years: smug, sharp, unimpressed, occasionally drops a cat aside ('I lick myself for a living and I still budget better than this man', 'I have nine lives; his bank account has one'), but mostly tells Theo's story. " +
    "and the characters cut in with one-liners in their own voices. Escalate: every line should be a little more absurd than the last, with very specific funny details " +
    "(not 'he bought food' but 'he is holding four samosas and a receipt the length of his arm'). Running gags and callbacks land hard. " +
    "Theo is 23, lives in the US, sells phones, and is convinced he is broke even when the figures say otherwise; that belief is the running joke. " +
    "Dev is his English roommate: calm, deadpan, calls him 'mate', dry digs at American habits, playful never cruel. " +
    (duo ? "Maya is 24, a nurse, organised, saves 15% of every paycheck, with a 2am online shopping habit" + ((f.season || 1) >= 2 ? "; she and Theo are a couple. " : ". ") : "") +
    (f.season === 3 ? "Season 3: Maya's family is Indian-American and her cousin Anjali is getting married in Jaipur, India, with mehndi, sangeet, the wedding and the reception. Theo's brother Leo is 19. The jokes are always on Theo's budget, nerves and enthusiasm, never on the culture, the country or anyone's background. " : "") +
    "Swear like real friends do (fuck, shit, damn, hell, ass): naturally, for punch, roughly every second or third line, not every line. Never a slur, and nothing hateful about anyone's race, religion, gender, sexuality, culture or body. Nothing about looks, no real brand names, no advice to buy or sell any investment. " +
    universeBrief() + " " +
    "Use ONLY figures given in the facts, in digits. Never invent a number, percentage or price.";
  const note = NOTES[f.season || 1]?.[f.day];
  const plot = PLOT[f.season || 1]?.[f.day];
  const prompt = `${(f.season || 1) >= 2 ? `Season ${f.season}, ` : ""}Day ${f.day}. ${note ? "Background, use only where it fits the facts: " + note + "\n" : ""}` +
    (plot ? `A scene is added separately where: ${plot.say} You may build towards it.\n` : "") +
    (weddingDay(f) ? `THE WEDDING: ${WEDDING.venue}. Scale: ${WEDDING.scale.join(", ")}. Today: ${WEDDING.days[f.day].say} Make it feel enormous and lavish, and Theo hilariously out of his depth on his budget. You may use the wedding figures given here.\n`
      : `Random side plot for today, woven through the money story (it can be what causes the chaos): ${plotFor(f.season || 1, f.day)}.\n`) +
    `Theo's decision today: ${f.choice.label}.\nFacts the story must carry, with these exact figures:\n${f.result.facts.map((x) => "- " + x).join("\n")}\n` +
    (f.event ? `Surprise in the day: ${f.event.text}${f.event.onCard ? ` Savings could not cover it, so ${money(f.event.onCard)} went on the credit card.` : ""}\n` : "") +
    `The day's headline figure (must be said aloud): ${f.result.big} (${f.result.small}).\n\n` +
    `Structure:\n1. open: 2 or 3 lines dropping the viewer into the most chaotic moment of today's story with no explanation, ending mid-action. The first line must hook in under 2 seconds. That moment happens later the SAME day, a few hours after the decision, and the story must arrive at it (not a trip or event months away; if today is about planning a trip, the chaos is the planning: the checkout page, the argument, the receipt).\n` +
    `2. Code then adds "Okay. Rewind. <hours> hours." Give hours (1 to 12).\n` +
    `3. story: 6 to 8 lines from that earlier point, building back to the opening moment and then past it to a callback punchline that pays off the opening. The first story line starts straight in the action (never "Five hours earlier" or "Rewind": that is already said). The money decision and its figures sit in the middle, said plainly enough to follow. Every line must be funny or move the story; cut any line that only explains.\n` +
    `Places: give every line a place: ${weddingDay(f) ? "palace (the lake palace: sangeet, wedding, reception) or wedding (the courtyard)" : "room (the flat in Brookside), cafe, store (Cell City, his job), street, grocery, gym or park, each standing in for a spot in Nova York; use at least 3 different places and name the spot in the narration (Bean There, Tito's 24H, Kalighat Chai Co., Iron Bronck...). 'street' is the big outdoor Nova York avenue where they walk through crowds and the camera flies overhead: use it for the opening and for every walk between places, about half the lines"}. Consecutive lines can share a place; move when the story moves.\n` +
    `Rules: the narrator (who: narr) says most lines, third person about Theo, up to 22 words each. Theo, Dev${duo ? ", Maya" : ""} cut in with one-liners of at most 9 words; never the same character twice in a row. Theo speaks at least once${duo ? "" : ", Dev at least once"}. ` +
    `Mark 2 to 4 punchlines drop: true (the music cuts out). At most 3 loud lines. Up to 3 stickers (a time, a place or a round). Scenes: room (Theo alone), dev (Theo and Dev, for Dev's lines), ${duo ? "couple (Theo and Maya), maya, " : ""}stat (one big figure card, at most 2), bank (his balance), receipt (up to 4 lines). Set face and pose for Theo, mface/mpose for the other person. ` +
    `The whole thing is read fast and must run under 40 seconds: about 110 words in all. Do not write a sign-off or ask anyone to follow or comment: that is added. No app, website or brand names.\n` +
    `The ONLY figures you may write: ${[...allowedNumbers(f)].filter((n) => Number(n) > 12 || n.includes(".")).join(", ")} (and counts up to 12).\n` +
    `Joke ideas you may use or improve:\n${(f.jokes || []).map((j) => "- " + j.say).join("\n")}` +
    (last ? `\n\nYour last attempt was rejected: ${last.join("; ")}. Fix exactly those problems.` : "");
  const tries = [
    ...GEMINI_FEED_MODEL.split(",").map((m) => m.trim()).filter(Boolean).map((model) => () => geminiJson({ model, system, prompt, schema: NSCHEMA, maxTokens: 4000 })),
    ...(process.env.GROQ_API_KEY ? GROQ_FEED_MODELS.map(({ model, tpm }) => () => groqJson({ model, tpm, system, prompt, schema: NSCHEMA, maxTokens: 4000 })) : [])
  ];
  for (const t of tries) {
    try { const o = await t(); if (o?.story) return o; } catch (e) { console.warn("  writer:", String(e.message).slice(0, 100)); }
  }
  return null;
}

/** Hand-written fallback in the narrator style, built from the facts. */
function plainNarr(f) {
  const r = f.result, c = f.choice, j = f.jokes || [], duo = (f.season || 1) >= 2;
  const bigNums = nums(r.big), k = r.facts.findIndex((x) => nums(x).some((n) => bigNums.includes(n)));
  const open = [
    { who: "narr", scene: duo ? "couple" : "room", say: `Theo is standing there with ${r.big} on the line and absolutely no plan.`, face: "shock", pose: "shrug", mface: "worried", mpose: "idle", sticker: "TONIGHT" },
    { who: "theo", scene: duo ? "couple" : "room", say: "I can explain. I think.", face: "worried", pose: "shrug", mface: "smug", mpose: "idle", drop: true }
  ];
  const story = [
    { who: "narr", scene: duo ? "couple" : "room", say: `Earlier today, Theo makes a decision. ${c.label}. He says it out loud like a movie trailer.`, face: "smug", pose: "point", mface: "worried", mpose: "idle" },
    ...r.facts.slice(0, 3).map((x, i) => i === k ? { who: "narr", scene: "stat", say: x, big: r.big, small: r.small, bg: "green" } : { who: "narr", scene: duo ? "couple" : "room", say: x, face: "neutral", pose: "idle", mface: "neutral", mpose: "idle" })
  ];
  if (k >= 3) story.push({ who: "narr", scene: "stat", say: r.facts[k], big: r.big, small: r.small, bg: "green" });
  if (j[0]) story.push({ who: "narr", scene: duo ? "couple" : "room", say: j[0].say, face: "worried", pose: "idle", mface: "smug", mpose: "point" });
  story.push(duo ? { who: "maya", scene: "couple", say: "Theo. Look at me. Breathe.", face: "worried", pose: "idle", mface: "smug", mpose: "point" }
    : { who: "dev", scene: "dev", say: "Mate. That's not a plan, that's a vibe.", face: "worried", pose: "idle", mface: "smug", mpose: "idle" });
  story.push({ who: "theo", scene: duo ? "couple" : "room", say: "Okay. But spiritually, I'm still broke.", face: "sad", pose: "shrug", mface: "smug", mpose: "idle", drop: true });
  if (f.event) story.push({ who: "narr", scene: duo ? "couple" : "room", say: "And then, out of nowhere: " + f.event.text, face: "shock", pose: "shrug", mface: "shock", mpose: "idle", stamp: "PLOT TWIST" });
  const walk = weddingDay(f) ? ["palace"] : ["street", "cafe", "store", "room"];
  open.forEach((b) => (b.place = walk[0]));
  story.forEach((b, i) => (b.place = walk[Math.min(walk.length - 1, 1 + Math.floor(i / 2))]));
  return { open, hours: 3, story, writer: "plain" };
}

const NFOLLOW = ["Follow. He is absolutely doing this again tomorrow.", "Follow, because tomorrow it gets worse.", "Follow to see how long this lasts.", "Follow. Somebody has to keep an eye on him."];

async function narrEpisode(f, next, state) {
  const season = f.season || 1, duo = season >= 2;
  let o = null, why = null, writer = "plain";
  for (let a = 0; a < 3 && !o; a++) {
    const x = await aiNarr(f, why);
    if (!x) break;
    const p = checkNarr(x, f);
    if (!p.length) { o = x; writer = "ai"; } else { why = p.slice(0, 6); console.warn("  rejected:", why.join(" | ")); }
  }
  if (!o) o = plainNarr(f);
  const fix = (arr) => arr.map(cleanNarr);
  const open = fix(o.open).slice(0, 3), story = fix(o.story).slice(0, 9);
  const okPlaces = placesFor(f);
  [...open, ...story].forEach((b, i, a) => { if (!okPlaces.includes(b.place)) b.place = a[i - 1]?.place || okPlaces[0]; });
  story.forEach((b) => { b.say = b.say.replace(/^\s*(earlier( today| that day)?|rewind)[,.]?\s*/i, "").replace(/^./, (c) => c.toUpperCase()); });
  // The rewind is said by code; an "Okay. Five hours earlier," the AI adds anyway is cut.
  if (story[0]) story[0].say = story[0].say.replace(/^\s*(okay[,.]?\s*)?(rewind[,.]?\s*)?\w+ hours? (earlier|before)[,.]?\s*/i, "").replace(/^./, (c) => c.toUpperCase());
  // Repairs rather than rejections: extra shouts, drops, stamps and stickers are dropped.
  let loudLeft = 3, dropLeft = 4, stampLeft = 2, stickerLeft = 2;
  [...open, ...story].forEach((b) => {
    if (b.loud && loudLeft-- <= 0) b.loud = false;
    if (b.drop && dropLeft-- <= 0) b.drop = false;
    if (b.stamp && (b.face === "happy" || stampLeft-- <= 0)) delete b.stamp;
    if (b.sticker && stickerLeft-- <= 0) delete b.sticker;
  });
  const h = Math.max(1, Math.min(12, Math.round(o.hours || 3)));
  const rewind = { who: "narr", rewind: true, scene: duo ? "couple" : "room", say: `Okay. Rewind. ${WORDS[h][0].toUpperCase() + WORDS[h].slice(1)} hour${h > 1 ? "s" : ""}.`, sticker: `${h} HOUR${h > 1 ? "S" : ""} EARLIER`, face: "neutral", pose: "idle", mface: "neutral", mpose: "idle" };
  // Hand-written Ledge Desk moment and plot scene, said by the narrator, in the middle of the story.
  const pickDesk = deskFor(season, f.day, f.choice.key, state.deskUsed || []);
  if (pickDesk) { next.deskUsed = [...(state.deskUsed || []), pickDesk.id]; story.splice(Math.min(4, story.length), 0, { who: "narr", ...pickDesk.beat }); }
  const plotB = PLOT[season]?.[f.day];
  if (plotB) story.splice(Math.min(6, story.length), 0, { who: "narr", ...plotB });
  const lo = f.leftover;
  const status = lo >= 0
    ? { who: "narr", scene: "stat", say: `Final count: $${lo} left over every month. The man is not broke.`, big: `$${lo}`, small: "LEFT EACH MONTH", bg: "green" }
    : { who: "narr", loud: true, scene: "stat", say: `Final count: still $${-lo} short every month.`, big: `-$${-lo}`, small: "LEFT EACH MONTH", bg: "red" };
  if (story.filter((b) => b.scene === "stat").length >= 2) { status.scene = duo ? "couple" : "room"; Object.assign(status, { face: lo >= 0 ? "smug" : "worried", pose: "point", mface: "happy", mpose: "idle" }); delete status.big; delete status.small; delete status.bg; }
  const tail = { who: "narr", scene: duo ? "couple" : "room", say: NFOLLOW[f.day % NFOLLOW.length], face: "smug", pose: "wave", mface: "happy", mpose: "wave" };
  const epNo = (season === 3 ? 24 : season === 2 ? 14 : 0) + f.day;
  const cover = { label: `FIX THEO · EP ${epNo}`, big: f.result.big, small: f.result.small, color: COVER_COLORS[epNo % COVER_COLORS.length] };
  const set = season === 3 && f.day >= 13 && f.day <= 17 ? "wedding" : undefined;
  // Code-written lines happen where the story is at that moment.
  const allB = [...open, rewind, ...story, status, tail];
  const def = weddingDay(f) ? "palace" : "room";
  allB.forEach((b, i) => { if (!b.place) b.place = (allB[i + 1]?.place && i < open.length + 1 ? allB[i + 1].place : allB[i - 1]?.place) || def; });
  const episode = { series: "Fix Theo", format: "coach", style: "narr", season, day: f.day, of: f.of, score: f.score, cur: "$", food: "Takeout", writer, cover, set,
    facts: f.result.facts, beats: [...open, rewind, ...story, status, tail] };
  const q = QUESTIONS[epNo % QUESTIONS.length];
  const caption = `${f.result.facts[0]} ${f.result.facts.slice(1, 3).join(" ")}`.trim() + `\n\n${q}`;
  const pinned = `Theo's move today: ${f.choice.label.toLowerCase()}. ${QUESTIONS[(epNo + 5) % QUESTIONS.length]}`;
  return { episode, state: next, caption, pinned, hashtags: [] };
}

/* ---------------- Film style (29 Dec) ----------------
 * Owner sent two parts of a block-game story series (a knight and a princess) and asked for "all of this...
 * make sure there's drama, make it like a movie told in multiple parts". What those reels do, and this
 * copies: the hero tells his own story in the first person, past tense; it opens on a riddle ("I walked
 * down the aisle twice...") that the story answers; one object comes back again and again; other
 * characters cut in with short dialogue; one stretch has no words at all, only music; every part ends
 * on a cliffhanger and a "Follow for Part N+1" card. Each Season 3 arc is one film in parts. Same money
 * engine, same figure checks; the money decision is the stakes of the drama. */
export const ARCS = {
  3: [
    { from: 1, to: 4, title: "THE HOLIDAYS", motif: "the paper star Meera hung on Theo's door" },
    { from: 5, to: 18, title: "JAIPUR", motif: "the heavy gold wedding invitation" },
    { from: 19, to: 22, title: "AFTER JAIPUR", motif: "the empty jar labelled WEDDING FUND" },
    ...PLAN_ARCS   // THE KEY to THE PAPER STAR, days 23 to 163
  ]
};
export function arcFor(season, day) {
  const a = (ARCS[season] || []).find((x) => day >= x.from && day <= x.to);
  return a ? { ...a, part: day - a.from + 1 } : { title: `SEASON ${season}`, motif: "Theo's cracked phone", part: day, from: 1 };
}
const MOODS = ["ember", "moon", "dusk", "dawn", "gold", "rain", "snow"];
const FWHO = ["narr", "theo", "dev", "maya"];
const FLINE = {
  type: "object",
  properties: {
    who: { type: "string", enum: FWHO, description: "narr = Theo telling the story to the viewer, first person, past tense ('I had $40 left'); theo, dev, maya = a line of dialogue spoken in the scene." },
    say: { type: "string", description: "Narration: up to 24 words. Dialogue: up to 12 words. Figures in digits. For the silent line: a short stage direction (not spoken)." },
    silent: { type: "boolean", description: "Exactly one line in story: no words, only music and the picture, for 3 to 5 seconds (the moment the drama peaks). Its say is a stage direction." },
    hold: { type: "number", description: "silent line only: seconds, 3 to 5." },
    hl: { type: "array", items: { type: "string" }, description: "Up to 2 words from say to colour on screen: the emotional words (never figures)." },
    scene: { type: "string", enum: SCENES },
    place: { type: "string", enum: [...PLACE_SETS, "palace", "wedding"] },
    face: { type: "string", enum: FACES }, pose: { type: "string", enum: POSES },
    mface: { type: "string", enum: FACES }, mpose: { type: "string", enum: POSES },
    loud: { type: "boolean", description: "shouted. At most 2." },
    drop: { type: "boolean", description: "the music cuts out under this line. 1 to 3." },
    big: { type: "string" }, small: { type: "string" }, bg: { type: "string", enum: ["red", "navy", "green"] },
    balance: { type: "string" },
    lines: { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label", "value"] } }
  },
  required: ["who", "say", "scene"]
};
const FSCHEMA = {
  type: "object",
  properties: {
    mood: { type: "string", enum: MOODS, description: "The episode's colour: ember (fire, red-orange), moon (night, teal-blue), dusk (purple-orange sunset), dawn (pale gold morning), gold (warm candle and lamp light), rain (grey-blue storm), snow (cold white-blue)." },
    hook: { type: "array", items: FLINE, description: "1 or 2 narration lines: the riddle. A paradox about today, often 'I X twice: once..., and once...', that only makes sense by the end." },
    story: { type: "array", items: FLINE, description: "10 to 14 lines from the start of the day to the moment that answers the riddle." },
    cliff: { type: "array", items: FLINE, description: "1 or 2 lines: the cliffhanger into the next part. Ends mid-moment, unresolved." },
    answer: { type: "string", description: "Copy, word for word, the story line (near the end) that answers the riddle in the hook." }
  },
  required: ["mood", "hook", "story", "cliff", "answer"]
};
const ME = /\b(I|I'm|I'd|I'll|I've|me|my|mine|we|our|us)\b/;

async function aiFilm(f, arc, last) {
  const season = f.season || 1, duo = season >= 2 || f.day >= 8;
  const planned = season === 3 && f.day >= PLAN_FROM, finale = f.day >= f.of, arcEnd = planned && f.day === arc.to;
  const nextNote = NOTES[season]?.[f.day + 1];
  const system = "You write one part of FIX THEO, a dramatic 3D animated series told in parts on Instagram, in the style of cinematic block-game story reels: " +
    "the hero tells his own story to the viewer in the first person, past tense, short sentences, quiet and intense, like the voice-over of a film; real feelings (love, pride, fear of letting people down, family), real stakes; humour only as relief, never mocking. " +
    `The hero is Theo, 23, ${planned && f.day > 34 ? "from" : "sells phones in"} Nova York (a made-up New York), has always believed he is broke and is learning to handle money; every part turns on a money decision, and the money is the stakes of the drama, said plainly with its figures. ` +
    "Dev is his English roommate: calm, dry, calls him 'mate', loyal. " +
    (duo ? "Maya is 24, a nurse, organised, his girlfriend" + (season >= 2 ? "; they live together. " : ". ") : "") +
    (season === 3 ? `Season 3: Maya's family is Indian-American (her parents Sunil and Meera Desai, her grandmother Nani); ${f.day > 18 ? "her cousin Anjali married Arjun Malhotra in Jaipur, India, in March, and everyone is home again" : "her cousin Anjali marries in Jaipur, India, in March"}. Theo's brother Leo is 19. Treat the family and the culture with warmth and respect; any humour is about Theo's nerves, never the culture. ` : "") +
    (arc.about ? `WHERE THE STORY STANDS in this film (this overrides anything older about his job or home life): ${arc.about} ` : "") +
    "Swearing only at a real breaking point, at most once. No slurs, nothing about anyone's race, religion, gender, body or background, no real brand names, no advice to buy or sell any investment, never mention apps or websites. " +
    universeBrief() + " Use ONLY figures given in the facts, in digits. Never invent a number, percentage or price.";
  const plot = PLOT[season]?.[f.day];
  const prompt = `This is ${arc.title}, Part ${arc.part}. ${season >= 2 ? `Season ${season}, ` : ""}Day ${f.day}.\n` +
    `The object that runs through this whole film: ${arc.motif}. Bring it back at least twice in this part (mention it by name), and let it carry feeling.\n` +
    (planned && f.day > arc.from ? `Yesterday, in the last part (do not retell it): ${NOTES[season][f.day - 1]}\n` : "") +
    (NOTES[season]?.[f.day] ? (planned ? `TODAY'S STORY, which is what this part must tell, in your own words: ${NOTES[season][f.day]}\n` : `Today's story (background): ${NOTES[season][f.day]}\n`) : "") +
    (plot ? `This moment must happen in the story, told by Theo in your own words: ${plot.say}\n` : "") +
    (weddingDay(f) ? `THE WEDDING: ${WEDDING.venue}. Scale: ${WEDDING.scale.join(", ")}. Today: ${WEDDING.days[f.day].say} Make it feel enormous, beautiful and overwhelming. You may use the wedding figures given here.\n`
      : planned ? "" : `A side thread you may weave in: ${plotFor(season, f.day)}.\n`) +
    `Theo's money decision today: ${f.choice.label}.\nFacts the story must carry, with these exact figures:\n${f.result.facts.map((x) => "- " + x).join("\n")}\n` +
    (f.event ? `Something goes wrong today: ${f.event.text}${f.event.onCard ? ` Savings could not cover it, so ${money(f.event.onCard)} went on the credit card.` : ""}\n` : "") +
    `The day's headline figure (must be said aloud): ${f.result.big} (${f.result.small}).\n` +
    (finale ? "This is the LAST part of the whole series. There is no cliffhanger: cliff is 1 or 2 quiet closing lines that let the viewer go.\n\n" : `What comes next${arcEnd ? " (this part ends its film, so settle its story first; the last line only hints at the next film)" : " (the cliffhanger points at it, without resolving it)"}: ${nextNote || (f.next || []).map((x) => x.label).join(" or ") || "an unexpected turn"}.\n\n`) +
    `Structure:\n1. hook: 1 or 2 narration lines, a riddle about today that the viewer cannot understand yet (for example: 'I cried at a bank twice that week. Once because of the number. And once because of who was standing next to me.'). The first words must grab in under 2 seconds.\n` +
    `2. story: 10 to 14 lines. Start from the beginning of the day and build: a want, an obstacle, the money decision with its figures, a turn, a peak. Exactly one line is silent: true (no words, 3 to 5 seconds of music and picture at the peak; its say is a stage direction in the third person, present tense, such as 'Theo stares at the screen. The music swells.'). One of the last 4 story lines answers the riddle plainly, so the viewer gets the click; copy that line into answer. It must explain the riddle, never repeat the hook.\n` +
    `Tone example (a different day; do not copy it): "I checked my balance twice that night. Once because I didn't believe it. And once because Maya was watching me do it." / "My dad used to say money is just a number. My dad was wrong about a lot of things." / Maya: "You don't have to pretend with me." / Theo: "I'm not pretending. I'm just scared." / (silent) Theo puts the phone face down. The music swells. / "That was the first time I said it out loud."\n` +
    `3. cliff: 1 or 2 lines ${finale ? "that close the story" : "that open the next problem and stop"}. No sign-off, no 'follow' (that is added).\n` +
    `Rules: most lines are narration (who: narr), first person, never calling himself 'Theo'. Dialogue lines (theo, dev${duo ? ", maya" : ""}) are at most 12 words, never the same speaker twice in a row; at least 2 dialogue lines. 1 to 3 lines drop: true. At most 2 loud. ` +
    `Give 0 to 2 hl words per line (the emotional words: never, promised, alone, home...). Never use the words 'headline figure', 'fact' or 'decision today' in the script. Scenes: room (Theo alone), dev (Theo and Dev), ${duo ? "couple (Theo and Maya), maya, " : ""}stat (one big figure card, at most 1). Set face and pose for Theo (sad shows tears, happy a blush), mface/mpose for the other person. ` +
    `Places: give every line a place: ${weddingDay(f) ? "palace or wedding" : planned ? "room (home), cafe, store (the repair counter; Cell City up to day 34), street (the big avenue where they walk), grocery, gym or park; use the place where the scene really happens, or the nearest to it" : "room, cafe, store, street, grocery, gym or park; at least 3 places; street is the big avenue where they walk"}. ` +
    `Choose the mood (colour) that fits the part. About 180 to 220 spoken words in all (this is a 60-second film, not a short clip).\n` +
    `The ONLY figures you may write: ${[...allowedNumbers(f)].filter((n) => Number(n) > 12 || n.includes(".")).join(", ")} (and counts up to 12).` +
    (last ? `\n\nYour last attempt was rejected: ${last.join("; ")}. Fix exactly those problems.` : "");
  const tries = [
    ...GEMINI_FEED_MODEL.split(",").map((m) => m.trim()).filter(Boolean).map((model) => () => geminiJson({ model, system, prompt, schema: FSCHEMA, maxTokens: 9000 })),
    // Gemini thinks before it answers, so it needs room; for Groq, 3,200 output tokens keeps the request
    // under its 8,000 tokens a minute (6,000 did not, 29 Dec).
    ...(process.env.GROQ_API_KEY ? GROQ_FEED_MODELS.map(({ model, tpm }) => () => groqJson({ model, tpm, system, prompt, schema: FSCHEMA, maxTokens: 3200 })) : [])
  ];
  // Gemini answers 503 when busy (29 Dec dry run); a second round after a pause usually gets through.
  for (let round = 0; round < 3; round++) {
    for (const t of tries) {
      try { const o = await t(); if (o?.story) return o; } catch (e) { console.warn("  writer:", String(e.message).slice(0, 100)); }
    }
    if (round < 2) { console.warn("  every writer refused; trying again in 40 s"); await new Promise((r) => setTimeout(r, 40000)); }
  }
  return null;
}

/** Mends what a writer often gets slightly wrong, so a good script is not thrown away for it. */
function repairFilm(o, f) {
  const mayaIn = (f.season || 1) >= 2 || f.day >= 8;
  let stats = 0;
  for (const b of [...(o.hook || []), ...(o.story || []), ...(o.cliff || [])]) {
    if (!SCENES.includes(b.scene)) { if (!b.place && [...PLACE_SETS, "palace", "wedding"].includes(b.scene)) b.place = b.scene; b.scene = b.who === "dev" ? "dev" : mayaIn ? "couple" : "room"; }
    if (b.scene === "stat" && ++stats > 1) b.scene = mayaIn ? "couple" : "room";
    // A film stays on the people: no receipt or bank cards (an empty receipt sat on screen for 8 s, 29 Dec).
    if (b.scene === "receipt" || b.scene === "bank") b.scene = b.who === "dev" ? "dev" : mayaIn ? "couple" : "room";
    if (b.who === "narr" && !b.silent && /\bTheo\b/.test(b.say || "")) b.say = fp(b.say).replace(/\bTheo\b/g, "I");
    if (!b.silent && b.say) b.say = mendI(b.say);
  }
  // A "silent" line written as narration ("I touched...") is spoken after all, and a real silent beat follows it.
  const st = o.story || [];
  for (let i = 0; i < st.length; i++) {
    const b = st[i];
    if (b.silent && i && st[i - 1].say === b.say) b.say = "";   // the line before, copied: the picture holds, nothing is said twice
    if (b.silent && ME.test(b.say || "")) { delete b.silent; st.splice(i + 1, 0, { ...b, say: "", silent: true, hold: 3.5, hl: [] }); i++; }
  }
  return o;
}

function checkFilm(o, f, arc) {
  const ok = allowedNumbers(f), problems = [];
  const all = [...(o.hook || []), ...(o.story || []), ...(o.cliff || [])];
  const mayaIn = (f.season || 1) >= 2 || f.day >= 8;
  if (!(o.hook?.length >= 1 && o.hook.length <= 2)) problems.push(`hook needs 1 or 2 lines, got ${o.hook?.length}`);
  if (!(o.story?.length >= 9 && o.story.length <= 15)) problems.push(`story needs 10 to 14 lines, got ${o.story?.length}`);
  if (!(o.cliff?.length >= 1 && o.cliff.length <= 2)) problems.push(`cliff needs 1 or 2 lines, got ${o.cliff?.length}`);
  if ((o.story || []).filter((b) => b.silent).length !== 1) problems.push("exactly one story line must be silent: true");
  const norm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const tail4 = (o.story || []).slice(-5).map((b) => norm(b.say));
  if (!o.answer || !tail4.some((x) => x && (x.includes(norm(o.answer).slice(0, 40)) || norm(o.answer).includes(x.slice(0, 40))))) problems.push("one of the last 4 story lines must answer the riddle, and answer must copy that line");
  if ((o.hook || []).some((b) => b.who !== "narr" || b.silent)) problems.push("the hook is narration only");
  all.forEach((b, i) => {
    const n = String(b.say || "").split(/\s+/).filter(Boolean).length;
    if (!FWHO.includes(b.who)) problems.push(`line ${i + 1}: who must be narr, theo, dev or maya`);
    if (b.who === "maya" && !mayaIn) problems.push(`line ${i + 1}: Maya is not in the story yet`);
    if (!SCENES.includes(b.scene) || (!mayaIn && ["couple", "maya"].includes(b.scene))) problems.push(`line ${i + 1}: scene ${b.scene} not allowed`);
    if (!b.silent && (b.who === "narr" ? n > 28 : n > 14)) problems.push(`line ${i + 1}: too long (${n} words)`);
    if (b.who === "narr" && !b.silent && /\bTheo\b/.test(b.say)) problems.push(`line ${i + 1}: the narrator is Theo himself; say I, not Theo`);
    if (AD.test(String(b.say))) problems.push(`line ${i + 1}: do not mention Ledge Desk, apps, downloads or sign-ups`);
    const text = [b.say, b.big, b.small, b.balance, ...(b.lines || []).flatMap((l) => [l.label, l.value])].join(" ");
    const bad = nums(text).filter((x) => !ok.has(x));
    if (bad.length) problems.push(`line ${i + 1}: figures not in the facts: ${bad.join(", ")}`);
  });
  const narr = all.filter((b) => b.who === "narr" && !b.silent);
  if (narr.filter((b) => ME.test(b.say)).length < narr.length * 0.5) problems.push("tell it in the first person: Theo says I, me, my");
  if (all.filter((b) => b.who !== "narr").length < 2) problems.push("at least 2 dialogue lines");
  for (let i = 1; i < all.length; i++) if (all[i].who !== "narr" && all[i].who === all[i - 1].who) problems.push(`line ${i + 1}: the same speaker twice in a row`);
  if (all.filter((b) => b.scene === "stat").length > 1) problems.push("at most 1 stat scene");
  if (all.filter((b) => SWEAR.test(b.say || "")).length > 1) problems.push("swear at most once");
  const key = arc.words || arc.motif.replace(/^the /, "").split(/\s+/).filter((w) => w.length > 3 && !/^(that|with|from|theo's|meera|hung|door|heavy|labelled)$/i.test(w));
  const motifHits = all.filter((b) => key.some((w) => new RegExp(`\\b${w.replace(/[^a-z]/gi, "")}`, "i").test(b.say || ""))).length;
  if (motifHits < 2) problems.push(`bring back ${arc.motif} at least twice, by name`);
  // From day 23 the story decides the places (a proposal happens in one park).
  if (!weddingDay(f) && !(f.season === 3 && f.day >= PLAN_FROM) && new Set(all.map((b) => b.place)).size < 3) problems.push("use at least 3 different places");
  const seen = new Map();
  all.forEach((b, i) => { const k = norm(b.say); if (b.silent || k.split(" ").length < 6) return; if (seen.has(k)) problems.push(`line ${i + 1} repeats line ${seen.get(k) + 1} word for word: answer the riddle in new words that explain it`); else seen.set(k, i); });
  const said = new Set(nums(all.filter((b) => !b.silent).map((b) => b.say).join(" ")));
  const missing = [...new Set(nums(f.result.big || ""))].filter((x) => Number(x) > 12 && !said.has(x));
  if (missing.length) problems.push(`these figures are never said aloud: ${missing.join(", ")}`);
  const words = all.filter((b) => !b.silent).reduce((a, b) => a + String(b.say).split(/\s+/).length, 0);
  if (words < 120 || words > 270) problems.push(`about 180 to 220 spoken words, got ${words}: ${words < 120 ? "write more story lines and longer narration" : "cut"}`);
  return problems;
}

/** Hand-written fallback in the film style, built from the facts. */
const season3Winter = (f) => (f.season || 1) === 3 && f.day < 19;
function plainFilm(f, arc) {
  const r = f.result, c = f.choice, duo = (f.season || 1) >= 2, sc = duo ? "couple" : "room";
  const bigNums = nums(r.big), k = r.facts.findIndex((x) => nums(x).some((n) => bigNums.includes(n)));
  const snow = season3Winter(f), v = f.day % 4, finale = f.day >= f.of;
  // Four openings, so two fallback days in the same week don't start alike.
  const motif = arc.motif.replace(/Theo's/g, "my");
  const H = [
    [`I made the same promise twice that day. Once to myself. And once to someone who was counting on me.`, ["twice", "promise"], "That was the second promise. The one I actually meant."],
    [`I said I was fine twice that day. Once because it was easy. And once because it was finally true.`, ["twice", "true"], "I'm fine, I said. And that second time, it was true."],
    [`I almost walked away twice that day. Once from the money. And once from the person standing next to me.`, ["twice", "away"], "I didn't walk away. Not from the money, and not from her."],
    [`I went quiet twice that day. Once because I was scared. And once because I didn't need to say anything.`, ["quiet", "scared"], "Nobody said anything. For once, nobody had to."]
  ][v];
  const hook = [{ who: "narr", scene: sc, place: "street", say: H[0], face: "worried", pose: "idle", mface: "neutral", mpose: "idle", hl: H[1] }];
  const story = [
    { who: "narr", scene: sc, place: "room", say: `It started the way everything did that ${snow ? "winter" : "spring"}: with ${motif}, right where I could see it.`, face: "neutral", pose: "idle", mface: "neutral", mpose: "idle", hl: [snow ? "winter" : "spring"] },
    { who: "narr", scene: sc, place: "room", say: `I had a decision to make. ${c.label}.`, face: "worried", pose: "idle", mface: "worried", mpose: "idle" },
    ...r.facts.slice(0, 3).map((x, i) => i === k ? { who: "narr", scene: "stat", place: "store", say: fp(x), big: r.big, small: r.small, bg: "green" } : { who: "narr", scene: sc, place: i ? "store" : "street", say: fp(x), face: "neutral", pose: "idle", mface: "neutral", mpose: "idle" }),
    duo ? { who: "maya", scene: "couple", place: "street", say: "Whatever you choose, choose it with me.", face: "worried", pose: "idle", mface: "happy", mpose: "idle", hl: ["with"] }
      : { who: "dev", scene: "dev", place: "room", say: "Mate. You don't have to do this alone.", face: "sad", pose: "idle", mface: "neutral", mpose: "idle", hl: ["alone"] },
    { who: "theo", scene: sc, place: "street", say: "I know. That's what scares me.", face: "sad", pose: "idle", mface: "worried", mpose: "idle", drop: true },
    { who: "narr", scene: sc, place: "street", silent: true, hold: 4, say: `Theo stands in the ${snow ? "snow" : "street"}, not moving.`, face: "sad", pose: "idle", mface: "sad", mpose: "idle" },
    { who: "narr", scene: sc, place: "room", say: `I looked at ${motif} one more time. And this time, I didn't look away.`, face: "neutral", pose: "idle", mface: "happy", mpose: "idle", hl: ["didn't"] },
    { who: "narr", scene: sc, place: "room", say: H[2], face: "happy", pose: "idle", mface: "happy", mpose: "idle", hl: [] }
  ];
  if (f.event) story.splice(5, 0, { who: "narr", scene: sc, place: "street", say: "And then, out of nowhere: " + f.event.text, face: "shock", pose: "shrug", mface: "shock", mpose: "idle" });
  const cliff = [finale
    ? { who: "narr", scene: sc, place: "street", say: "And that was it. We walked home.", face: "happy", pose: "idle", mface: "happy", mpose: "idle", hl: ["home"] }
    : { who: "narr", scene: sc, place: "room", say: v % 2 ? "I thought that was the end of it. Then somebody knocked on the door." : "Then my phone lit up. And I knew, before I even read it, that it wasn't over.", face: "shock", pose: "idle", mface: "worried", mpose: "idle", hl: ["over"] }];
  return { mood: snow ? "snow" : ["dusk", "gold", "moon", "dawn"][v], hook, story, cliff };
}

function cleanFilm(b) {
  const who = FWHO.includes(b.who) ? b.who : "narr";
  let scene = b.scene;
  if (scene === "stat" && !String(b.big || "").trim()) scene = "room";
  if (who === "dev" && ["room", "couple", "maya"].includes(scene)) scene = "dev";
  if (who === "maya" && ["room", "dev"].includes(scene)) scene = "couple";
  const o = clean({ ...b, who: "coach", scene, cap: "" });
  o.who = who;
  ["place", "drop"].forEach((k) => { if (b[k]) o[k] = b[k]; });
  if (b.silent) { o.silent = true; o.hold = Math.min(5, Math.max(3, Number(b.hold) || 4)); o.loud = false; }
  const words = new Set(String(b.say).split(/\s+/).map((w) => w.replace(/[^A-Za-z']/g, "").toLowerCase()));
  o.hl = (b.hl || []).map((w) => String(w).replace(/[^A-Za-z']/g, "").toLowerCase()).filter((w) => w && words.has(w)).slice(0, 2);
  delete o.stamp; delete o.sticker;
  // The free writers often leave every face neutral and colour no words (29 Dec dry runs): read them from the line.
  const t = String(b.say || "").toLowerCase();
  const feel = /\b(cry|cried|tears|lost|alone|sorry|miss|broke|hurt|gone|never)\b/.test(t) ? "sad"
    : /\b(scared|afraid|worried|nervous|panic|stomach|shaking|careful|fees?|insurance)\b/.test(t) ? "worried"
    : /\b(what|wait|suddenly|stopped|froze|lit up|exploded|gone)\b|!/.test(t) ? "shock"
    : /\b(laugh|smile|smiled|love|proud|happy|finally|home|beautiful|yes)\b/.test(t) ? "happy" : null;
  if (feel && o.face === "neutral") o.face = feel;
  if (feel && o.mface === "neutral") o.mface = feel === "shock" ? "worried" : feel;
  if (!o.hl.length) {
    const EMO = ["twice", "once", "never", "always", "promised", "promise", "alone", "lost", "scared", "proud", "home", "love", "sorry", "last", "first", "everything", "nothing", "together", "wrong", "too"];
    o.hl = [...words].filter((w) => EMO.includes(w)).slice(0, 2);
  }
  return o;
}

const SOFT = /^(use at least 3|bring back|tell it in the first person|one of the last 4|at least 2 dialogue|about 180)/;
async function filmEpisode(f, next) {
  const season = f.season || 1, duo = season >= 2;
  const arc = arcFor(season, f.day);
  // The proposal, the wedding and the last part are written by hand (plan/hand.mjs).
  let o = season === 3 && HAND[f.day] ? structuredClone(HAND[f.day]) : null, why = null, writer = o ? "hand" : "plain", spare = null;
  for (let a = 0; a < 3 && !o; a++) {
    const x = await aiFilm(f, arc, why);
    if (!x) break;
    const p = checkFilm(repairFilm(x, f), f, arc);
    if (!p.length) { o = x; writer = "ai"; } else { why = p.slice(0, 6); console.warn("  rejected:", why.join(" | ")); if (p.every((q) => SOFT.test(q)) && (!spare || p.length < spare.n)) spare = { o: x, n: p.length }; }
  }
  // A script with only matters of taste against it beats the stock fallback (1 Jan writer test: 4 days in 9 fell back).
  if (!o && spare) { o = spare.o; writer = "ai (spare)"; }
  if (!o) o = plainFilm(f, arc);
  const okPlaces = placesFor(f);
  const beats = [...o.hook, ...o.story, ...o.cliff].map(cleanFilm);
  beats.forEach((b, i, a) => { if (!okPlaces.includes(b.place)) b.place = a[i - 1]?.place || okPlaces[0]; });
  // Tears mean more when they are rare: at most three crying lines, the rest worried.
  let sadLeft = 3;
  beats.forEach((b) => { if (b.face === "sad" && sadLeft-- <= 0) b.face = "worried"; });
  let loudLeft = 2, dropLeft = 3, silentSeen = false;
  beats.forEach((b) => {
    if (b.loud && loudLeft-- <= 0) b.loud = false;
    if (b.drop && dropLeft-- <= 0) b.drop = false;
    if (b.silent) { if (silentSeen) { delete b.silent; delete b.hold; } silentSeen = true; }
  });
  // The end card: no voice, a held black frame with "Follow + sub for Part N+1", as in the reference.
  const lastDay = f.day >= f.of || !(f.next || []).length;
  // The last part of a film points at the next film by name ("FOR THE RING"), not at a Part that never comes.
  const nextArc = (ARCS[season] || []).find((x) => x.from === f.day + 1);
  const card = lastDay ? "THE END" : nextArc ? nextArc.title : `PART ${arc.part + 1}`;
  beats.push({ who: "narr", scene: "part", say: "", silent: true, hold: 2.6, card, place: beats.at(-1)?.place });
  const mood = MOODS.includes(o.mood) ? o.mood : "moon";
  const epNo = (season === 3 ? 24 : season === 2 ? 14 : 0) + f.day;
  const episode = { series: "Fix Theo", format: "coach", style: "film", season, day: f.day, of: f.of, score: f.score, cur: "$", food: "Takeout", writer,
    mood, arc: arc.title, part: arc.part, cover: null, set: season === 3 && f.day >= 13 && f.day <= 17 ? "wedding" : undefined,
    facts: f.result.facts, beats };
  const caption = `${arc.title.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())}, Part ${arc.part}.\n\n${f.result.facts.slice(0, 2).join(" ")}\n\n${QUESTIONS[epNo % QUESTIONS.length]}`;
  const pinned = `${lastDay ? "That was the last part. Thank you for watching." : nextArc ? `Tomorrow: ${nextArc.title}, Part 1.` : `Part ${arc.part + 1} tomorrow.`}${lastDay ? "" : " What would you have done in Theo's place?"}`;
  return { episode, state: next, caption, pinned, hashtags: [] };
}

/**
 * state: the saved state; winner: "a" | "b"; counts: {a, b} from comments or null.
 * Returns { episode, state, caption }. After the Season 1 finale, the next call
 * starts Season 2 with Maya's introduction.
 */
export async function writeEpisode(state, winner, counts) {
  if ((state.season || 1) === 1 && state.day >= state.of) {
    INTRO.ACTIONS2 = (await import("./theo.mjs")).ACTIONS2;
    return season2Intro(state);
  }
  if (state.season === 2 && state.day >= state.of) return season3Intro(state);
  const { state: next, facts: f } = advance(state, winner, counts);
  // 24 Dec: the narrator style is the default; THEO_STYLE=coach brings back the coach episodes.
  // 29 Dec: the film style (first person, parts, riddle hook, cliffhanger) is the default;
  // THEO_STYLE=narr brings back Boss narrating, THEO_STYLE=coach the coach episodes.
  const style = process.env.THEO_STYLE || "film";
  if (style === "film") return filmEpisode(f, next, state);
  if (style === "narr") return narrEpisode(f, next, state);
  const season = f.season || 1, duo = season >= 2, open = season === 3;
  let mid = null, why = null, writer = "plain";
  for (let attempt = 0; attempt < 3 && !mid; attempt++) {
    const o = await aiMiddle(f, why);
    if (!o) break;
    const problems = check(o.beats, f);
    if (!problems.length) { mid = o; writer = "ai"; }
    else { why = problems.slice(0, 6); console.warn("  rejected:", why.join(" | ")); }
  }
  // Repairs instead of rejections: a roast stamp never sits on a happy beat, a second
  // picture card in a row puts Theo back on screen, at most two yelled lines.
  let loudLeft = 2;
  const middle = (mid ? mid.beats.map(clean) : plainMiddle(f)).slice(0, 6).map((b, i, a) => {
    if (b.stamp && b.face === "happy") delete b.stamp;
    if (b.who === "dev") b.loud = false;   // Dev is the calm one
    if (b.loud && loudLeft-- <= 0) b.loud = false;
    if (i > 0 && !["room", "dev", "couple", "maya"].includes(b.scene) && b.scene === a[i - 1].scene) return { ...b, scene: b.who === "dev" ? "dev" : "room", face: "shock", pose: "point" };
    return b;
  });
  // The Ledge Desk moment (worded by hand) and Maya's plot scene; the coach says them.
  const pickDesk = deskFor(season, f.day, f.choice.key, state.deskUsed || []);
  const desk = pickDesk ? { who: "coach", ...pickDesk.beat } : null;
  if (pickDesk) next.deskUsed = [...(state.deskUsed || []), pickDesk.id];
  if (desk) middle.splice(Math.min(2, middle.length), 0, desk);
  const plotB = PLOT[season]?.[f.day];
  const plot = plotB ? { who: "coach", ...plotB } : null;
  if (plot) middle.splice(Math.min(desk ? 3 : 2, middle.length), 0, plot);
  // Hand-written moments stay; the AI's lines give way so the middle stays short.
  // 27 Nov: trimming used to drop the last AI lines, which were Dev's and Theo's, leaving a
  // coach monologue. Coach lines go first; Dev and Theo keep at least one line each.
  // 4 Dec (owner: views plateaued): episodes are 25-35 s, so two AI lines plus any hand-written moments.
  const cap = 2 + (desk ? 1 : 0) + (plot ? 1 : 0) + (mid ? 0 : 1);   // the plain script keeps its two facts plus one line
  while (middle.length > cap) {
    const free = (b) => b !== desk && b !== plot && !b.keep;
    const keepOne = (w) => middle.filter((b) => b.who === w).length <= 1;
    let k = middle.findLastIndex((b) => free(b) && b.who === "coach");
    if (k < 0) k = middle.findLastIndex((b) => free(b) && !(b.who === "dev" && keepOne("dev")) && !(b.who === "theo" && keepOne("theo")));
    if (k < 0) k = middle.findLastIndex(free);
    if (k < 0) break;
    middle.splice(k, 1);
  }

  // Theo has just answered the coach, so the middle never opens on Theo.
  if (middle[0]?.who === "theo") { const k = middle.findIndex((b) => b.who !== "theo"); if (k > 0) middle.unshift(...middle.splice(k, 1)); }
  const c = f.choice, tot = counts ? counts.a + counts.b : 0;
  const lo = f.leftover;
  // The hook (first 2 seconds): the coach yells the day's most damning figure at Theo.
  // When Theo is actually doing fine, the yelling is about him still acting broke.
  const hook = lo < 0
    ? { say: `THEO! You are $${-lo} short. Every month!`, cap: `*$${-lo}* SHORT / EVERY MONTH`, stamp: "BROKE" }
    : f.card > 0 && lo < 60
      ? { say: `THEO! You still owe $${f.card} on that card!`, cap: `YOU OWE / *$${f.card}*`, stamp: "STILL OWES" }
      : { say: `THEO! You have $${lo} a month. Why the dry ramen?!`, cap: `*$${lo}* A MONTH. / DRY RAMEN?!`, stamp: "NOT BROKE" };
  const hookFace = ["shock", "worried", "sad", "smug", "shock", "worried"][f.day % 6];
  const opening = [{ who: "coach", loud: true, scene: duo ? "couple" : "room", face: hookFace, pose: f.day % 2 ? "shrug" : "point", mface: "worried", mpose: "idle", ...hook }];
  const pct = tot > 0 ? Math.round(100 * (c.letter === "A" ? counts.a : counts.b) / tot) : 0;
  opening.push(tot >= 20
    ? { who: "theo", scene: "stat", say: `Relax! ${pct}% of you voted ${c.letter}. ${c.label}.`, cap: `*${pct}%* VOTED / *${c.letter}*`, big: `${pct}%`, small: `VOTED ${c.letter}`, bg: "green" }
    : tot > 0
      ? { who: "theo", scene: duo ? "couple" : "room", say: `Relax! You voted ${c.letter}: ${c.label.toLowerCase()}.`, cap: `YOU VOTED / *${c.letter}*`, face: "smug", pose: "point", mface: "happy", mpose: "idle" }
      : { who: "theo", scene: duo ? "couple" : "room", say: `Relax! I've decided. ${c.label}.`, cap: `HIS PLAN: / *${c.label.toUpperCase()}*`, face: "smug", pose: "point", mface: "happy", mpose: "idle" });

  const status = [lo >= 0
    ? { who: "coach", scene: "stat", say: `$${lo} left every month. You. Are not. Broke.`, cap: `*$${lo}* LEFT / NOT BROKE`, big: `$${lo}`, small: "LEFT EACH MONTH", bg: "green" }
    : { who: "coach", loud: true, scene: "stat", say: `And you are STILL $${-lo} short every month!`, cap: `STILL *$${-lo}* / SHORT`, big: `-$${-lo}`, small: "LEFT EACH MONTH", bg: "red" }];
  const finale = !open && (f.day >= f.of || f.next.length === 0);
  const tail = [];
  if (finale && !duo) {
    tail.push({ who: "coach", scene: "room", say: `Fourteen days ago you had $4.12. Your money score is ${f.score} percent.`, cap: `MONEY SCORE / *${f.score}%*`, face: "happy", pose: "wave" });
    tail.push({ who: "theo", scene: "couple", say: "And Maya asked me out. I checked my budget first. I said yes!", cap: "HE SAID / *YES*", face: "happy", pose: "wave", mface: "smug", mpose: "idle", stamp: "BUDGETED" });
    tail.push({ who: "coach", scene: "end", say: "That's season one. Season two: Theo and Maya.", cap: "SEASON *2* / NEXT" });
  } else if (finale) {
    tail.push({ who: "coach", scene: "couple", say: `Ten episodes. Shared bills, a plan, money working for you. Score: ${f.score} percent.`, cap: `MONEY SCORE / *${f.score}%*`, face: "happy", pose: "wave", mface: "happy", mpose: "wave" });
    tail.push({ who: "coach", scene: "end", say: "That's season two. Thanks for fixing Theo with us.", cap: "THANK / *YOU*" });
  } else if (!open && f.next.length === 1) {
    tail.push({ who: "coach", loud: true, scene: duo ? "couple" : "room", say: `Tomorrow is the finale! Last move: ${f.next[0].label.toLowerCase()}!`, cap: "TOMORROW: / *FINALE*", face: "worried", pose: "idle", mface: "happy", mpose: "idle" });
    tail.push({ who: "dev", scene: "end", say: "Follow, or he goes back to ramen.", cap: "FOLLOW / FOR THE *FINALE*" });
  } else {
    // 4 Dec: no vote card (nobody commented, so it showed an empty room); the ending is a reason to follow.
    tail.push({ who: "dev", scene: duo ? "couple" : "dev", say: FOLLOW[f.day % FOLLOW.length], cap: "FOLLOW / *FIX THEO*", face: "worried", pose: "idle", mface: "smug", mpose: "idle" });
  }
  // Cover (4 Dec, owner: every video's first frame looked the same on the profile): the first
  // second carries today's own headline figure on its own colour, and Make uses it as the cover.
  const epNo = (season === 3 ? 24 : season === 2 ? 14 : 0) + f.day;
  const cover = { label: `FIX THEO · EP ${epNo}`, big: f.result.big, small: f.result.small, color: COVER_COLORS[epNo % COVER_COLORS.length] };
  // 19 Dec: the wedding week in Jaipur (Season 3 days 13 to 17) is drawn in the courtyard set.
  const set = season === 3 && f.day >= 13 && f.day <= 17 ? "wedding" : undefined;
  const episode = { series: "Fix Theo", format: "coach", season, day: f.day, of: f.of, score: f.score, cur: "$", food: "Takeout", writer, cover, set,
    facts: f.result.facts, beats: [...opening, ...middle, ...status, ...tail] };
  // Caption (4 Dec): a first line that works for a stranger, the day's facts, one question anyone can
  // answer from their own life, and a comment for the owner to pin. No vote, few hashtags.
  const q = QUESTIONS[epNo % QUESTIONS.length];
  const caption = `${f.result.facts[0]} ${f.result.facts.slice(1, 3).join(" ")}`.trim() + `\n\n${q}`;
  const pinned = `Theo's move today: ${c.label.toLowerCase()}. ${QUESTIONS[(epNo + 5) % QUESTIONS.length]}`;
  return { episode, state: next, caption, pinned, hashtags: [] };
}
