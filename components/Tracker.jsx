/**
 * The front page as a sovereign debt restructuring tracker (2 Jan 2027, owner: "the main portion being
 * sovereign debt restructuring", with everything else kept behind Markets). Plain server-rendered HTML
 * apart from the country search and the headlines. Three openings to choose from: `v` a, b or c.
 */
import Link from "next/link";
import DATA from "@/lib/debt-data.json";
import { CASES, CHECKED, LAW } from "@/lib/sovereign";
import { EVENTS, WHO, when, at, lastOf, moves } from "@/lib/case-events";
import { bn, debtCountries, describe, saved } from "@/lib/debt-pages.mjs";
import { featured, WATCH, WORDS, rated } from "@/lib/watch.mjs";
import { LAST, LENDERS, monthName, usd, rs } from "@/lib/nepal.mjs";
import { CountryFind, DebtNews, Count } from "./TrackerLive";

const ALL = debtCountries().filter((c) => DATA.countries[c.iso]);
const SLUG = Object.fromEntries(ALL.map((c) => [c.iso, c.slug]));
const NAME = Object.fromEntries(CASES.map((c) => [c.iso, c.name]));
const href = (iso) => `/debt/${SLUG[iso] || "venezuela"}`;   // Venezuela has a case but no World Bank figures
const LIVE = CASES.filter((c) => c.stage !== "done"), DONE = CASES.filter((c) => c.stage === "done");
const byNews = [...LIVE].sort((a, b) => at(lastOf(b.iso)[0]) - at(lastOf(a.iso)[0]));
const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const TITLE = `${NUM[LIVE.length]} countries are renegotiating what they owe`;
const LEDE = "Who they owe, what has been agreed, and who is still holding out.";

