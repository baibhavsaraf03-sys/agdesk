/** One restructuring: where it stands, what happened and when, and a dated source for each part. Shared by every country page with a case. */
import Link from "next/link";
import { STAGES, STAGE_MEANS, CHECKED } from "@/lib/sovereign";
import { EVENTS, WHO, when, at } from "@/lib/case-events";

export const Src = ({ list }) => <span className="dp-src">{list.map((x, i) => <span key={x.u}>{i ? "; " : ""}<a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a></span>)}</span>;

export default function CaseFile({ kase }) {
  const rows = [["IMF", kase.imf, kase.ref.imf], ["Governments", kase.official, kase.ref.official], ["Bondholders and banks", kase.private, kase.ref.private]];
  return (
    <section className="dp-sec">
      <h2>Where the restructuring stands</h2>
      <p className="dp-p"><b>{STAGES[kase.stage]}.</b> {kase.now} <Src list={kase.ref.stage} /></p>
      <p className="dp-note dp-means">“{STAGES[kase.stage]}” means: {STAGE_MEANS[kase.stage]} <Link href="/debt#labels">All the labels</Link></p>
      <dl className="dp-case">
        <div><dt>Defaulted</dt><dd>{kase.default}</dd></div>
        {rows.map(([t, d, r]) => <div key={t}><dt>{t}</dt><dd>{d.replace(/\.$/, "")}. <Src list={r} /></dd></div>)}
      </dl>
      <h3 className="dp-h3">What happened, latest first</h3>
      <ol className="dp-line">{[...EVENTS[kase.iso].ev].sort((a, b) => at(b[0]) - at(a[0])).map(([d, w, t]) => <li key={d + t} className={`is-${w}`}><time>{when(d)}</time><p>{t}. <i>{WHO[w]}</i></p></li>)}</ol>
      <p className="dp-note">Status and sources checked {CHECKED}.</p>
    </section>
  );
}
