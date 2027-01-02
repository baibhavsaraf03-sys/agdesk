import { CHECKED } from "@/lib/sovereign";
import DATA from "@/lib/debt-data.json";

const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const iso = (t) => { const d = new Date(`${t} 12:00 UTC`); return d.toISOString().slice(0, 10); };
/** When the page's facts last changed or were last checked: the later of its data file and, where it has a case, the case check. */
export const updated = ({ data = DATA.fetched, cases = true } = {}) => [data.slice(0, 10), cases ? iso(CHECKED) : ""].sort().at(-1);

/** "Edited by", not "by": the sentences are filled in from the figures or drafted with AI and checked (see /method). */
export default function Byline(p) {
  const d = updated(p);
  return <p className="dp-by">Edited by <a href="/about" rel="author">Baibhav Saraf</a>. Last updated <time dateTime={d}>{day(d)}</time>.</p>;
}
