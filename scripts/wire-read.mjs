#!/usr/bin/env node
/**
 * World wire (WIRE screen): reads every feed in lib/sources.mjs, keeps the last 36 hours, groups the
 * headlines into stories (lib/wire.mjs), counts which countries are in the news, and asks a free
 * writer for a neutral two-line summary of the biggest stories (headlines only, no figures added).
 * Publishes to Supabase market_reads as zone "raw_wire", which /api/feed leaves out (too big to send
 * every visitor on every screen) and /api/wire serves to the WIRE screen alone.
 * Runs as a job of the hourly Market reads workflow. Never fails the run.
 *
 *   node scripts/wire-read.mjs           normal run
 *   node scripts/wire-read.mjs --probe   no database: list which feeds answer, and the top stories
 */
import { createClient } from "@supabase/supabase-js";
import { rss } from "../lib/news.mjs";
import { SOURCES, COUNTRIES } from "../lib/sources.mjs";
import { cluster, mentions, keywords } from "../lib/wire.mjs";
import { ACCOUNTS, profiles, postsOf } from "../lib/social.mjs";
import { geminiJson, groqJson, GROQ_FEED_MODELS } from "../lib/providers.mjs";
import { HOUSE_STYLE, tidy } from "../lib/house-style.mjs";

const PROBE = process.argv.includes("--probe");
const KEEP = 36 * 3600e3, PER_SOURCE = 25, CONCURRENCY = 24;
const now = Date.now();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const db = !PROBE && url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
const prev = db ? (await db.from("market_reads").select("payload").eq("zone", "raw_wire").maybeSingle()).data?.payload : null;

// 1. Read every feed, two dozen at a time.
const health = {}, items = [];
let next = 0;
async function worker() {
  while (next < SOURCES.length) {
    const s = SOURCES[next++];
    const t0 = Date.now();
    try {
      const got = await rss(s.urls, PER_SOURCE);
      let kept = 0;
      for (const g of got) {
        const w = Date.parse(g.when) || now;
        if (now - w > KEEP || w > now + 3600e3) continue;
        items.push({ s: s.id, t: g.title.replace(/\s+/g, " ").trim().slice(0, 220), u: g.url, w, ...(g.img ? { i: g.img } : {}) });
        kept++;
      }
      health[s.id] = { ok: true, n: kept, ms: Date.now() - t0 };
    } catch (e) {
      health[s.id] = { ok: false, err: String(e.message).slice(0, 140) };
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

// Duplicate links (several sections of one outlet) count once.
const seenU = new Set();
const uniq = items.filter((x) => { const k = x.u || x.s + x.t; if (seenU.has(k)) return false; seenU.add(k); return true; });
const ok = SOURCES.filter((s) => health[s.id]?.ok);
console.log(`feeds: ${ok.length} of ${SOURCES.length} answered, ${uniq.length} headlines in the last 36 hours`);
const countriesOk = new Set(ok.map((s) => s.c));
console.log(`countries with a working source: ${countriesOk.size}`);

// 2. Stories.
const srcInfo = Object.fromEntries(SOURCES.map((s) => [s.id, { type: s.type, c: s.c, region: COUNTRIES[s.c]?.[1] }]));
const stories = cluster(uniq, srcInfo).filter((st, i) => st.n >= 2 || i < 400).slice(0, 300);
// A picture for each story: the first outlet that offers one, agencies and public broadcasters first.
for (const st of stories) { const x = st.items.find((y) => y.i); if (x) st.img = { u: x.i, s: x.s, a: x.u }; }
console.log(`pictures: ${uniq.filter((x) => x.i).length} headlines carry one; ${stories.filter((s) => s.n >= 2 && s.img).length} of ${stories.filter((s) => s.n >= 2).length} stories have one`);
console.log(`stories: ${stories.length}, covered by 3 or more outlets: ${stories.filter((s) => s.n >= 3).length}`);

// 3. Countries in the news: headlines mentioning each, and its biggest stories.
const byCountry = {};
for (const x of uniq) for (const c of mentions(x.t)) (byCountry[c] ||= { n: 0, top: [] }).n++;
stories.forEach((st, i) => { for (const [c] of st.countries) { const b = byCountry[c]; if (b && b.top.length < 6) b.top.push(i); } });

// 4. Summaries for the biggest stories, free writers only, kept from the last run when the story is the same.
const old = Object.fromEntries((prev?.stories || []).filter((s) => s.sum).map((s) => [s.key, s.sum]));
const SCHEMA = { type: "object", properties: { summary: { type: "string" }, angles: { type: "string" } }, required: ["summary", "angles"] };
async function summarise(st) {
  const lines = st.items.slice(0, 14).map((x) => { const s = SOURCES.find((y) => y.id === x.s); return `- ${s?.name} (${COUNTRIES[s?.c]?.[0] || ""}, ${s?.type}): ${x.t}`; }).join("\n");
  const system = HOUSE_STYLE + " You summarise how a news story is being reported, using only the headlines given. Never add facts, figures, names or causes that are not in the headlines. Neutral, no opinion.";
  const prompt = `Headlines about one story, with each outlet's country and type:\n${lines}\n\nWrite "summary": two short sentences on what happened, from what the headlines agree on. Write "angles": one sentence on how the framing differs between outlets or countries (what some stress that others do not); if they all frame it the same way, say so plainly.`;
  const tries = [
    ...["gemini-flash-lite-latest", "gemini-flash-latest"].map((model) => () => geminiJson({ model, system, prompt, schema: SCHEMA, maxTokens: 600 })),
    ...(process.env.GROQ_API_KEY ? GROQ_FEED_MODELS.map(({ model, tpm }) => () => groqJson({ model, tpm, system, prompt, schema: SCHEMA, maxTokens: 600 })) : [])
  ];
  for (const t of tries) { try { const o = await t(); if (o?.summary) return tidy({ s: o.summary, a: o.angles }); } catch {} }
  return null;
}
let written = 0;
for (const st of stories.slice(0, 12)) {
  if (st.n < 4) continue;
  if (old[st.key]) { st.sum = old[st.key]; continue; }
  if (PROBE || !process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) continue;
  const sum = await summarise(st);
  if (sum) { st.sum = sum; written++; }
}
console.log(`summaries: ${written} new, ${stories.filter((s) => s.sum).length} in all`);

// 5. Bluesky posts from publishers' verified domain accounts (free public API, no key).
const posts = [], social = {};
try {
  const found = await profiles(ACCOUNTS.map((a) => a.handle));
  const live = ACCOUNTS.filter((a) => found[a.handle]);
  let ni = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (ni < live.length) {
      const a = live[ni++];
      try {
        const got = (await postsOf(a.handle, 60)).filter((x) => now - x.w < KEEP && x.w < now + 3600e3);
        posts.push(...got);
        social[a.handle] = { ok: true, n: got.length, followers: found[a.handle].followers };
      } catch (e) { social[a.handle] = { ok: false, err: String(e.message).slice(0, 100), followers: found[a.handle].followers }; }
    }
  }));
  for (const a of ACCOUNTS) if (!found[a.handle]) social[a.handle] = { ok: false, err: "no such account" };
} catch (e) { console.log(`::warning::World wire: Bluesky unreachable: ${e.message}`); }
posts.sort((a, b) => b.w - a.w);
const postsKept = posts.slice(0, 400);
console.log(`bluesky: ${Object.values(social).filter((x) => x.ok).length} of ${ACCOUNTS.length} accounts answered, ${posts.length} posts in the last 36 hours`);
// Posts that belong to a story: share at least three of its core words (or two names).
const storyWords = stories.map((st) => { const m = new Map(); for (const it of st.items) for (const [w, wt] of keywords(it.t)) m.set(w, Math.max(m.get(w) || 0, wt)); return m; });
for (const p of postsKept) {
  const k = keywords(p.lt ? p.t + " " + p.lt : p.t);
  let best = -1, bestN = 0;
  stories.forEach((st, i) => { if (st.n < 2) return; let n = 0, strong = 0; for (const [w, wt] of k) if (storyWords[i].has(w)) { n++; if (wt === 2) strong++; } if ((n >= 3 || strong >= 2 && n >= 2) && n > bestN) { best = i; bestN = n; } });
  if (best >= 0) { p.st = stories[best].key; (stories[best].posts ||= []).push(p.u); }
}
console.log(`posts linked to stories: ${postsKept.filter((p) => p.st).length}`);

