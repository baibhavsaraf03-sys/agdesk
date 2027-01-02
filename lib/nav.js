/**
 * How the screens are grouped for navigation.
 *
 * Five areas instead of one long list. Order inside each area runs from what
 * most people need to the specialist. BEGINNER is the short set shown in
 * Beginner mode; every other screen is still reachable by the jump box, the
 * command bar, links and Pro mode, so nothing is ever locked away.
 */
/**
 * Switched off on 2 Jan 2027, when the site became a debt tracker: they showed prices the site has no licence to
 * display, asked people to link a broker, or (alerts, and Doomsday with its short-selling plans) read as trading tools. Their code is kept, but nothing links to it and its jobs don't run.
 */
export const RETIRED = new Set(["MEME", "BVB", "INS", "VAL", "POS", "TRK", "ALR", "DOOM"]);

export const NAV_AREAS = [
  { id: "today", t: "Today", items: ["HOME", "DIAL", "WIRE", "NEWS", "MAP", "TV", "POD", "CAL", "GEO"] },
  { id: "markets", t: "Markets", items: ["CHT", "WLD", "ASIA", "EMEA", "AMER", "FX", "SOV", "MAC", "FLOW"] },
  { id: "commod", t: "Commodities", items: ["DESK", "GRN", "SFT", "TRD", "WCH"] },
  { id: "learn", t: "Learn", items: ["START", "TUT", "RISK", "GLOS", "MTD", "ECON", "LAW", "IR", "POL", "SEM", "SRC"] },
  { id: "desk", t: "My desk", items: ["AGN", "WL", "JRN", "SET"] }
];

/** In the footer of the menu rather than an area. */
export const NAV_FOOT = ["HELP", "TERMS"];

export const BEGINNER = new Set([
  "HOME", "DIAL", "WIRE", "NEWS", "TV", "POD", "CAL",
  "CHT", "WLD", "FX",
  "DESK",
  "START", "TUT", "RISK", "GLOS",
  "AGN", "WL", "SET"
]);

export const NAV_MODE_STORE = "agdesk.navmode";

export function areaOf(code) {
  return NAV_AREAS.find((a) => a.items.includes(code))?.id || null;
}
