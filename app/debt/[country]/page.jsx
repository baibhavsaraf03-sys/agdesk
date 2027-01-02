import Link from "next/link";
import { notFound } from "next/navigation";
import { DocShell } from "@/components/Doc";
import DATA from "@/lib/debt-data.json";
import { debtCountries, describe, bn, lenderName, question, saved } from "@/lib/debt-pages.mjs";
import { CASES, CHECKED } from "@/lib/sovereign";
import { RATINGS, WORDS, DSA_URL, rated } from "@/lib/watch.mjs";
import CaseFile from "@/components/CaseFile";
import Byline from "@/components/Byline";

// Every page is built with the site from the saved World Bank figures.
export const dynamicParams = false;
export const generateStaticParams = () => debtCountries().filter((c) => DATA.countries[c.iso]).filter((c) => c.iso !== "NPL").map((c) => ({ country: c.slug }))   // Nepal has its own page;

async function load(params) {
  const { country } = await params, all = debtCountries().filter((x) => DATA.countries[x.iso]);
  const c = all.find((x) => x.slug === country);
  if (!c) return null;
  const d = saved(DATA, c.iso);
  return { c, d, all, x: describe(d, c.name) };
}

export async function generateMetadata({ params }) {
  const r = await load(params);
  if (!r) return {};
  return { title: `${question(r.c.name)} Debt by lender, ${r.x.last.year} | Ledge Desk`, description: r.x.lede, alternates: { canonical: `/debt/${r.c.slug}` } };
}

export default async function Page({ params }) {
  const r = await load(params);
  if (!r) notFound();
  const { c, d, all } = r, { last, first, mix, lede, trend } = r.x;
  const kase = CASES.find((x) => x.iso === c.iso);
  const title = question(c.name), slug = Object.fromEntries(all.map((x) => [x.iso, x.slug]));
  const maxY = Math.max(...d.rows.map((y) => y.total));

  return (
    <div className="dp">
      <DocShell crumbs={[{ t: "Who owes whom", href: "/debt" }, { t: c.name }]}>
          <header className="dp-col">
            <div className="dp-colt"><h1>{title}</h1><p>{lede}</p><Byline cases={!!kase} /></div>
            <div className="dp-stack" role="img" aria-label={mix.map((x) => `${x.t} ${bn(x.v)}`).join(", ")}>
              {mix.map((x) => (
                <div key={x.k} className={`k-${x.k}`} style={{ flexGrow: Math.max(x.share, 0.055) }}><b>{x.t}</b><span>{bn(x.v)}</span></div>
              ))}
            </div>
          </header>

        <dl className="dp-figs">
          <div><dt>Total owed abroad</dt><dd>{bn(last.total)}</dd></div>
          {last.gni != null && <div><dt>Share of national income</dt><dd>{Math.round(last.gni)}%</dd></div>}
          {last.service != null && <div><dt>Export earnings spent on repayments</dt><dd>{Math.round(last.service)}%</dd></div>}
          <div><dt>Owed to the IMF</dt><dd>{last.imf ? bn(last.imf) : "Nothing"}</dd></div>
        </dl>

        <p className="dp-note">US dollars, end of {last.year}, from the <a href="https://www.worldbank.org/en/programs/debt-statistics/ids">World Bank's International Debt Statistics</a>. Counts the debts of the government, companies and banks.</p>

        {kase && <CaseFile kase={kase} />}
        {RATINGS[c.iso] && (
          <section className="dp-sec">
            <h2>What the IMF and World Bank say</h2>
            <p className="dp-p"><b>{WORDS[RATINGS[c.iso].ext]}</b>{RATINGS[c.iso].ext === "distress" ? "" : " of debt distress"}, judged on its foreign debt{RATINGS[c.iso].all !== RATINGS[c.iso].ext ? `, and ${WORDS[RATINGS[c.iso].all].toLowerCase()} once debt at home is counted` : ""}. That is from their joint analysis of {rated(RATINGS[c.iso].date)}.</p>
            <p className="dp-note"><a href={RATINGS[c.iso].url}>Read the analysis</a>. <a href={DSA_URL}>How the ratings work</a>. The rating is theirs, not Ledge Desk's.</p>
          </section>
        )}

        {d.lenders.length > 0 && (
          <section className="dp-sec">
            <h2>The largest lenders to its government</h2>
            <ol className="dp-lend">
              {d.lenders.map((l) => <li key={l.id}><span>{lenderName(l.name)}</span><em>{bn(l.value)}</em></li>)}
            </ol>
            <p className="dp-note">US dollars, end of {last.year}. Debt owed or guaranteed by the government. IMF loans are counted separately.</p>
          </section>
        )}

        <section className="dp-sec">
          <h2>{first.year} to {last.year}</h2>
          <p className="dp-p">{trend}</p>
          <div className="dp-years" role="img" aria-label={d.rows.map((r) => `${r.year}: ${bn(r.total)}`).join(", ")}>
            {d.rows.map((r, i) => <div key={r.year}><p><i style={{ height: `${(100 * r.total) / maxY}%` }} className={r === last ? "on" : ""}>{(r === last || i === 0) && <b>{bn(r.total)}</b>}</i></p><span>{i % 2 === (d.rows.length - 1) % 2 ? r.year : ""}</span></div>)}
          </div>
            <details className="dp-more"><summary>Every year as a table</summary>
              <div className="np-scroll"><table className="np-t np-all"><thead><tr><th>End of</th><th>Owed abroad</th><th>Share of national income</th></tr></thead>
              <tbody>{[...d.rows].reverse().map((y) => <tr key={y.year}><th scope="row">{y.year}</th><td>{bn(y.total)}</td><td>{y.gni == null ? "not given" : `${Math.round(y.gni)}%`}</td></tr>)}</tbody></table></div>
              <p className="dp-note">US dollars. World Bank, International Debt Statistics.</p>
            </details>
        </section>

        <section className="dp-sec">
          <h2>Other countries</h2>
          <p className="dp-links">{CASES.filter((x) => x.iso !== c.iso && slug[x.iso]).map((x) => <Link key={x.iso} href={`/debt/${slug[x.iso]}`}>{x.name}</Link>)}<Link href="/debt">All countries</Link></p>
          <p className="dp-note">Figures: World Bank, International Debt Statistics, end of {last.year}, in US dollars. To cite: Ledge Desk, “{title}”, ledgedesk.com/debt/{c.slug}, checked {CHECKED}. <Link href="/method">How the site is made</Link></p>
        </section>
      </DocShell>
    </div>
  );
}