// 6. Latest stream: the newest 400 headlines.
const latest = [...uniq].sort((a, b) => b.w - a.w).slice(0, 400);

if (PROBE) {
  console.log("\nfeeds that failed:");
  for (const s of SOURCES) if (!health[s.id]?.ok) console.log(`  ${s.id.padEnd(16)} ${s.name.padEnd(34)} ${health[s.id]?.err}`);
  console.log("\ntop stories:");
  for (const st of stories.slice(0, 25)) console.log(`  ${String(st.n).padStart(3)} outlets  ${st.title.slice(0, 100)}  [${st.countries.map(([c]) => COUNTRIES[c]?.[0] || c).join(", ")}]`);
  console.log("\nbluesky accounts missing or failing:", ACCOUNTS.filter((a) => !social[a.handle]?.ok).map((a) => `${a.handle} (${social[a.handle]?.err || "?"})`).join(", ") || "none");
  console.log("bluesky busiest:", Object.entries(social).filter(([, v]) => v.ok).sort((a, b) => b[1].n - a[1].n).slice(0, 15).map(([h, v]) => `${h} ${v.n}`).join(", "));
  for (const p of postsKept.slice(0, 8)) console.log(`  post ${p.h}: ${p.t.slice(0, 100)}${p.st ? "  [story]" : ""}`);
  console.log("\nmost mentioned countries:", Object.entries(byCountry).sort((a, b) => b[1].n - a[1].n).slice(0, 15).map(([c, v]) => `${COUNTRIES[c]?.[0] || c} ${v.n}`).join(", "));
  process.exit(0);
}
if (!db) { console.log("::warning::World wire: no database credentials; nothing published"); process.exit(0); }

const payload = {
  at: new Date().toISOString(),
  sources: SOURCES.map((s) => ({ id: s.id, name: s.name, c: s.c, type: s.type, ok: !!health[s.id]?.ok, n: health[s.id]?.n || 0 })),
  stories: stories.map((st) => ({ key: st.key, title: st.title, n: st.n, first: st.first, last: st.last, countries: st.countries, types: st.types, regions: st.regions, sum: st.sum, img: st.img, items: st.items, posts: st.posts })),
  byCountry, latest,
  social: ACCOUNTS.map((a) => ({ ...a, ok: !!social[a.handle]?.ok, n: social[a.handle]?.n || 0, followers: social[a.handle]?.followers || 0 })),
  posts: postsKept
};
const { error } = await db.from("market_reads").upsert(
  { zone: "raw_wire", phase: "hourly", stamp: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC", payload, updated_at: new Date().toISOString() },
  { onConflict: "zone" }
);
if (error) console.log(`::warning::World wire: database write failed: ${error.message}`);
else console.log(`published: ${payload.stories.length} stories, ${latest.length} latest, ${(JSON.stringify(payload).length / 1024).toFixed(0)} KB`);
