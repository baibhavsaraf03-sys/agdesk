#!/usr/bin/env node
/**
 * Live TV and podcasts (lib/media.mjs). For each TV channel: is a live video on now, and may it be
 * embedded? For each podcast: its feed (Apple's directory) and latest episodes. Publishes zone "raw_media" (kept out of /api/feed)
 * in market_reads, served by /api/media. Runs with the World wire job every hour. Never fails the run.
 *
 *   node scripts/media-read.mjs           normal run
 *   node scripts/media-read.mjs --probe   print what it found, no database
 */
import { createClient } from "@supabase/supabase-js";
import { TV, PODCASTS } from "../lib/media.mjs";

const PROBE = process.argv.includes("--probe");
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const db = !PROBE && url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
const prev = db ? (await db.from("market_reads").select("payload").eq("zone", "raw_media").maybeSingle()).data?.payload : null;

async function text(u, headers = {}, timeout = 15000) {
  const r = await fetch(u, { headers: { "user-agent": UA, "accept-language": "en-GB,en;q=0.9", ...headers }, signal: AbortSignal.timeout(timeout), redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
const dec = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
const strip = (s) => dec(dec(s)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// 1. TV: open each channel's /live page; keep it if a live, embeddable video is on.
async function channel(c) {
  const html = await text(`https://www.youtube.com/channel/${c.id}/live`, { cookie: "CONSENT=YES+cb; SOCS=CAI" });
  // The /live page is a watch page when the channel is on air. YouTube's markup varies (sometimes no
  // canonical link or title in the HTML), so read the player data it embeds, then fall back to patterns.
  let pr = null;
  const m0 = html.indexOf("ytInitialPlayerResponse = {");
  if (m0 >= 0) {
    const start = html.indexOf("{", m0);
    let depth = 0, end = -1, inStr = false, esc = false;
    for (let i = start; i < html.length && i < start + 3e6; i++) {
      const ch = html[i];
      if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true; else if (ch === "{") depth++; else if (ch === "}") { if (--depth === 0) { end = i + 1; break; } }
    }
    try { if (end > 0) pr = JSON.parse(html.slice(start, end)); } catch {}
  }
  const vd = pr?.videoDetails;
  const vid = (vd?.videoId && /^[\w-]{11}$/.test(vd.videoId) ? vd.videoId : null)
    || (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/) || [])[1]
    || (html.match(/"videoDetails":\{"videoId":"([\w-]{11})"/) || [])[1];
  const live = vd ? !!(vd.isLive || vd.isLiveContent && pr?.microformat?.playerMicroformatRenderer?.liveBroadcastDetails?.isLiveNow) : (/"isLiveNow":true/.test(html) || /"isLive":true/.test(html));
  if (!vid && PROBE) { console.log(`  debug ${c.name}: player data ${pr ? "yes, video " + (vd?.videoId || "none") : "no"}, ${html.length} bytes, title "${(html.match(/<title>([^<]*)/) || [])[1]}", canonical ${(html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1]}, consent ${/consent\.youtube|before you continue/i.test(html)}`); }
  const embed = pr?.playabilityStatus ? pr.playabilityStatus.playableInEmbed !== false : !/"playableInEmbed":false/.test(html);
  // Three answers: live (we know the video), off (YouTube showed the channel page, so nothing is on air),
  // or unknown (YouTube answered with a sign-in or bot check instead, which happens to GitHub's servers).
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || "";
  const state = vid && live ? "live" : /\/channel\/|\/@/.test(canon) ? "off" : "unknown";
  const title = vd?.title || dec((html.match(/<meta name="title" content="([^"]*)"/) || [])[1] || "");
  return { ...c, state, status: pr?.playabilityStatus?.status || null, video: state === "live" ? vid : null, live: state === "live", embed, title: title.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 140) };
}
const tv = [];
for (let i = 0; i < TV.length; i += 6) {
  const got = await Promise.all(TV.slice(i, i + 6).map((c) => channel(c).catch((e) => ({ ...c, video: null, live: false, embed: false, err: e.message }))));
  tv.push(...got);
}
const onAir = tv.filter((c) => c.live && c.embed);
console.log(`tv states: ${["live", "off", "unknown"].map((k) => k + " " + tv.filter((c) => c.state === k).length).join(", ")}${tv.find((c) => c.status) ? "; YouTube status " + [...new Set(tv.map((c) => c.status).filter(Boolean))].join("/") : ""}`);
console.log(`tv: ${onAir.length} of ${TV.length} channels live and embeddable`);
for (const c of tv) if (!(c.live && c.embed)) console.log(`  off: ${c.name.padEnd(24)} ${c.err || (!c.video ? "no live video" : !c.live ? "not live" : "embedding blocked")}`);

// 2. Podcasts: find each feed through Apple's directory (kept from the last run), read the latest episodes.
const oldFeeds = Object.fromEntries((prev?.podcasts || []).map((p) => [p.name, p.feed]));
async function findFeed(name, hint) {
  if (oldFeeds[name]) return { feed: oldFeeds[name] };
  const j = JSON.parse(await text(`https://itunes.apple.com/search?media=podcast&entity=podcast&limit=8&term=${encodeURIComponent(name)}`));
  const norm = (s) => String(s || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const by = (r) => !hint || norm(r.artistName).includes(norm(hint));
  const res = j.results || [];
  const hit = res.find((r) => norm(r.collectionName) === norm(name) && by(r)) || res.find((r) => norm(r.collectionName).includes(norm(name)) && by(r)) || (!hint && res.find((r) => norm(r.collectionName).startsWith(norm(name))));
  if (!hit?.feedUrl) throw new Error("not in Apple's directory");
  return { feed: hit.feedUrl, publisher: hit.artistName, art: hit.artworkUrl600 || hit.artworkUrl100 };
}
function dur(s) {
  if (!s) return null;
  if (/^\d+$/.test(s)) return +s;
  const p = s.split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : null;
}
async function show([name, topic, hint]) {
  const f = await findFeed(name, hint);
  const xml = await text(f.feed, {}, 20000);
  const head = xml.split(/<item[\s>]/i)[0];
  const art = (head.match(/<itunes:image[^>]*href=["']([^"']+)["']/i) || [])[1] || (head.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>/i) || [])[1] || f.art;
  const link = dec((head.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "");
  const publisher = strip((head.match(/<itunes:author>([\s\S]*?)<\/itunes:author>/i) || [])[1] || f.publisher || "");
  const eps = [];
  for (const b of (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, 8)) {
    let audio = (b.match(/<enclosure[^>]*url=["']([^"']+)["']/i) || [])[1];
    if (!audio) continue;
    audio = dec(audio).replace(/^http:\/\//i, "https://");
    eps.push({
      t: strip((b.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]).slice(0, 200),
      w: Date.parse(dec((b.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1])) || null,
      a: audio,
      d: dur(dec((b.match(/<itunes:duration>([\s\S]*?)<\/itunes:duration>/i) || [])[1])),
      s: strip((b.match(/<itunes:summary>([\s\S]*?)<\/itunes:summary>/i) || b.match(/<description>([\s\S]*?)<\/description>/i) || [])[1]).slice(0, 320)
    });
  }
  if (!eps.length) throw new Error("no playable episodes");
  return { name, topic, publisher: publisher.slice(0, 80), feed: f.feed, art: art ? dec(art).replace(/^http:\/\//i, "https://") : null, link, episodes: eps };
}
const podcasts = [];
for (let i = 0; i < PODCASTS.length; i += 6) {
  const got = await Promise.all(PODCASTS.slice(i, i + 6).map((p) => show(p).catch((e) => { console.log(`  podcast missing: ${p[0]} (${e.message})`); return null; })));
  podcasts.push(...got.filter(Boolean));
}
console.log(`podcasts: ${podcasts.length} of ${PODCASTS.length} shows, ${podcasts.reduce((a, p) => a + p.episodes.length, 0)} episodes`);

if (PROBE) {
  for (const c of onAir) console.log(`  live: ${c.name} -> ${c.video} ${c.title}`);
  for (const p of podcasts) console.log(`  ${p.name} (${p.publisher}): ${p.episodes[0].t} [${new Date(p.episodes[0].w || 0).toISOString().slice(0, 10)}]`);
  process.exit(0);
}
if (!db) { console.log("::warning::Media: no database credentials; nothing published"); process.exit(0); }
const payload = { at: new Date().toISOString(), tv, podcasts: podcasts.length ? podcasts : prev?.podcasts || [] };
const { error } = await db.from("market_reads").upsert(
  { zone: "raw_media", phase: "hourly", stamp: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC", payload, updated_at: new Date().toISOString() },
  { onConflict: "zone" }
);
console.log(error ? `::warning::Media: database write failed: ${error.message}` : `published media: ${(JSON.stringify(payload).length / 1024).toFixed(0)} KB`);
