/**
 * Free news ingestion.
 *
 * This exists to remove the only real running cost in the project. The
 * scheduled reads used to call a billed web-search tool a dozen times each,
 * sixteen times a day, which was nearly all of the spend — and the searching,
 * not the writing, was what we were paying for.
 *
 * So we do the gathering ourselves. GDELT indexes world news openly, with no
 * key and no quota worth worrying about. Central banks publish their own
 * decisions on RSS. Between those and the verified figures in quotes.mjs, the
 * model is handed its material and only has to interpret it, which is the part
 * worth paying a model for — and at this volume, on a free tier, that is free.
 *
 * The honest trade: headlines and summaries are thinner than a search engine's
 * full page text. The reads are built to cope, by saying what they could not
 * confirm rather than filling the gap.
 */

// GDELT is often slow when it does answer. Nine seconds cut off responses
// that would have arrived; the binding constraint is its per-address rate
// limit, not latency, so patience per request costs nothing.
import { AI_TRADE_RE } from "./doomsday.js";

const TIMEOUT_MS = Number(process.env.NEWS_TIMEOUT_MS || 20000);

async function getText(url, timeout = TIMEOUT_MS) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctl.signal,
      headers: {
        accept: "application/json, application/rss+xml, application/xml, text/xml, */*",
        // Publishers' CDNs 403 unfamiliar agents — agriculture.com and agweb
        // both refused "ag-desk/1.0". This is a plain browser string, which
        // is what their feeds are configured to serve.
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// Named entities that publishers' feeds actually send; anything else numeric
// (decimal &#8217; or hex &#x2019;) is decoded by number.
const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  lsquo: "\u2018", rsquo: "\u2019", ldquo: "\u201C", rdquo: "\u201D", sbquo: "\u201A", bdquo: "\u201E",
  ndash: "\u2013", mdash: "\u2014", hellip: "\u2026", bull: "\u2022", middot: "\u00B7",
  pound: "\u00A3", euro: "\u20AC", yen: "\u00A5", cent: "\u00A2", copy: "\u00A9", reg: "\u00AE", trade: "\u2122",
  deg: "\u00B0", times: "\u00D7", divide: "\u00F7", plusmn: "\u00B1", frac12: "\u00BD", frac14: "\u00BC", frac34: "\u00BE",
  eacute: "\u00E9", egrave: "\u00E8", aacute: "\u00E1", agrave: "\u00E0", oacute: "\u00F3", ouml: "\u00F6", uuml: "\u00FC", auml: "\u00E4", ntilde: "\u00F1", ccedil: "\u00E7"
};

function entities(t) {
  return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

/**
 * Feed text to plain text. Entities are decoded up to three times because some
 * feeds escape twice ("&amp;#x2019;" arrives meaning an apostrophe).
 */
export const decode = (s) => {
  let t = String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let i = 0; i < 3 && /&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/i.test(t); i++) t = entities(t);
  return t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
};

// Feed hosts that are not the publisher's own name.
const PUBLISHERS = {
  "feeds.content.dowjones.io": "MarketWatch", "feeds.marketwatch.com": "MarketWatch", "marketwatch.com": "MarketWatch",
  "feeds.a.dj.com": "Wall Street Journal", "wsj.com": "Wall Street Journal",
  "feeds.bbci.co.uk": "BBC News", "bbc.co.uk": "BBC News", "bbc.com": "BBC News",
  "rss.nytimes.com": "New York Times", "nytimes.com": "New York Times",
  "feeds.npr.org": "NPR", "www.cnbc.com": "CNBC", "cnbc.com": "CNBC", "search.cnbc.com": "CNBC",
  "feeds.skynews.com": "Sky News", "www.theguardian.com": "The Guardian", "theguardian.com": "The Guardian",
  "rss.politico.com": "Politico", "www.aljazeera.com": "Al Jazeera", "feeds.reuters.com": "Reuters",
  "finance.yahoo.com": "Yahoo Finance", "www.ft.com": "Financial Times", "ft.com": "Financial Times"
};

