/** Turns a fact about Theo ("Theo pays $40 and keeps his jacket") into his own voice, for the hand-written fallback. */
const IRR = { has: "have", is: "am", was: "was", does: "do", goes: "go", "doesn't": "don't", "isn't": "am not", "can't": "can't", "didn't": "didn't" };
const NOT_VERB = new Set("phones parts others tools shoes shirts repairs heaters doors boxes neighbours screens coffees cats kids parents hours weeks months groceries names keys letters calls-noun sandwiches grants moms customers volunteers this its his yes always thanks less towards across perhaps trains eggs chairs grants terms".split(" "));
// Sentences where "he" or "they" is somebody else: written out.
const EXACT = [
  ["The till at Cell City is $400 short, on", "The till at Cell City is $400 short, on a night when only I had the key."],
  ["Theo buys his brother his first suit", "I buy my brother his first suit for $90."],
  ["Theo talks an old man out", "I talk an old man out of a $900 phone and into fixing his old one for $60, and miss the $200 bonus by 1 phone."],
  ["Cell City is closing the store in 2 weeks", "Cell City is closing the store in 2 weeks, and all 7 of us are losing our jobs."],
  ["Theo bought 30 cheap screens", "I bought 30 cheap screens at $22 each, $660, and they keep failing."],
  ["A supplier offers proper screens", "A supplier offers proper screens at $50 each, or $42 each if I buy 25."],
  ["Theo takes the $312", "I take the $312, and write down all the names I can find, to fix their phones for free."],
  ["Theo gives Leo 8 more hours", "I give Leo 8 more hours a week at $18, $144 a week, so he earns it himself."],
  ["Theo, Maya and Leo spend a Sunday", "Maya, Leo and I spend a Sunday phoning 52 people to tell them they can claim."],
  ["9 people on the block", "9 people on the block have been called, and they have lost $7,400 between them."],
  ["Theo goes back, says sorry", "I go back, say sorry, and ask Sunil for $3,000 towards the food, as family."],
  ["Maya's father offers $15,000", "Maya's father offers $15,000, which is everything he has saved for the day."],
  ["Theo says no to the $200,000", "I say no to the $200,000, and ask Arjun to bring his drums instead."],
  ["Theo and Leo fit the $95", "Leo and I fit the $95 part ourselves, by the road, with a video that keeps freezing."],
  ["They fill the form in themselves", "We fill the form in ourselves, for $0, and it finds Leo $2,500 a year."],
  ["Theo and Maya have $2,300", "Maya and I have $2,300 saved for the wedding between us."],
  ["Theo and Maya list every debt", "Maya and I list every debt and every account on one page, and agree who pays the $260 if one of us can't."],
  ["Flights to England", "Flights to England are $610 if they are booked now."],
  ["Dev tells the truth", "Dev tells the truth: he teaches chess to 40 kids a week, and has never said so because nobody asked."],
  ["The hour costs $150, and Theo", "The hour costs $150, and I pay half, $75."],
  ["The chess club has run", "The chess club has run for 3 years on $0, because Dev pays for it himself."],
  ["All 12 flats put in $150", "All 12 flats put in $150 each, and Maya and I find ours."],
  ["Dev has sold his bike", "Dev has sold his bike for $220 to pay his share."],
  ["They need more evidence", "They need more evidence, and 1 more form with a $375 fee."],
  ["Theo asks Dev to be his best man", "I ask Dev to be my best man, and hand him back the red cap, cleaned for $8."],
  ["Coach Brenda says the gym", "Coach Brenda says the gym is ours if it rains, for $0, and everyone must do one pull-up."],
  ["Anjali's wedding cost", "Anjali's wedding cost $6,000,000, and mine is at about $3,300."],
  ["Theo pretends not to see him", "I pretend not to see him, and break a $50 screen with my thumb."],
  ["Theo gives him the sofa", "I give him the sofa for 2 nights, and lay down 1 rule: he talks to Mom first."],
  ["Theo hands all $1,600", "I hand all $1,600 to Leo, for his first term."],
  ["The bill drops to $1,010, and Theo and Leo", "The bill drops to $1,010, and Leo and I put $200 down together, $100 each."],
  ["Theo moves 25%", "I move 25% of every repair the same day, so $27.50 of each $110 is never mine."],
  ["Theo asks, and learns the bill", "I ask, and learn the bill is my mother's, not mine, so I do not sign."]
];
const base = (v) => IRR[v] || (/(ch|sh|ss|x|zz|o)es$/.test(v) ? v.slice(0, -2) : /[^aeiou]ies$/.test(v) ? v.slice(0, -3) + "y" : /s$/.test(v) && !/ss$/.test(v) ? v.slice(0, -1) : v);
/** "I hires the car" -> "I hire the car": a free writer sometimes copies a fact's verb as it stands. */
export const mendI = (x) => String(x).replace(/\bI ((?:quietly |still |also |just |then )?)([a-z]{2,}s)\b/g, (m, adv, v) => /^(was|is|always|as|this|its|perhaps|sometimes|nevertheless|besides|guess|miss|pass|press|toss|cross|dress|kiss|confess|discuss|express|stress|possess|bus)$/.test(v) || NOT_VERB.has(v) ? m : `I ${adv}${base(v)}`);
export function firstPerson(x) {
  return String(x).split(/(?<=[.!?]) /).map((s) => {
    const exact = EXACT.find(([a]) => s.startsWith(a));
    if (exact) return exact[1];
    const we = /^(They|Theo and (?:Maya|Leo|Dev)|Theo, [A-Z][^.]*? and [A-Z]\w+)\b/;
    if (we.test(s)) s = s.replace(/^They\b/, "We").replace(/^Theo and (\w+)/, "$1 and I").replace(/^Theo, (\w+) and (\w+)/, "$1, $2 and I").replace(/^Theo, (\w+), (\w+) and (\w+)/, "$1, $2, $3 and I");
    else if (/^(Theo|He) /.test(s) && !/^Theo's/.test(s)) {
      s = s.replace(/^(?:Theo|He) ((?:quietly|still|also) )?([^\s,]+)/, (m, adv, v) => `I ${adv || ""}${base(v)}`);
      s = s.replace(/(, and then|, then|, and|,| and| but| then) ([a-z']+s|has|is|does)\b/g, (m, j, v) => NOT_VERB.has(v) ? m : `${j} ${base(v)}`);
    }
    s = s.replace(/\b(if|and|ago|but|when|When|because|that|as|while|before|after|until) Theo (\w+)/g, (m, j, v) => `${j} I ${base(v)}`);
    return s.replace(/\bhimself\b/g, "myself").replace(/\bTheo's\b/g, "my").replace(/^my\b/, "My").replace(/\bfor Theo\b/g, "for me").replace(/\b(gives|costs|gets|earns|asks|tells|make|get|got|cost|stops|earn|offers|want|wants|hands) Theo\b/g, "$1 me").replace(/\bTheo (has|is|does|was|needs|owes|goes|wants|will|who)\b/g, (m, v) => `I ${v === "who" ? "who" : v === "needs" ? "need" : v === "owes" ? "owe" : v === "wants" ? "want" : base(v)}`)
      .replace(/\bhe (\w+(?:'t)?)\b/g, (m, v) => `I ${base(v)}`).replace(/^He /, "I ").replace(/\bhis\b/g, "my").replace(/\bhim\b/g, "me").replace(/\bTheo\b/g, "me").replace(/^me\b/, "I")
      .replace(/\btheir\b/g, "our").replace(/\bthey\b/g, "we");
  }).join(" ");
}
