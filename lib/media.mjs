/**
 * Live TV and podcasts (27 Dec). Read hourly by scripts/media-read.mjs on GitHub, published as zone
 * "media" and served by /api/media.
 *
 * TV: for every channel the job opens youtube.com/channel/<id>/live and keeps it only when a live video
 * is on and YouTube allows it to be embedded. The page then embeds that video by its id (more reliable
 * than embed/live_stream?channel=, which shows a blank or "unavailable" frame when a channel is off air
 * or embedding is blocked). Unknown or wrong channel ids simply never show.
 *
 * Podcasts: each show is looked up in Apple's free podcast directory (itunes.apple.com/search, no key)
 * to find its public RSS feed; the latest episodes are read from that feed and played from the
 * publisher's own audio file, as any podcast app does. Add a show by its exact title in PODCASTS.
 */

export const TV = [
  { id: "UCIALMKvObZNtJ6AmdCLP7Lg", name: "Bloomberg Television", kind: "Business", c: "United States" },
  { id: "UCEAZeUIeJs0IjQiqTCdVSIg", name: "Yahoo Finance", kind: "Business", c: "United States" },
  { id: "UCrp_UI8XtuYfpiqluWLD7Lw", name: "CNBC Television", kind: "Business", c: "United States" },
  { id: "UCoMdktPbSTixAyNGwb-UYkQ", name: "Sky News", kind: "World", c: "United Kingdom" },
  { id: "UCNye-wNBqNL5ZzHSJj3l8Bg", name: "Al Jazeera English", kind: "World", c: "Qatar" },
  { id: "UCknLrEdhRCp1aegoMqRaCZg", name: "DW News", kind: "World", c: "Germany" },
  { id: "UCQfwfsi5VrQ8yKZ-UWmAEFg", name: "France 24 English", kind: "World", c: "France" },
  { id: "UCSrZ3UV4jOidv8ppoVuvW9Q", name: "Euronews", kind: "World", c: "France" },
  { id: "UC1_E8NeF5QHY2dtdLRBCCLA", name: "Africanews", kind: "World", c: "Congo" },
  { id: "UCBi2mrWuNuyYy4gbM6fW3Bw", name: "ABC News", kind: "Americas", c: "United States" },
  { id: "UCeY0bbntWzzVIaj2z3QigXg", name: "NBC News", kind: "Americas", c: "United States" },
  { id: "UC8p1vwvWtl6T73JiExfWs1g", name: "CBS News", kind: "Americas", c: "United States" },
  { id: "UCJg9wBPyKMNA5sRDnvzmkdg", name: "LiveNOW from FOX", kind: "Americas", c: "United States" },
  { id: "UCuFFtHWoLl5fauMMD5Ww2jA", name: "CBC News", kind: "Americas", c: "Canada" },
  { id: "UC83jt4dlz1Gjl58fzQrrKZg", name: "CNA", kind: "Asia-Pacific", c: "Singapore" },
  { id: "UCSPEjw8F2nQDtmUKPFNF7_A", name: "NHK World Japan", kind: "Asia-Pacific", c: "Japan" },
  { id: "UC_gUM8rL-Lrg6O3adPW9K1g", name: "WION", kind: "Asia-Pacific", c: "India" },
  { id: "UCZFMm1mMw0F81Z37aaEzTUA", name: "NDTV 24x7", kind: "Asia-Pacific", c: "India" },
  { id: "UCO0akufu9MOzyz3nvGIXAAw", name: "Sky News Australia", kind: "Asia-Pacific", c: "Australia" },
  { id: "UCVgO39Bk5sMo66-6o6Spn6Q", name: "ABC News Australia", kind: "Asia-Pacific", c: "Australia" },
  { id: "UC7fWeaHhqgM4Ry-RMpM2YYw", name: "TRT World", kind: "World", c: "Turkey" },
  { id: "UCvHDpsWKADrDia0c99X37vg", name: "i24NEWS English", kind: "World", c: "Israel" }
];

/** [show title as in Apple Podcasts, topic, optional publisher name to tell same-named shows apart] */
export const PODCASTS = [
  ["Odd Lots", "Markets", "Bloomberg"],
  ["Planet Money", "Economics"],
  ["The Indicator from Planet Money", "Economics"],
  ["FT News Briefing", "Daily news"],
  ["Unhedged", "Markets"],
  ["The Intelligence from The Economist", "Daily news"],
  ["Money Talks from The Economist", "Economics"],
  ["Marketplace", "Economics", "Marketplace"],
  ["WSJ What's News", "Daily news", "Wall Street Journal"],
  ["The Journal.", "Business"],
  ["Thoughts on the Market", "Markets"],
  ["Goldman Sachs Exchanges", "Markets", "Goldman Sachs"],
  ["Masters in Business", "Investing"],
  ["Animal Spirits Podcast", "Investing"],
  ["Motley Fool Money", "Investing", "The Motley Fool"],
  ["Macro Musings with David Beckworth", "Economics"],
  ["Capitalisn't", "Economics"],
  ["Freakonomics Radio", "Economics"],
  ["Global News Podcast", "Daily news"],
  ["Reuters World News", "Daily news"],
  ["The Lawfare Podcast", "Law and policy"],
  ["Big Take", "Business"]
];