/** A readable publisher name for a feed host ("feeds.content.dowjones.io" -> "MarketWatch"). */
export function sourceName(host) {
  const h = String(host || "").toLowerCase().replace(/^www\./, "");
  return PUBLISHERS[h] || PUBLISHERS["www." + h] || h;
}

/* -------------------------------------------------------------------------- */
/* GDELT                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * GDELT's document API. Free, keyless, and indexes most of the world's news
 * within minutes. We ask for English articles in the last day and take the
 * titles — enough to know what happened and who reported it.
 */
/**
 * GDELT allows roughly one request every few seconds per address and answers
 * 429 to anything faster. The first version fired each zone's queries in
 * parallel, which is exactly the pattern its limiter exists to stop, so every
 * query failed at once. Slots are now reserved across the whole process.
 */
const GDELT_GAP_MS = Number(process.env.GDELT_GAP_MS || 9000);
let gdeltNextFree = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gdeltSlot() {
  const now = Date.now();
  const wait = Math.max(0, gdeltNextFree - now);
  gdeltNextFree = Math.max(now, gdeltNextFree) + GDELT_GAP_MS;
  if (wait) {
    if (process.env.NEWS_VERBOSE) console.log(`      waiting ${Math.round(wait / 1000)}s for a GDELT slot`);
    await sleep(wait);
  }
}

