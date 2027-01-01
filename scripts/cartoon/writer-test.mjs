import * as T from "./theo.mjs"; import { writeEpisode } from "./write.mjs";
const want = [24, 54, 84, 96, 110, 126, 133, 147, 159, 161];
let s = { ...T.START, season: 3, day: 22, of: 22, score: 90, savings: 600, card: 1400, monthly: 200, rent: 900, history: [], done3: [], vote: T.PAIRS3[21] };
while (s.vote.length) {
  const pick = T.ACTIONS3[s.vote[0]].pick ? "a" : "b";
  if (!want.includes(s.day + 1)) { s = T.advance(s, pick).state; continue; }
  const r = await writeEpisode(s, pick, null); s = r.state;
  console.log(`\n=== DAY ${r.episode.day} ${r.episode.arc} ${r.episode.part} writer=${r.episode.writer} mood=${r.episode.mood}`);
  r.episode.beats.forEach((b) => console.log(`${b.who}${b.silent ? " (silent)" : ""} [${b.scene}/${b.place}] ${b.say}${b.big ? " <" + b.big + ">" : ""}${b.card || ""}`));
}