/** IMF, governments, bondholders: how far each has got, in words and a mark. */
function Steps({ iso }) {
  const s = EVENTS[iso].steps, g = s.gov;
  const gov = Array.isArray(g) ? ["part", `${g[0]} of ${g[1]} signed`] : { done: ["done", "Agreed"], paused: ["part", "Payments paused"], talks: ["part", "Talking"], none: ["none", "Nothing agreed"] }[g];
  const bond = { done: ["done", "Agreed"], holdout: ["part", "Agreed, one in court"], none: ["none", "Nothing agreed"] }[s.bonds];
  const imf = { done: ["done", "Programme"], none: ["none", "No programme"] }[s.imf];
  return (
    <dl className="tk-steps">
      {[["IMF", imf], ["Governments", gov], ["Bondholders", bond]].map(([t, [k, v]]) => <div key={t} className={`is-${k}`}><dt>{t}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

function CaseRow({ c }) {
  const [d, , t] = lastOf(c.iso), owes = saved(DATA, c.iso)?.rows.at(-1).total;
  return (
    <li className="tk-case">
      <div className="tk-who"><h3><Link href={href(c.iso)}>{c.name}</Link></h3><p>{owes ? `${bn(owes)} owed abroad, end of ${DATA.latest}` : "$237.5bn by its own count, Nov 2026"}</p></div>
      <Steps iso={c.iso} />
      <div className="tk-last"><p><time>{when(d)}</time> {t}.</p>{EVENTS[c.iso].waiting && <p className="tk-wait"><i>Waiting on</i> {EVENTS[c.iso].waiting[0].toLowerCase() + EVENTS[c.iso].waiting.slice(1)}.</p>}</div>
    </li>
  );
}

const Top = () => (
  <header className="tk-top">
    <Link href="/" className="tk-mark">Ledge Desk</Link>
    <nav aria-label="Sections"><Link href="/watch"><span className="tk-wide">Distress </span><span className="tk-w">watch</span></Link>{" "}<Link href="/debt">Countries</Link>{" "}<Link href="/debt/nepal">Nepal</Link>{" "}<Link href="/method">Method</Link>{" "}<Link href="/about">About</Link></nav>
  </header>
);

/** Years each country has waited: one line a country, from default to settlement with bondholders, then on to today. */
function Wait() {
  const A = 2017, B = 2027.05, x = (y) => `${(100 * (Math.max(y, A) - A)) / (B - A)}%`, now = 2027;
  const rows = [...CASES].filter((c) => EVENTS[c.iso].start).sort((a, b) => at(EVENTS[a.iso].start) - at(EVENTS[b.iso].start));
  const span = (n) => { const m = Math.round(n * 12), y = Math.floor(m / 12), r = m % 12; return [y && `${y} year${y > 1 ? "s" : ""}`, r && `${r} month${r > 1 ? "s" : ""}`].filter(Boolean).join(" "); };
  return (
    <figure className="tk-chart">
      <div className="tk-axis" aria-hidden="true">{[2017, 2019, 2021, 2023, 2025, 2027].map((y) => <span key={y} style={{ left: x(y) }}>{y}</span>)}</div>
      <ol>
        {rows.map((c) => {
          const e = EVENTS[c.iso], s = at(e.start), b = e.bonds ? at(e.bonds) : now, done = c.stage === "done";
          return (
            <li key={c.iso}>
              <Link href={href(c.iso)}>{c.name}</Link>
              <div className="tk-track">
                <i className="tk-bar" style={{ left: x(s), width: `calc(${x(b)} - ${x(s)})` }} />
                {e.bonds && !done && <i className="tk-rest" style={{ left: x(b), width: `calc(${x(now)} - ${x(b)})` }} />}
                {e.ev.filter(([, w]) => w === "gov" || w === "court").map(([d, w, t]) => <i key={d + t} className={`tk-dot is-${w}`} style={{ left: x(at(d)) }} title={`${when(d)}: ${t}`} />)}
              </div>
              <em>{e.bonds ? `${span(b - s)} to settle` : `${span(now - s)}, no deal`}</em>
            </li>
          );
        })}
      </ol>
      <figcaption><span><i className="k-bar" />Bondholders unpaid</span><span><i className="k-rest" />Settled, governments still signing</span><span><i className="k-gov" />Governments act</span><span><i className="k-court" />Court ruling</span></figcaption>
    </figure>
  );
}

function Hero({ v }) {
  const m = moves(1)[0];
  const news = <p className="tk-new"><time>{when(m.d)}</time><Link href={href(m.iso)}>{NAME[m.iso]}</Link>: {m.t}.</p>;
  if (v === "b") return (
    <section className="tk-hero tk-wall"><Top />
      <div className="tk-hang">
        <div className="tk-state"><h1>{TITLE}.</h1><p>{LEDE}</p>{news}</div>
        <figure><img src="/archive/taxgatherers.jpg" alt="Two Tax Gatherers, a 16th-century painting in a gilt frame: one man writes in a ledger while the other counts coins" /><figcaption>Marinus van Reymerswaele, Two Tax Gatherers, about 1540</figcaption></figure>
      </div>
    </section>
  );
  if (v === "c") return (
    <section className="tk-hero tk-plain"><Top />
      <div className="tk-state is-wide"><h1>How long it takes a country to settle its debts</h1><p>{LEDE} {NUM[LIVE.length]} cases are still open.</p></div>
      <Wait />
    </section>
  );
  return (
    <section className="tk-hero tk-paint">
      <img src="/archive/moneychanger.jpg" alt="" />
      <Top />
      <div className="tk-state"><h1>{TITLE}.</h1><p>{LEDE}</p>{news}</div>
      <span className="tk-credit">Rembrandt, The Money Changer, 1627</span>
    </section>
  );
}

/** One country a week from the Distress watch, with the official rating and its report. */
function Featured() {
  const c = featured(), d = saved(DATA, c.iso), x = d && describe(d, c.name);
  const says = c.r && { distress: "says it is in debt distress", high: "puts it at high risk of debt distress", moderate: "puts it at moderate risk of debt distress", low: "puts it at low risk of debt distress" }[c.r.ext];
  return (
    <section className="tk-sec tk-feat">
      <div><h2>{c.name}, this week's country</h2><Link className="tk-more" href={`/debt/${c.slug}`}>Who it owes, and how much</Link></div>
      <div>
        {x && <p>{x.lede}</p>}
        {c.kase && <p>{c.kase.now}</p>}
        {c.r && <p>The IMF and World Bank's <a href={c.r.url}>joint analysis of {rated(c.r.date)}</a> {says}.</p>}
        <p className="tk-note"><Link href="/watch">All {WATCH.length} countries on the Distress watch</Link></p>
      </div>
    </section>
  );
}

export default function Tracker({ v = "a" }) {
  const ham = LAW.find((l) => l.t.startsWith("Hamilton")), bills = LAW.find((l) => l.t.startsWith("New York bills"));
  return (
    <div className={`tk tk-${v}`}>
      <Count />
      <Hero v={v} />
      <main>
        <section className="tk-sec">
          <h2>Open cases</h2>
          <ol className="tk-cases">{byNews.map((c) => <CaseRow key={c.iso} c={c} />)}</ol>
          <p className="tk-note">Finished: {DONE.map((c, i) => <span key={c.iso}>{i ? " and " : ""}<Link href={href(c.iso)}>{c.name}</Link></span>)}. Amounts are in US dollars, from the <a href="https://www.worldbank.org/en/programs/debt-statistics/ids">World Bank's International Debt Statistics</a>. Every case checked against its sources on {CHECKED}; the sources are on each country's page.</p>
        </section>

        {v !== "c" && <section className="tk-sec tk-long"><h2>How long it takes to settle</h2><Wait /></section>}

        <div className="tk-two">
          <section className="tk-sec">
            <h2>What has happened</h2>
            <ol className="tk-moves">{moves(9).map((m) => <li key={m.iso + m.d + m.t}><time>{when(m.d)}</time><p><Link href={href(m.iso)}>{NAME[m.iso]}</Link>{" "}{m.t}. <i>{WHO[m.who]}</i></p></li>)}</ol>
          </section>
          <section className="tk-sec">
            <h2>In court</h2>
            <article className="tk-law"><h3>{ham.t.replace(/ \(.*/, "")}</h3><p>{ham.d}</p><p className="tk-src">{ham.src.map((s, i) => <span key={s.u}>{i ? "; " : ""}<a href={s.u}>{s.t}</a></span>)}</p></article>
            <article className="tk-law"><h3>New York's two debt bills</h3><p>{bills.d}</p></article>
          </section>
        </div>

        <Featured />

        <section className="tk-np">
          <div><h2>What Nepal owes</h2><p>Nepal's government owed {rs(LAST.total)} in {monthName(LAST.k)}, about {usd(LAST.total)}. The explorer shows every foreign lender, the currencies, and when the debt at home falls due, from the debt office's own monthly reports.</p><Link className="tk-go" href="/debt/nepal">See who Nepal owes</Link></div>
          <ol>{Object.entries(LAST.lenders).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v], i, a) => <li key={k}><span>{LENDERS[k][0].replace(/,.*/, "")}</span><i style={{ width: `${(100 * v) / a[0][1]}%` }} /><em>{usd(v)}</em></li>)}</ol>
        </section>

        <section className="tk-sec">
          <h2>Any country</h2>
          <p className="tk-p">What {ALL.length} countries owe abroad, and to whom.</p>
          <CountryFind list={ALL.map((c) => [c.name, c.slug])} />
        </section>

        <DebtNews />

        <section className="tk-sec tk-by">
          <h2>Who keeps this</h2>
          <p className="tk-p">Ledge Desk is a free research site by Baibhav Saraf, a postgraduate at the University of St Andrews who writes on sovereign debt. Figures come from the World Bank and national debt offices. Each case links to its sources, and nothing here is sponsored. <Link href="/method">How it is made</Link></p>
        </section>
      </main>
      <footer className="tk-foot"><p>Research and public data. Not investment, legal or financial advice.</p><p><Link href="/watch">Distress watch</Link>{" "}<Link href="/debt">Countries</Link>{" "}<Link href="/method">How it is made</Link>{" "}<Link href="/about">About</Link>{" "}<Link href="/privacy">Privacy</Link></p><p className="tk-other">Separate from the debt research: <Link href="/info">Markets, lessons and glossary</Link></p></footer>
    </div>
  );
}
