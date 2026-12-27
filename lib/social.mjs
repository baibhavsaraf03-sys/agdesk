/**
 * Bluesky accounts for the WIRE screen's Posts tab. Bluesky's public API is free, open and needs no key
 * (public.api.bsky.app). X/Twitter was considered and left out on purpose (27 Dec, owner's choice): X's
 * terms forbid scraping and its API charges per post read.
 *
 * Only domain handles are listed (e.g. "apnews.com"): Bluesky shows such a handle only when the owner of
 * that web domain has proved it, so the account really is the publisher's. Add an account by its domain
 * handle; run `node scripts/wire-read.mjs --probe` (or Actions -> World wire -> probe) to see which handles
 * answer, and remove any reported as missing.
 *
 * Fields: handle, name, c (ISO numeric country, as lib/sources.mjs), type (as lib/sources.mjs TYPES).
 */
const A = (handle, name, c, type) => ({ handle, name, c, type });

export const ACCOUNTS = [
  // Agencies and wires
  A("apnews.com", "AP News", "840", "wire"),
  A("reuters.com", "Reuters", "826", "wire"),
  A("afp.com", "AFP", "250", "wire"),
  A("bnonews.com", "BNO News", "528", "digital"),
  // United States
  A("nytimes.com", "The New York Times", "840", "paper"),
  A("washingtonpost.com", "The Washington Post", "840", "paper"),
  A("wsj.com", "The Wall Street Journal", "840", "business"),
  A("latimes.com", "Los Angeles Times", "840", "paper"),
  A("bostonglobe.com", "The Boston Globe", "840", "paper"),
  A("usatoday.com", "USA Today", "840", "paper"),
  A("npr.org", "NPR", "840", "public"),
  A("pbs.org", "PBS", "840", "public"),
  A("newshour.bsky.social", "PBS NewsHour", "840", "public"),
  A("cnn.com", "CNN", "840", "tv"),
  A("nbcnews.com", "NBC News", "840", "tv"),
  A("cbsnews.com", "CBS News", "840", "tv"),
  A("abcnews.com", "ABC News", "840", "tv"),
  A("msnbc.com", "MSNBC", "840", "tv"),
  A("bloomberg.com", "Bloomberg", "840", "business"),
  A("cnbc.com", "CNBC", "840", "business"),
  A("fortune.com", "Fortune", "840", "business"),
  A("businessinsider.com", "Business Insider", "840", "business"),
  A("axios.com", "Axios", "840", "digital"),
  A("politico.com", "Politico", "840", "digital"),
  A("semafor.com", "Semafor", "840", "digital"),
  A("propublica.org", "ProPublica", "840", "digital"),
  A("theatlantic.com", "The Atlantic", "840", "paper"),
  A("newyorker.com", "The New Yorker", "840", "paper"),
  A("time.com", "Time", "840", "paper"),
  A("newsweek.com", "Newsweek", "840", "paper"),
  A("vox.com", "Vox", "840", "digital"),
  A("theverge.com", "The Verge", "840", "digital"),
  A("wired.com", "Wired", "840", "digital"),
  A("techcrunch.com", "TechCrunch", "840", "digital"),
  A("arstechnica.com", "Ars Technica", "840", "digital"),
  A("404media.co", "404 Media", "840", "digital"),
  A("foreignpolicy.com", "Foreign Policy", "840", "paper"),
  A("foreignaffairs.com", "Foreign Affairs", "840", "paper"),
  A("theintercept.com", "The Intercept", "840", "digital"),
  A("motherjones.com", "Mother Jones", "840", "paper"),
  A("thehill.com", "The Hill", "840", "digital"),
  A("thebulwark.com", "The Bulwark", "840", "digital"),
  A("lawfaremedia.org", "Lawfare", "840", "digital"),
  A("scotusblog.com", "SCOTUSblog", "840", "digital"),
  A("courthousenews.com", "Courthouse News", "840", "digital"),
  A("statnews.com", "STAT", "840", "digital"),
  A("grist.org", "Grist", "840", "digital"),
  A("insideclimatenews.org", "Inside Climate News", "840", "digital"),
  A("science.org", "Science", "840", "digital"),
  A("nature.com", "Nature", "826", "digital"),
  A("scientificamerican.com", "Scientific American", "840", "digital"),
  A("newscientist.com", "New Scientist", "826", "digital"),
  A("theconversation.com", "The Conversation", "36", "digital"),
  // United Kingdom and Ireland
  A("theguardian.com", "The Guardian", "826", "paper"),
  A("ft.com", "Financial Times", "826", "business"),
  A("economist.com", "The Economist", "826", "business"),
  A("independent.co.uk", "The Independent", "826", "paper"),
  A("channel4.com", "Channel 4", "826", "public"),
  A("channel4news.bsky.social", "Channel 4 News", "826", "public"),
  A("skynews.com", "Sky News", "826", "tv"),
  A("newstatesman.com", "New Statesman", "826", "paper"),
  A("prospectmagazine.co.uk", "Prospect", "826", "paper"),
  A("opendemocracy.net", "openDemocracy", "826", "digital"),
  A("bylinetimes.com", "Byline Times", "826", "digital"),
  A("private-eye.co.uk", "Private Eye", "826", "paper"),
  A("irishtimes.com", "The Irish Times", "372", "paper"),
  A("rte.ie", "RTÉ", "372", "public"),
  A("thejournal.ie", "TheJournal.ie", "372", "digital"),
  // Europe
  A("dw.com", "Deutsche Welle", "276", "public"),
  A("spiegel.de", "Der Spiegel", "276", "paper"),
  A("zeit.de", "Die Zeit", "276", "paper"),
  A("tagesschau.de", "Tagesschau", "276", "public"),
  A("sueddeutsche.de", "Süddeutsche Zeitung", "276", "paper"),
  A("lemonde.fr", "Le Monde", "250", "paper"),
  A("france24.com", "France 24", "250", "public"),
  A("liberation.fr", "Libération", "250", "paper"),
  A("elpais.com", "El País", "724", "paper"),
  A("eldiario.es", "elDiario.es", "724", "digital"),
  A("politico.eu", "Politico Europe", "56", "digital"),
  A("euronews.com", "Euronews", "250", "tv"),
  A("nos.nl", "NOS", "528", "public"),
  A("kyivindependent.com", "The Kyiv Independent", "804", "digital"),
  A("meduza.io", "Meduza", "428", "digital"),
  A("rferl.org", "RFE/RL", "203", "public"),
  A("occrp.org", "OCCRP", "528", "digital"),
  A("bellingcat.com", "Bellingcat", "528", "digital"),
  // Americas, Asia-Pacific, Middle East, Africa
  A("cbc.ca", "CBC News", "124", "public"),
  A("theglobeandmail.com", "The Globe and Mail", "124", "paper"),
  A("abc.net.au", "ABC Australia", "36", "public"),
  A("smh.com.au", "Sydney Morning Herald", "36", "paper"),
  A("rnz.co.nz", "RNZ", "554", "public"),
  A("japantimes.co.jp", "The Japan Times", "392", "paper"),
  A("scmp.com", "South China Morning Post", "344", "paper"),
  A("thehindu.com", "The Hindu", "356", "paper"),
  A("scroll.in", "Scroll", "356", "digital"),
  A("thewire.in", "The Wire", "356", "digital"),
  A("haaretz.com", "Haaretz", "376", "paper"),
  A("timesofisrael.com", "The Times of Israel", "376", "digital"),
  A("972mag.com", "+972 Magazine", "376", "digital"),
  A("middleeasteye.net", "Middle East Eye", "826", "digital"),
  A("aljazeera.com", "Al Jazeera", "634", "state"),
  A("dailymaverick.co.za", "Daily Maverick", "710", "digital"),
  A("mg.co.za", "Mail & Guardian", "710", "paper"),
  A("restofworld.org", "Rest of World", "840", "digital")
];

