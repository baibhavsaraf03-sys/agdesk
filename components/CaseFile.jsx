/** One restructuring: where it stands, what happened and when, and the sources. Shared by every country page with a case. */
import { STAGES, CHECKED } from "@/lib/sovereign";
import { EVENTS, WHO, when, at } from "@/lib/case-events";

export default function CaseFile({ kase }) {
  return (
          <section className="dp-sec">
            <h2>Where the restructuring stands</h2>
            <p className="dp-p"><b>{STAGES[kase.stage]}.</b> {kase.now}</p>
            <ol className="dp-line">{[...EVENTS[kase.iso].ev].sort((a, b) => at(b[0]) - at(a[0])).map(([d, w, t]) => <li key={d + t} className={`is-${w}`}><time>{when(d)}</time><p>{t}.<i>{WHO[w]}</i></p></li>)}</ol>
            <dl className="dp-case"><div><dt>Defaulted</dt><dd>{kase.default}</dd></div><div><dt>IMF</dt><dd>{kase.imf}</dd></div><div><dt>Governments</dt><dd>{kase.official}</dd></div><div><dt>Bondholders and banks</dt><dd>{kase.private}</dd></div></dl>
            <p className="dp-note">Checked {CHECKED}. Sources: {kase.src.map((x, i) => <span key={x.u}>{i ? "; " : ""}<a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a></span>)}</p>
          </section>
  );
}
