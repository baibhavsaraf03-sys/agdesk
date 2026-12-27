/**
 * The WIRE screen's working parts: which countries a headline is about, and grouping headlines from
 * different outlets into one story. Pure functions, no network: scripts/wire-read.mjs feeds them.
 *
 * Countries: names, demonyms, capitals and a few stock shorthands ("the Kremlin", "Downing Street"),
 * mapped to ISO numeric ids (the ids world-atlas uses, so the map can shade them directly).
 *
 * Stories: no embeddings (they would cost money); headlines are reduced to their meaningful words,
 * names and numbers weighted double, and joined greedily to an existing story when they share enough
 * of its core words. Comparing with a story's core (words most of its headlines share), not with any
 * one member, stops chains of loosely related headlines snowballing into one giant story.
 */

const A = (id, ...names) => names.map((n) => [n, id]);
export const COUNTRY_ALIASES = [
  ...A("840", "united states", "u.s.", "u.s", "us", "usa", "america", "american", "americans", "washington", "white house", "pentagon", "congress", "senate", "biden", "trump", "federal reserve", "fed", "wall street"),
  ...A("826", "united kingdom", "uk", "u.k.", "britain", "british", "england", "english", "scotland", "scottish", "wales", "welsh", "london", "downing street", "westminster", "starmer"),
  ...A("250", "france", "french", "paris", "macron", "elysee", "élysée"),
  ...A("276", "germany", "german", "germans", "berlin", "bundestag", "merz"),
  ...A("380", "italy", "italian", "rome", "meloni"),
  ...A("724", "spain", "spanish", "madrid", "sánchez", "catalonia"),
  ...A("620", "portugal", "portuguese", "lisbon"),
  ...A("528", "netherlands", "dutch", "amsterdam"),
  ...A("056", "belgium", "belgian", "brussels"),
  ...A("756", "switzerland", "swiss", "zurich", "bern"),
  ...A("040", "austria", "austrian", "vienna"),
  ...A("752", "sweden", "swedish", "stockholm"), ...A("578", "norway", "norwegian", "oslo"),
  ...A("208", "denmark", "danish", "copenhagen", "greenland"), ...A("246", "finland", "finnish", "helsinki"),
  ...A("616", "poland", "polish", "warsaw"), ...A("203", "czech", "czechia", "prague"),
  ...A("348", "hungary", "hungarian", "budapest", "orban", "orbán"), ...A("642", "romania", "romanian", "bucharest"),
  ...A("300", "greece", "greek", "athens"), ...A("196", "cyprus", "cypriot"), ...A("372", "ireland", "irish", "dublin"),
  ...A("804", "ukraine", "ukrainian", "ukrainians", "kyiv", "kiev", "zelensky", "zelenskyy", "kharkiv", "odesa", "donbas", "crimea"),
  ...A("643", "russia", "russian", "russians", "moscow", "kremlin", "putin", "st petersburg"),
  ...A("112", "belarus", "belarusian", "minsk", "lukashenko"), ...A("498", "moldova", "moldovan"),
  ...A("688", "serbia", "serbian", "belgrade"), ...A("191", "croatia", "croatian"), ...A("070", "bosnia", "sarajevo"),
  ...A("100", "bulgaria", "bulgarian"), ...A("008", "albania", "albanian"), ...A("807", "north macedonia", "macedonia"),
  ...A("233", "estonia", "estonian"), ...A("428", "latvia", "latvian"), ...A("440", "lithuania", "lithuanian"), ...A("352", "iceland", "icelandic"),
  ...A("792", "turkey", "turkish", "türkiye", "ankara", "istanbul", "erdogan", "erdoğan"),
  ...A("376", "israel", "israeli", "israelis", "jerusalem", "tel aviv", "netanyahu", "idf"),
  ...A("275", "palestine", "palestinian", "palestinians", "gaza", "west bank", "hamas", "ramallah"),
  ...A("422", "lebanon", "lebanese", "beirut", "hezbollah"), ...A("760", "syria", "syrian", "damascus", "aleppo"),
  ...A("400", "jordan", "jordanian", "amman"), ...A("368", "iraq", "iraqi", "baghdad", "kurdistan", "erbil"),
  ...A("364", "iran", "iranian", "iranians", "tehran", "khamenei"), ...A("887", "yemen", "yemeni", "houthi", "houthis", "sanaa"),
  ...A("682", "saudi", "saudi arabia", "riyadh", "jeddah"), ...A("784", "uae", "emirates", "emirati", "dubai", "abu dhabi"),
  ...A("634", "qatar", "qatari", "doha"), ...A("414", "kuwait", "kuwaiti"), ...A("512", "oman", "omani", "muscat"), ...A("048", "bahrain"),
  ...A("818", "egypt", "egyptian", "cairo", "suez"), ...A("434", "libya", "libyan", "tripoli"), ...A("788", "tunisia", "tunisian"),
  ...A("012", "algeria", "algerian", "algiers"), ...A("504", "morocco", "moroccan", "rabat"), ...A("729", "sudan", "sudanese", "khartoum", "darfur"),
  ...A("728", "south sudan", "juba"), ...A("231", "ethiopia", "ethiopian", "addis ababa", "tigray"), ...A("232", "eritrea", "eritrean"),
  ...A("706", "somalia", "somali", "mogadishu", "al-shabaab"), ...A("404", "kenya", "kenyan", "nairobi", "ruto"),
  ...A("800", "uganda", "ugandan", "kampala"), ...A("834", "tanzania", "tanzanian", "dar es salaam"), ...A("646", "rwanda", "rwandan", "kigali"),
  ...A("180", "congo", "drc", "kinshasa", "goma", "democratic republic of congo"), ...A("566", "nigeria", "nigerian", "lagos", "abuja", "tinubu"),
  ...A("288", "ghana", "ghanaian", "accra"), ...A("686", "senegal", "senegalese", "dakar"), ...A("466", "mali", "malian", "bamako"),
  ...A("562", "niger", "niamey"), ...A("854", "burkina faso", "burkinabe"), ...A("148", "chad", "chadian"), ...A("120", "cameroon", "cameroonian"),
  ...A("384", "ivory coast", "côte d'ivoire", "abidjan"), ...A("710", "south africa", "south african", "johannesburg", "pretoria", "cape town", "ramaphosa"),
  ...A("716", "zimbabwe", "zimbabwean", "harare"), ...A("894", "zambia", "zambian", "lusaka"), ...A("508", "mozambique", "mozambican"),
  ...A("024", "angola", "angolan", "luanda"), ...A("516", "namibia", "namibian"), ...A("072", "botswana"), ...A("450", "madagascar", "malagasy"),
  ...A("356", "india", "indian", "indians", "new delhi", "delhi", "mumbai", "modi", "kashmir", "bengaluru"),
  ...A("586", "pakistan", "pakistani", "islamabad", "karachi", "lahore"), ...A("050", "bangladesh", "bangladeshi", "dhaka"),
  ...A("524", "nepal", "nepali", "nepalese", "kathmandu"), ...A("144", "sri lanka", "sri lankan", "colombo"), ...A("064", "bhutan"),
  ...A("004", "afghanistan", "afghan", "kabul", "taliban"), ...A("398", "kazakhstan", "kazakh", "astana"), ...A("860", "uzbekistan", "uzbek"),
  ...A("268", "georgia", "tbilisi", "georgian"), ...A("051", "armenia", "armenian", "yerevan"), ...A("031", "azerbaijan", "azerbaijani", "baku"),
  ...A("156", "china", "chinese", "beijing", "shanghai", "xi jinping", "hong kong", "shenzhen", "xinjiang", "tibet"),
  ...A("158", "taiwan", "taiwanese", "taipei"), ...A("392", "japan", "japanese", "tokyo", "osaka"),
  ...A("410", "south korea", "south korean", "seoul", "korean"), ...A("408", "north korea", "north korean", "pyongyang", "kim jong un"),
  ...A("496", "mongolia", "mongolian"), ...A("702", "singapore", "singaporean"), ...A("458", "malaysia", "malaysian", "kuala lumpur"),
  ...A("360", "indonesia", "indonesian", "jakarta", "bali"), ...A("608", "philippines", "philippine", "filipino", "manila", "marcos"),
  ...A("764", "thailand", "thai", "bangkok"), ...A("704", "vietnam", "vietnamese", "hanoi", "ho chi minh"), ...A("104", "myanmar", "burma", "burmese", "yangon"),
  ...A("116", "cambodia", "cambodian", "phnom penh"), ...A("418", "laos", "lao"),
  ...A("036", "australia", "australian", "australians", "sydney", "melbourne", "canberra", "albanese"),
  ...A("554", "new zealand", "zealand", "wellington", "auckland"), ...A("242", "fiji", "fijian"), ...A("598", "papua new guinea", "png"),
  ...A("124", "canada", "canadian", "canadians", "ottawa", "toronto", "carney"), ...A("484", "mexico", "mexican", "mexicans", "mexico city", "sheinbaum"),
  ...A("076", "brazil", "brazilian", "brasilia", "são paulo", "sao paulo", "rio", "lula"), ...A("032", "argentina", "argentine", "argentinian", "buenos aires", "milei"),
  ...A("152", "chile", "chilean", "santiago"), ...A("170", "colombia", "colombian", "bogota", "bogotá"), ...A("604", "peru", "peruvian", "lima"),
  ...A("862", "venezuela", "venezuelan", "caracas", "maduro"), ...A("192", "cuba", "cuban", "havana"), ...A("218", "ecuador", "ecuadorian", "quito"),
  ...A("068", "bolivia", "bolivian"), ...A("600", "paraguay"), ...A("858", "uruguay", "uruguayan", "montevideo"), ...A("332", "haiti", "haitian", "port-au-prince"),
  ...A("591", "panama", "panamanian"), ...A("188", "costa rica"), ...A("558", "nicaragua"), ...A("340", "honduras"), ...A("320", "guatemala"), ...A("222", "el salvador", "bukele"),
  ...A("388", "jamaica", "jamaican"), ...A("214", "dominican republic"), ...A("630", "puerto rico")
];