export const accountByHandle = Object.fromEntries(ACCOUNTS.map((a) => [a.handle, a]));

const API = "https://public.api.bsky.app/xrpc";

async function get(path, timeout = 12000) {
  const r = await fetch(API + path, { headers: { "user-agent": "LedgeDesk/1.0 (+https://ledgedesk.com)" }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

/** Which handles exist: handle -> { did, followers, posts, name } (missing handles are absent). */
export async function profiles(handles) {
  const out = {};
  for (let i = 0; i < handles.length; i += 25) {
    const q = handles.slice(i, i + 25).map((h) => "actors=" + encodeURIComponent(h)).join("&");
    const j = await get("/app.bsky.actor.getProfiles?" + q);
    for (const p of j.profiles || []) out[p.handle] = { did: p.did, followers: p.followersCount || 0, posts: p.postsCount || 0, name: p.displayName || "" };
  }
  return out;
}

/** One account's recent posts (no replies), as { h, t, u, w, link, likes, reposts }. */
export async function postsOf(handle, limit = 30) {
  const j = await get(`/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(handle)}&limit=${limit}&filter=posts_no_replies`);
  const out = [];
  for (const it of j.feed || []) {
    if (it.reason) continue; // reposts of other accounts
    const p = it.post, r = p?.record;
    if (!r || p.author?.handle !== handle) continue;
    const rkey = String(p.uri).split("/").pop();
    const ext = p.embed?.external || p.embed?.media?.external;
    let text = String(r.text || "").replace(/\s+/g, " ").trim();
    if (!text && ext?.title) text = ext.title;
    if (!text) continue;
    out.push({
      h: handle,
      t: text.slice(0, 300),
      u: `https://bsky.app/profile/${handle}/post/${rkey}`,
      w: Date.parse(r.createdAt || p.indexedAt) || Date.now(),
      link: ext?.uri && /^https?:\/\//.test(ext.uri) ? ext.uri : undefined,
      lt: ext?.title ? String(ext.title).slice(0, 200) : undefined,
      likes: p.likeCount || 0,
      reposts: p.repostCount || 0
    });
  }
  return out;
}