async function gdelt(query, max = 12, hours = 24) {
  // The brackets are mandatory. GDELT rejects any query containing OR unless
  // the OR'd group is parenthesised, and the language filter sits outside it.
  // Every query here used OR, so none of them were ever valid.
  // Catch the five-character rule here rather than spending a round trip and
  // a throttle slot discovering it. One short phrase fails the whole query.
  const tooShort = (query.match(/"([^"]*)"/g) || [])
    .map((p) => p.replace(/"/g, ""))
    .filter((p) => p.trim().length < 5);
  if (tooShort.length) {
    throw new Error(`phrase under 5 characters, which GDELT rejects: ${tooShort.join(", ")}`);
  }

  const full = `(${query}) sourcelang:english`;
  const url =
    "https://api.gdeltproject.org/api/v2/doc/doc" +
    `?query=${encodeURIComponent(full)}` +
    `&mode=ArtList&format=json&sort=hybridrel&maxrecords=${max}&timespan=${hours}h`;

  // Two attempts, and a short second wait. An earlier version waited 15 then
  // 35 seconds in silence, which turned a flaky zone into something that
  // looked hung for minutes. A read that is thin is recoverable; a job that
  // appears to hang is not, because nobody lets it finish.
  const BACKOFF = [0, 6000];
  let last;

  for (let attempt = 0; attempt < BACKOFF.length; attempt++) {
    if (BACKOFF[attempt]) {
      if (process.env.NEWS_VERBOSE) console.log(`      retrying in ${BACKOFF[attempt] / 1000}s`);
      await sleep(BACKOFF[attempt]);
    }
    await gdeltSlot();

    let body;
    try {
      body = await getText(url);
    } catch (err) {
      // 429s and dropped connections are both worth waiting out; a rejected
      // query never is, so it propagates immediately.
      last = err;
      if (/HTTP 429|fetch failed|abort|socket|reset/i.test(err.message)) continue;
      throw err;
    }

    // It answers 200 with plain text when it dislikes the query.
    if (!body.trim().startsWith("{")) {
      throw new Error(`rejected the query — ${body.slice(0, 120).replace(/\s+/g, " ")}`);
    }
    const data = JSON.parse(body);
    return (data.articles || [])
      .map((a) => ({
        title: decode(a.title),
        source: a.domain || "",
        when: a.seendate || "",
        url: a.url || ""
      }))
      .filter((a) => a.title);
  }
  throw new Error(`unreachable after ${BACKOFF.length} attempts — ${last?.message || "no detail"}`);
}

/* -------------------------------------------------------------------------- */
/* RSS                                                                        */
/* -------------------------------------------------------------------------- */

/** Minimal RSS/Atom reader: titles, links and dates, nothing clever. */
/**
 * The picture a feed item offers, if any (media:content / media:thumbnail, an image enclosure, or the
 * first <img> in the description). Publishers put these in their feeds for readers and aggregators;
 * the site shows them linked back to the article. http is upgraded to https (pages are https only).
 */
function feedImage(b) {
  const pick =
    (b.match(/<media:content[^>]*url=["']([^"']+)["'][^>]*(?:medium=["']image|type=["']image)/i) || [])[1] ||
    (b.match(/<media:content[^>]*(?:medium=["']image|type=["']image)[^>]*url=["']([^"']+)["']/i) || [])[1] ||
    (b.match(/<media:thumbnail[^>]*url=["']([^"']+)["']/i) || [])[1] ||
    (b.match(/<media:content[^>]*url=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["']/i) || [])[1] ||
    (b.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image/i) || [])[1] ||
    (b.match(/<enclosure[^>]*type=["']image[^"']*["'][^>]*url=["']([^"']+)["']/i) || [])[1] ||
    (decode(b).match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1];
  if (!pick) return undefined;
  const u = decode(pick).trim().replace(/^http:\/\//i, "https://").replace(/^\/\//, "https://");
  if (!/^https:\/\//.test(u) || u.length > 600 || /\.(gif|svg)(\?|$)/i.test(u) || /pixel|spacer|1x1|feedburner|blank/i.test(u)) return undefined;
  return u;
}

async function rssOne(url, max = 6) {
  const xml = await getText(url);
  if (/^\s*<!doctype html/i.test(xml) || /<html[\s>]/i.test(xml.slice(0, 400))) {
    throw new Error(`served HTML, not a feed — ${xml.slice(0, 100).replace(/\s+/g, " ")}`);
  }

  const items = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  for (const b of blocks.slice(0, max)) {
    const title = decode((b.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    const link =
      (b.match(/<link[^>]*href=["']([^"']+)["']/i) || [])[1] ||
      decode((b.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1]);
    const when = decode(
      (b.match(/<(pubDate|updated|published|dc:date)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2]
    );
    if (title) items.push({ title, source: sourceName(new URL(url).hostname), when, url: link || "", img: feedImage(b) });
  }
  if (!items.length) throw new Error("no items found in the feed");
  return items;
}

/**
 * Tries each URL in turn and keeps the first that answers.
 *
 * Institutions move their feeds and leave the old path serving 404s — the ECB
 * publishes at more than one address and only one of them responded. Treating
 * them as alternatives rather than separate sources means a stale URL costs
 * nothing instead of reporting a failure that is not really one.
 */
export async function rss(urls, max = 6) {
  const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
  if (!list.length) throw new Error("no feed configured");
  const problems = [];
  for (const u of list) {
    try {
      return await rssOne(u, max);
    } catch (err) {
      problems.push(`${u} → ${err.message}`);
    }
  }
  throw new Error(problems.join("; "));
}

/* -------------------------------------------------------------------------- */
/* per zone                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Queries are written to find market reporting rather than general news:
 * index names and central banks, not country names, which would return
 * politics and sport.
 */
/**
 * Market news, as plain RSS.
 *
 * This replaced GDELT, which was the original design and does not work here.
 * GDELT rate-limits per address and is harshest on datacenter ranges, so it
 * returned 429 both from a laptop and from a GitHub runner — the environment
 * this actually has to run in. Publisher RSS has none of those problems: the
 * files are static, CDN-served, have no query syntax to get wrong and no
 * limit worth respecting.
 *
 * Each inner array is one publisher's alternative URLs, tried in order.
 * Several per zone, because any single outlet can be down or paywalled, and
 * breadth across outlets is what stops a read resting on one newsroom's angle.
 *
 * GDELT remains available behind NEWS_GDELT=1 for anyone running from a
 * residential address where it may still answer.
 */
const ZONE_NEWS = {
  anz: {
    queries: [
      '"ASX 200" OR "Australian shares" OR "Australian stocks" OR "NZX 50"'
    ],
    feeds: [
      // The ABC feed used here was "Just In" — national news, not business,
      // so a market read got koalas and a parliament bill.
      ["https://www.smh.com.au/rss/business.xml", "https://www.theage.com.au/rss/business.xml"],
      ["https://www.rba.gov.au/rss/rss-cb-media-releases.xml"],
      ["https://www.cnbc.com/id/19832390/device/rss/rss.html"],
      ["https://www.investing.com/rss/market_overview.rss"]
    ]
  },
  eas: {
    queries: [
      '"Nikkei 225" OR "Topix" OR "Hang Seng" OR "Shanghai Composite"'
    ],
    feeds: [
      ["https://asia.nikkei.com/rss/feed/nar"],
      ["https://www.scmp.com/rss/92/feed"],
      ["https://www.boj.or.jp/en/rss/whatsnew.xml"],
      ["https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC&region=US&lang=en-US"]
    ]
  },
  ind: {
    queries: [
      '"Nifty 50" OR "Sensex" OR "Indian shares" OR "Indian rupee"'
    ],
    feeds: [
      ["https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms"],
      ["https://www.business-standard.com/rss/markets-106.rss"],
      ["https://www.thehindubusinessline.com/markets/feeder/default.rss"]
    ]
  },
  eur: {
    queries: [
      '"FTSE 100" OR "Stoxx 600" OR "German DAX" OR "European shares"'
    ],
    feeds: [
      ["https://www.cnbc.com/id/19794221/device/rss/rss.html"],
      ["https://feeds.content.dowjones.io/public/rss/mw_topstories", "http://feeds.marketwatch.com/marketwatch/topstories/"],
      [
        // press.html answered in an earlier run; pr.html and press.xml 404.
        "https://www.ecb.europa.eu/rss/press.html",
        "https://www.ecb.europa.eu/rss/pr.html"
      ],
      [
        "https://www.bankofengland.co.uk/rss/news",
        "https://www.bankofengland.co.uk/boeapps/rss/feeds.aspx?feed=publications"
      ]
    ]
  },
  ams: {
    queries: [
      '"S&P 500" OR "Nasdaq composite" OR "Dow Jones" OR "Wall Street stocks"'
    ],
    feeds: [
      ["https://www.cnbc.com/id/20910258/device/rss/rss.html"],
      ["https://feeds.content.dowjones.io/public/rss/mw_topstories", "http://feeds.marketwatch.com/marketwatch/topstories/"],
      ["https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC&region=US&lang=en-US"],
      ["https://www.federalreserve.gov/feeds/press_all.xml"]
    ]
  },
  doom: {
    queries: ['"AI bubble" OR "AI capex" OR "Nvidia shares" OR "semiconductor stocks"'],
    // General market and technology desks, narrowed to the AI trade by `keep`.
    keep: AI_TRADE_RE,
    feeds: [
      ["https://www.cnbc.com/id/19854910/device/rss/rss.html"],
      ["https://www.cnbc.com/id/20910258/device/rss/rss.html"],
      ["https://feeds.content.dowjones.io/public/rss/mw_topstories", "http://feeds.marketwatch.com/marketwatch/topstories/"],
      ["https://feeds.content.dowjones.io/public/rss/mw_marketpulse"],
      ["https://www.theguardian.com/technology/rss"],
      ["https://feeds.bbci.co.uk/news/technology/rss.xml"],
      ["https://finance.yahoo.com/rss/topstories"]
    ]
  },
  ag: {
    queries: [
      '"corn futures" OR "soybean futures" OR "wheat futures" OR "coffee prices"'
    ],
    feeds: [
      // agriculture.com and agweb.com both 403 even with a browser agent, so
      // it is bot detection rather than agent filtering. Not worth defeating:
      // Feedstuffs and World-Grain cover the same ground and welcome readers.
      ["https://www.world-grain.com/rss/topic/1", "https://www.feedstuffs.com/rss.xml"],
      ["https://www.fas.usda.gov/newsroom/rss.xml", "https://www.usda.gov/rss/latest-releases.xml"],
      ["https://www.cnbc.com/id/10000108/device/rss/rss.html"]
    ]
  }
};

/**
 * Everything we could gather for one zone, plus what failed.
 *
 * Partial results are normal and fine: a read built on two of three queries is
 * still a read, and the caller is told what is missing so it can say so.
 */
export async function fetchNews(zone, { perQuery = 10, hours = 24 } = {}) {
  const spec = ZONE_NEWS[zone];
  if (!spec) return { items: [], ok: [], failed: [`unknown zone ${zone}`] };

  const items = [];
  const ok = [];
  const failed = [];
  const seen = new Set();

  /** Headlines repeat across syndicating outlets; keep the first wording. */
  const absorb = (list) => {
    for (const a of list) {
      const fingerprint = a.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").slice(0, 70);
      if (seen.has(fingerprint)) continue;
      seen.add(fingerprint);
      items.push(a);
    }
  };

  // Publisher feeds first, and in parallel: different hosts, no shared limit,
  // and they cost nothing against GDELT's budget.
  const feedGroups = spec.feeds.filter((g) => (Array.isArray(g) ? g.length : g));
  // A zone with a `keep` pattern reads broad feeds, so it takes more from each
  // and throws away what is off-topic.
  const keep = (list) => (spec.keep ? list.filter((a) => spec.keep.test(a.title || "")) : list);
  const feedResults = await Promise.allSettled(feedGroups.map((g) => rss(g, spec.keep ? 30 : 8)));
  feedResults.forEach((r, i) => {
    const first = Array.isArray(feedGroups[i]) ? feedGroups[i][0] : feedGroups[i];
    const name = `feed: ${new URL(first).hostname}`;
    if (r.status === "fulfilled" && r.value.length) {
      ok.push(name);
      absorb(keep(r.value));
    } else {
      failed.push(`${name} — ${r.reason?.message || "returned nothing"}`);
    }
  });

  // GDELT in sequence, stopping as soon as we have enough.
  //
  // Each query is a throttled round trip against a service that drops
  // connections when pushed, so the cheapest reliability win is simply not
  // making the second call. The first query is the broad one; the rest exist
  // for the days when it comes back thin.
  // GDELT is off unless asked for: it 429s from both laptops and cloud
  // runners, so leaving it on just adds a minute of waiting to every read.
  const ENOUGH = Number(process.env.NEWS_ENOUGH || 8);
  const queries = process.env.NEWS_GDELT === "1" ? spec.queries : [];
  for (const q of queries) {
    if (items.filter((a) => a.source && !a.source.startsWith("www.")).length >= ENOUGH) break;
    const name = `GDELT: ${q.slice(0, 40)}…`;
    try {
      const got = await gdelt(q, perQuery, hours);
      ok.push(name);
      absorb(got);
    } catch (err) {
      failed.push(`${name} — ${err.message}`);
    }
  }

  return { items, ok, failed };
}

/** The headline block handed to the model. */
export function newsBlock(items, failed) {
  if (!items.length) {
    return `HEADLINES: none could be retrieved${
      failed.length ? ` (${failed.length} source(s) failed)` : ""
    }. Say plainly in your sections that you could not establish what drove the session, and do not invent a narrative.`;
  }
  const lines = items.map((a) => `- ${a.title}${a.source ? ` [${a.source}]` : ""}`);
  return `HEADLINES — retrieved this run from GDELT's news index and official central bank feeds, covering roughly the last 24 hours. These are headlines and sources, not full articles:
${lines.join("\n")}`;
}

export const NEWS_SOURCES = ZONE_NEWS;