const ALIAS_RE = (() => {
  const sorted = [...COUNTRY_ALIASES].sort((a, b) => b[0].length - a[0].length);
  const map = new Map(sorted.map(([n, id]) => [n, id]));
  const esc = sorted.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return { re: new RegExp(`(?<![\\p{L}])(${esc.join("|")})(?![\\p{L}])`, "giu"), map };
})();

/** Countries a headline mentions (ISO numeric ids). "US" only counts in capitals, so "us" the pronoun does not. */
export function mentions(title) {
  const out = new Set();
  for (const m of String(title).matchAll(ALIAS_RE.re)) {
    const raw = m[1], low = raw.toLowerCase();
    if ((low === "us" || low === "png" || low === "lao") && raw !== raw.toUpperCase()) continue;
    if (low === "fed" && raw !== "Fed") continue;
    if (low === "georgia" && /\b(atlanta|savannah|governor|peach)\b/i.test(title)) continue;
    if (low === "jordan" && /\b(michael|jim)\s+jordan\b/i.test(title)) continue;
    const id = ALIAS_RE.map.get(low);
    if (id) out.add(id);
  }
  return [...out];
}

const STOP = new Set(("a an the and or but if of in on at to for from by with without as is are was were be been being has have had do does did will would can could " +
  "should may might must shall it its this that these those there here than then so such not no nor over under after before into onto out up down off about " +
  "says said say tells told new news live update updates latest report reports reported amid after year years week weeks day days today yesterday tomorrow " +
  "more most less least many much very just also still now how why what when where who whom which while first last one two three four five six seven eight nine ten " +
  "make makes made get gets got take takes took set sets back over again video watch photos opinion analysis explainer here's what's know need via").split(/\s+/));

