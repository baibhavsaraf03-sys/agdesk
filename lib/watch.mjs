/**
 * The Distress watch: the ten tracked restructurings, plus every country the joint IMF-World Bank framework rates "in
 * debt distress" or at "high risk" of external debt distress. The ratings are theirs, copied and linked (lib/dsa.json).
 * Nothing here is Ledge Desk's own score, and none may be added.
 */
import DSA from "./dsa.json";
import DATA from "./debt-data.json";
import { CASES } from "./sovereign.js";
import { debtCountries } from "./debt-pages.mjs";

export const DSA_URL = "https://www.worldbank.org/en/programs/debt-toolkit/dsa";
export const RATINGS = DSA.ratings, FETCHED = DSA.fetched;
export const WORDS = { distress: "In debt distress", high: "High risk", moderate: "Moderate risk", low: "Low risk" };
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const rated = (d) => `${MON[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}`;
const SLUG = { ...Object.fromEntries(debtCountries().filter((c) => DATA.countries[c.iso]).map((c) => [c.iso, c.slug])), VEN: "venezuela" };
const tracked = new Set(CASES.map((c) => c.iso));
const row = (iso) => ({ iso, name: RATINGS[iso]?.name || CASES.find((c) => c.iso === iso)?.name, slug: SLUG[iso] || null, r: RATINGS[iso] || null });
const by = (a, b) => a.name.localeCompare(b.name);
const of = (level) => Object.keys(RATINGS).filter((k) => RATINGS[k].ext === level && !tracked.has(k)).map(row).sort(by);

export const TRACKED = CASES.map((c) => ({ ...row(c.iso), name: c.name, kase: c }));
export const DISTRESS = of("distress"), HIGH = of("high");
/** Overall rating high while the foreign-debt rating is lower: named on the page, not on the list. */
export const OVERALL_ONLY = Object.keys(RATINGS).filter((k) => RATINGS[k].all === "high" && RATINGS[k].ext !== "high" && !tracked.has(k)).map(row).sort(by);
export const WATCH = [...TRACKED, ...DISTRESS, ...HIGH];

/** One country a week, in list order, from Monday 4 January 2027. Countries without a page of their own are passed over. */
export function featured(now = Date.now()) {
  const list = WATCH.filter((c) => c.slug && c.kase?.stage !== "done"), week = Math.max(0, Math.floor((now - Date.UTC(2027, 0, 4)) / 6048e5));
  return list[week % list.length];
}
