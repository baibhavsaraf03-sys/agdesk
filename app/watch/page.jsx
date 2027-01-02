import Link from "next/link";
import { DocShell } from "@/components/Doc";
import Byline from "@/components/Byline";
import { STAGES } from "@/lib/sovereign";
import { TRACKED, DISTRESS, HIGH, OVERALL_ONLY, WATCH, WORDS, FETCHED, DSA_URL, rated } from "@/lib/watch.mjs";

export const metadata = { title: "Distress watch: countries in or near a debt crisis | Ledge Desk", description: `The ${WATCH.length} countries restructuring their debts, or rated in debt distress or at high risk by the IMF and World Bank. Official ratings, linked to each report.`, alternates: { canonical: "/watch" } };
const Name = ({ c }) => (c.slug ? <Link href={`/debt/${c.slug}`}>{c.name}</Link> : <b>{c.name}</b>);
const Rated = ({ c }) => (c.r ? <a href={c.r.url}>{WORDS[c.r.ext]}, {rated(c.r.date)}</a> : <>Not covered by this rating</>);
const List = ({ items }) => <ul className="dp-cases wt">{items.map((c) => <li key={c.iso}><Name c={c} /><span><a href={c.r.url}>Report, {rated(c.r.date)}</a></span></li>)}</ul>;

export default function Watch() {
  return (
    <div className="dp">
      <DocShell crumbs={[{ t: "Distress watch" }]}>
        <h1>Distress watch</h1>
        <p className="dp-intro">{WATCH.length} countries are restructuring their debts, have just finished, or are rated by the IMF and World Bank as in debt distress or close to it.</p>
        <Byline data={FETCHED} />
        <section className="dp-sec">
          <h2>Restructurings followed here</h2>
          <ul className="dp-cases wt is-wide">{TRACKED.map((c) => <li key={c.iso}><Name c={c} /><span>{STAGES[c.kase.stage]}</span><span><Rated c={c} /></span></li>)}</ul>
          <p className="dp-note">The joint rating covers low-income countries only. Lebanon, Sri Lanka, Suriname, Ukraine and Venezuela are outside it. <Link href="/debt#labels">What the other labels mean</Link></p>
        </section>
        <section className="dp-sec"><h2>Rated in debt distress</h2><p className="dp-p">{DISTRESS.length} more countries. The rating is for those already having trouble paying, shown by arrears or a restructuring.</p><List items={DISTRESS} /></section>
        <section className="dp-sec"><h2>Rated at high risk</h2><p className="dp-p">{HIGH.length} more countries, whose debts pass the framework's warning levels in the IMF and World Bank's main forecast.</p><List items={HIGH} /></section>
        <section className="dp-sec">
          <h2>About the ratings</h2>
          <p className="dp-p">They are the <a href={DSA_URL}>joint World Bank and IMF ratings</a> of the risk of external debt distress, copied as published on {new Date(FETCHED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Ledge Desk doesn't rate countries. Some ratings are old: the date beside each one is when its report came out.</p>
          <p className="dp-p">{OVERALL_ONLY.map((c, i, a) => <span key={c.iso}>{i ? (i === a.length - 1 ? " and " : ", ") : ""}{c.slug ? <Link href={`/debt/${c.slug}`}>{c.name}</Link> : c.name}</span>)} are at high risk once debt owed at home is counted, but not on foreign debt alone, so they aren't listed above.</p>
        </section>
      </DocShell>
    </div>
  );
}
