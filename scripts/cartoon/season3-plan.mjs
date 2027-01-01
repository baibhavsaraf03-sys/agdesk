/**
 * Fix Theo Season 3, days 23 to 163 (written 1 Jan 2027; owner: "write theo until basically summer").
 * The days are plain lines in plan/s3-part1.txt and plan/s3-part2.txt (format explained at their top);
 * this file turns them into choices, pairs, story notes and arcs for theo.mjs, story.mjs and write.mjs.
 * Each day names the choice Theo makes (`pick`), because the next day's story follows from it.
 */
import fs from "node:fs";

const cap = (x) => x.toUpperCase();
const dollars = (t) => [...t.matchAll(/\$\d+(?:,\d{3})*(?:\.\d+)?/g)].map((m) => m[0]);
const value = (x) => Number(x.replace(/[$,]/g, ""));

/** The day's headline figure: the largest sum in what he did, else in the setup, else a plain count. */
const SAID = { 57: ["$27.50", "FROM EVERY REPAIR"], 161: ["$0", "WHAT THE WORDS COST"], 163: ["$4.12", "WHERE IT STARTED"] };
function headline(what, setup, label, day) {
  if (SAID[day]) return { big: SAID[day][0], small: SAID[day][1] };
  for (const t of [what, setup]) {
    const d = dollars(t).filter((x) => value(x) > 0);
    if (d.length) return { big: d.sort((a, b) => value(b) - value(a))[0], small: cap(label) };
  }
  const n = `${what} ${setup}`.match(/(?<![$\d.,])(\d+(?:,\d{3})*) ([a-z]{4,})/);
  return n ? { big: cap(`${n[1]} ${n[2]}`), small: cap(label) } : { big: "$0", small: cap(label) };
}

const r2 = (x) => Math.round(x * 100) / 100;
/** c cost, g gain, k extra off the card (negative: put on it), m monthly saving, i monthly pay, o monthly bills. */
function effect(s, code) {
  let onCard = 0;
  for (const m of code.matchAll(/([cgkmio])(-?\d+(?:\.\d+)?)/g)) {
    const v = Number(m[2]);
    if (m[1] === "c") { const own = Math.min(Math.max(s.savings, 0), v); s.savings = r2(s.savings - own); s.card = r2((s.card || 0) + v - own); onCard += v - own; }
    if (m[1] === "g") s.savings = r2(s.savings + v);
    if (m[1] === "k") s.card = r2(Math.max(0, (s.card || 0) - v));
    if (m[1] === "m" || m[1] === "o") s.monthly = Math.max(0, (s.monthly || 0) + v);
    if (m[1] === "i") s.income += v;
  }
  return Math.round(onCard);
}

export const PLAN_ARCS = [], PLAN_NOTES = {}, PLAN_ACTIONS = {}, PLAN_PAIRS = [];
export const PLAN_FROM = 23;

let arc = null, day = 0;
for (const file of ["s3-part1.txt", "s3-part2.txt"]) {
  for (const line of fs.readFileSync(new URL(`./plan/${file}`, import.meta.url), "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const f = line.split(" | ").map((x) => x.trim());
    if (line.startsWith("@")) {
      const [, from, title] = f[0].match(/^@ (\d+) (.+)$/);
      if (day && Number(from) !== day + 1) throw new Error(`Season 3 plan: ${title} starts on day ${from}, expected ${day + 1}`);
      day = Number(from) - 1;
      arc = { from: Number(from), to: 0, title, motif: f[1], words: f[2].split(","), about: f[3] };
      PLAN_ARCS.push(arc);
      continue;
    }
    day += 1; arc.to = day;
    if (f.length !== 11) throw new Error(`Season 3 plan: day ${day} has ${f.length} fields, expected 11`);
    let [note, setup, aLabel, aWhat, aElse, aFx, bLabel, bWhat, bElse, bFx, pick] = f;
    const n = day;
    const all = note.match(/^all:(.*?);; /);
    if (all) note = note.slice(all[0].length);
    PLAN_NOTES[day] = note;
    const make = (label, what, other, fx, chosen, wise) => ({
      label, points: wise ? 4 : 1, pick: chosen, jokes: [],
      apply(s) {
        const income = all?.[1].match(/set income (\d+)/);
        if (income) s.income = Number(income[1]);
        if (all) effect(s, all[1].replace(/set income \d+/, ""));
        // What is left of a month's pay, a day at a time (earlier Season 3 days never added any).
        const spare = (s.income + (s.side || 0) - 2650 - (s.monthly || 0)) / 30;
        s.savings = r2(s.savings + Math.min(30, Math.max(6, spare)));
        const onCard = effect(s, fx);
        const facts = [setup, what, other].filter((x) => !/the (?:other|brave|careful) choice/.test(x));   // "X was the other choice" has nothing to tell
        if (onCard >= 20) facts.push(`Savings could not cover all of it, so $${onCard.toLocaleString("en-US")} went on the credit card at 24.9%.`);
        return { ...headline(what, setup, label, n), facts };
      }
    });
    PLAN_ACTIONS[`d${day}a`] = make(aLabel, aWhat, bElse, aFx, pick === "a", true);
    PLAN_ACTIONS[`d${day}b`] = make(bLabel, bWhat, aElse, bFx, pick === "b", false);
    PLAN_PAIRS.push([`d${day}a`, `d${day}b`]);
  }
}