/** Meaningful words of a headline: [word, weight]; names and numbers count double. */
export function keywords(title) {
  const words = String(title).replace(/[’']s\b/g, "").split(/[^\p{L}\p{N}$%.-]+/u).filter(Boolean);
  const out = new Map();
  words.forEach((w, i) => {
    const clean = w.replace(/^[.$-]+|[.%-]+$/g, "");
    const low = clean.toLowerCase();
    if (low.length < 3 && !/^\d{2,}$/.test(low)) return;
    if (STOP.has(low)) return;
    const stem = low.length > 4 ? low.replace(/(ies)$/, "y").replace(/(ing|ers|ed|es|s)$/, "") : low;
    const proper = (i > 0 && /^\p{Lu}/u.test(clean) && clean !== clean.toUpperCase()) || /\d/.test(clean) || (clean.length <= 5 && clean === clean.toUpperCase() && /\p{L}/u.test(clean));
    out.set(stem, Math.max(out.get(stem) || 0, proper ? 2 : 1));
  });
  return out;
}

const TYPE_RANK = { wire: 0, public: 1, paper: 2, business: 3, tv: 4, digital: 5, state: 6, official: 7 };

/**
 * Groups items ({ s: source id, t: title, u: url, w: ms }) into stories.
 * sources: id -> { type, c }. Returns stories sorted by weight, each { key, title, items, n (outlets),
 * countries (mentioned, by count), types, regions, first, last }.
 */
export function cluster(items, sources, { minShared = 3, window = 36 * 3600e3 } = {}) {
  const now = Date.now();
  const list = items.filter((x) => now - x.w < window).sort((a, b) => a.w - b.w).map((x) => ({ ...x, k: keywords(x.t) }));
  const stories = [], index = new Map();
  for (const it of list) {
    // Candidates: stories sharing at least two words with this headline.
    const hits = new Map();
    for (const word of it.k.keys()) for (const si of index.get(word) || []) hits.set(si, (hits.get(si) || 0) + 1);
    let best = -1, bestScore = 0;
    for (const [si, n] of hits) {
      if (n < 2) continue;
      const st = stories[si], core = st.core;
      let shared = 0, sharedW = 0, strong = 0;
      for (const [w, wt] of it.k) if (core.has(w)) { shared++; sharedW += wt; if (wt === 2) strong++; }
      const own = [...it.k.values()].reduce((a, b) => a + b, 0) || 1;
      const ratio = sharedW / Math.min(own, [...core.values()].reduce((a, b) => a + b, 0) || 1);
      const ok = (shared >= minShared && ratio >= 0.34) || (shared >= 2 && strong >= 2 && ratio >= 0.6);
      if (ok && ratio > bestScore) { best = si; bestScore = ratio; }
    }
    if (best < 0) {
      const st = { items: [it], counts: new Map(it.k), core: new Map(it.k) };
      stories.push(st);
      for (const w of it.k.keys()) (index.get(w) || index.set(w, new Set()).get(w)).add(stories.length - 1);
    } else {
      const st = stories[best];
      st.items.push(it);
      for (const [w, wt] of it.k) { st.counts.set(w, (st.counts.get(w) || 0) + 1); (index.get(w) || index.set(w, new Set()).get(w)).add(best); }
      // Core: words in at least 40% of the story's headlines (and the seed's names, while the story is small).
      const need = Math.max(2, Math.ceil(st.items.length * 0.4));
      const core = new Map();
      for (const [w, c] of st.counts) if (c >= need || (st.items.length < 4 && st.items[0].k.get(w) === 2)) core.set(w, st.items[0].k.get(w) || 1);
      if (core.size >= 2) st.core = core;
    }
  }
  return stories.map((st) => {
    // One headline per outlet: its earliest.
    const seen = new Set(), its = [];
    for (const x of st.items) if (!seen.has(x.s)) { seen.add(x.s); its.push(x); }
    const countries = {};
    for (const x of st.items) for (const c of mentions(x.t)) countries[c] = (countries[c] || 0) + 1;
    const types = {}, regions = {};
    for (const x of its) { const s = sources[x.s] || {}; types[s.type] = (types[s.type] || 0) + 1; regions[s.region] = (regions[s.region] || 0) + 1; }
    const pick = [...its].sort((a, b) => (TYPE_RANK[sources[a.s]?.type] ?? 9) - (TYPE_RANK[sources[b.s]?.type] ?? 9) || a.t.length - b.t.length)
      .find((x) => x.t.length <= 120) || its[0];
    const first = Math.min(...its.map((x) => x.w)), last = Math.max(...its.map((x) => x.w));
    const n = its.length;
    const ageH = (now - last) / 3600e3;
    return {
      key: hashKey(st.items[0].u || st.items[0].t), title: pick.t, n, first, last,
      weight: n * (1 + Object.keys(regions).length * 0.3) / (1 + ageH / 8),
      countries: Object.entries(countries).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c, v]) => [c, v]),
      types, regions,
      items: its.sort((a, b) => a.w - b.w).map(({ s, t, u, w, i }) => (i ? { s, t, u, w, i } : { s, t, u, w }))
    };
  }).sort((a, b) => b.weight - a.weight);
}

export function hashKey(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
