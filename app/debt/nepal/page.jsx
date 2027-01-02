/**
 * The Nepal explorer (2 Jan 2027): the debt office's own tables, lender by lender, in place of the plain country page.
 * Every sentence is filled from lib/nepal-debt.json, so it stays true when the monthly job adds a report.
 */
import Link from "next/link";
import { DocShell, JsonLd } from "@/components/Doc";
import WB from "@/lib/debt-data.json";
import { bn, saved } from "@/lib/debt-pages.mjs";
import { RATINGS, WORDS, rated } from "@/lib/watch.mjs";
import Byline from "@/components/Byline";
import NP from "@/lib/nepal-debt.json";
import { SITE_URL } from "@/lib/pages";
import { LENDERS, CURRENCY, MONTHS, LAST, YEAR_AGO, DUE, monthName, rs, usd, rate } from "@/lib/nepal.mjs";

const pct = (a, b, d = 0) => `${((100 * a) / b).toFixed(d)}%`;
const rows = Object.entries(LAST.lenders).sort((a, b) => b[1] - a[1]), two = rows[0][1] + rows[1][1];
// The debt office prints the ratio but not the GDP it divides by, so that is worked back from its own two numbers.
const gdpOf = (m) => (100 * m.total) / m.gdp, NSO = gdpOf(LAST) > 6.55e5 && gdpOf(LAST) < 6.65e5;   // 2025/26 estimate, in crore
const lede = `Nepal's government owed ${rs(LAST.total)} in ${monthName(LAST.k)}, or about ${usd(LAST.total)}. That is ${Math.round(LAST.gdp)}% of what the economy produces in a year. ${pct(LAST.ext, LAST.total)} of it is owed abroad.`;
export const metadata = { title: "Who does Nepal owe? Nepal's public debt, lender by lender | Ledge Desk", description: lede, alternates: { canonical: "/debt/nepal" } };

export default function Nepal() {
  const big = rows.slice(0, 6), rest = rows.slice(6).reduce((a, [, v]) => a + v, 0);
  const stack = [...big.map(([k, v]) => [LENDERS[k]?.[0].replace(/,.*/, "") || k, v, LENDERS[k]?.[1] || "other"]), ["Eleven others".replace("Eleven", String(rows.length - 6)), rest, "other"]];
  const cur = Object.entries(LAST.cur).sort((a, b) => b[1] - a[1]), curTop = cur.filter(([, v]) => v / LAST.ext >= 0.005), small = cur.filter(([, v]) => v / LAST.ext < 0.005), smallSum = small.reduce((a, [, v]) => a + v, 0);
  const maxM = Math.max(...MONTHS.map((m) => m.total)), maxD = Math.max(...DUE.due.map(([, v]) => v)), wb = saved(WB, "NPL").rows.at(-1);
  const soon = DUE.due.slice(0, 5).reduce((a, [, v]) => a + v, 0), all = DUE.due.reduce((a, [, v]) => a + v, 0);
  return (
    <div className="dp np">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "Nepal government debt by lender, monthly", description: lede, url: `${SITE_URL}/debt/nepal`, isBasedOn: "https://pdmo.gov.np/pages/monthlyrepo", temporalCoverage: `${MONTHS[0].k}/${LAST.k}`, distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE_URL}/debt/nepal/data` } }} />
      <DocShell crumbs={[{ t: "Who owes whom", href: "/debt" }, { t: "Nepal" }]}>
        <header className="dp-col">
          <div className="dp-colt"><h1>Who does Nepal owe?</h1><p>{lede}</p><p className="np-p2">{LENDERS[rows[0][0]][0]} and {LENDERS[rows[1][0]][0]} loans make up {pct(two, LAST.ext)} of the foreign debt.</p><Byline data={NP.fetched} cases={false} /></div>
          <div className="dp-stack" role="img" aria-label={`Foreign debt by lender: ${stack.map(([n, v]) => `${n} ${usd(v)}`).join(", ")}`}>
            {stack.map(([n, v, k], i) => <div key={n} className={`k-${k}${i === 1 ? " is-two" : ""}`} style={{ flexGrow: Math.max(v / LAST.ext, 0.06) }}><b>{n}</b><span>{usd(v)}</span></div>)}
          </div>
        </header>

        <dl className="dp-figs">
          <div><dt>Everything the government owes</dt><dd>{usd(LAST.total)}</dd></div>
          <div><dt>Owed abroad</dt><dd>{usd(LAST.ext)}</dd></div>
          <div><dt>Owed at home</dt><dd>{usd(LAST.dom)}</dd></div>
          <div><dt>Share of the economy</dt><dd>{LAST.gdp.toFixed(1)}%</dd></div>
        </dl>
        <p className="dp-note">All for {monthName(LAST.k)}. Dollars are converted at the debt office's rate of Rs {rate(LAST).toFixed(1)}. The share of the economy is the debt office's own: {rs(LAST.total)} of debt against a GDP of {rs(gdpOf(LAST))}{NSO && <>, the <a href="https://www.b360nepal.com/detail/28741/nso-projects-national-gdp-at-rs-66tn-growth-estimated-at-385-pc-for-fy-202526">National Statistics Office's preliminary estimate</a> for the budget year to mid-July 2026</>}. Amounts are rounded, so the parts may not add exactly to the total.</p>

        <section className="dp-sec">
          <h2>Every foreign lender</h2>
          <div className="np-scroll"><table className="np-t">
            <thead><tr><th>Lender</th><th>Dollars</th><th>Rupees</th><th>Share</th>{YEAR_AGO && <th>A year earlier</th>}</tr></thead>
            <tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{LENDERS[k]?.[0] || k}</th><td>{usd(v)}</td><td>{rs(v)}</td><td>{v / LAST.ext < 0.001 ? "under 0.1%" : pct(v, LAST.ext, 1)}</td>{YEAR_AGO && <td>{YEAR_AGO.lenders[k] ? usd(YEAR_AGO.lenders[k], YEAR_AGO) : "none"}</td>}</tr>)}</tbody>
          </table></div>
          <p className="dp-note">{monthName(LAST.k)[0].toUpperCase() + monthName(LAST.k).slice(1)}, at the debt office's rate of Rs {rate(LAST).toFixed(1)} to the dollar. Shares are rounded, so they may not add to exactly 100%.</p>
        </section>

        <section className="dp-sec">
          <h2>What currency it has to be repaid in</h2>
          <p className="dp-p">{pct(cur[0][1], LAST.ext)} is in {cur[0][0] === "SDR" ? "special drawing rights, the IMF's own unit, whose value follows a basket of dollars, euros, yuan, yen and pounds" : CURRENCY[cur[0][0]]}. When the rupee falls against that basket, the debt grows in rupees without a single new loan.</p>
          <ol className="np-bars">{curTop.map(([k, v]) => <li key={k}><span>{CURRENCY[k] || k}</span><i><b style={{ width: pct(v, cur[0][1], 1) }} /></i><em>{pct(v, LAST.ext, 1)}</em></li>)}{small.length > 0 && <li><span>{small.length} others</span><i><b style={{ width: pct(smallSum, cur[0][1], 1) }} /></i><em>{pct(smallSum, LAST.ext, 1)}</em></li>}</ol>
          {small.length > 0 && <p className="dp-note">The others are {small.map(([k, v], i, a) => `${i ? (i === a.length - 1 ? " and " : ", ") : ""}${(CURRENCY[k] || k).replace(/^(?!Saudi|Kuwaiti|Korean|Danish|Japanese|Chinese)./, (x) => x.toLowerCase())} (${v / LAST.ext < 0.0005 ? "under 0.1" : ((100 * v) / LAST.ext).toFixed(1)}%)`).join("")}. Shares are rounded, so they may add to 99.9% or 100.1%.</p>}
        </section>

        <section className="dp-sec">
          <h2>When the debt at home falls due</h2>
          <p className="dp-p">Nepal owes {rs(all)} on treasury bills and bonds sold at home. {pct(soon, all)} of it has to be repaid or replaced within five budget years. The debt office doesn't publish the same table for foreign loans.</p>
          <div className="dp-years np-due" role="img" aria-label={DUE.due.map(([y, v]) => `${y}/${String(y + 1).slice(2)}: ${rs(v)}`).join(", ")}>
            {DUE.due.map(([y, v], i) => <div key={y}><p><i style={{ height: pct(v, maxD, 1) }} className={i < 5 ? "on" : ""}>{i === 0 && <b>{rs(v)}</b>}</i></p><span>{i % 3 === 0 ? `${y - 57}` : ""}</span></div>)}
          </div>
          <p className="dp-note">Budget years start in mid-July. The first is {DUE.due[0][0] - 57}/{String(DUE.due[0][0] - 56).slice(2)}, which is {DUE.due[0][0]}/{String(DUE.due[0][0] + 1).slice(2)} in Nepal's calendar.</p>
          <details className="dp-more"><summary>Every year as a table</summary>
            <div className="np-scroll"><table className="np-t np-all"><thead><tr><th>Budget year</th><th>Falling due</th><th>Share</th></tr></thead>
            <tbody>{DUE.due.map(([y, v]) => <tr key={y}><th scope="row">{y - 57}/{String(y - 56).slice(2)}</th><td>{rs(v)}</td><td>{pct(v, all, 1)}</td></tr>)}</tbody></table></div>
          </details>
        </section>

        <section className="dp-sec">
          <h2>Month by month</h2>
          <div className="dp-years np-months" role="img" aria-label={MONTHS.map((m) => `${monthName(m.k)}: ${rs(m.total)}`).join(", ")}>
            {MONTHS.map((m, i) => <div key={m.k}><p><i style={{ height: pct(m.total, maxM, 1) }} className="np-two"><u style={{ height: pct(m.ext, m.total, 1) }} />{(i === 0 || i === MONTHS.length - 1) && <b>{rs(m.total)}</b>}</i></p><span>{i % 4 === 0 ? new Date(`${m.k}-15`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) : ""}</span></div>)}
          </div>
          <p className="np-key"><span><i className="is-ext" />Owed abroad</span><span><i />Owed at home</span></p>
          <div className="np-scroll np-mt"><table className="np-t np-all">
            <thead><tr><th>Mid-month</th><th>Total</th><th>Abroad</th><th>At home</th><th>Of GDP</th></tr></thead>
            <tbody>{[...MONTHS].reverse().map((m) => <tr key={m.k}><th scope="row">{new Date(`${m.k}-15`).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</th>{[m.total, m.ext, m.dom].map((v, i) => <td key={i}>{Math.round(v / 100).toLocaleString("en-GB")}</td>)}<td>{m.gdp.toFixed(1)}%</td></tr>)}</tbody>
          </table></div>
          <p className="dp-note">Billions of rupees, at the middle of each month. August 2025 is missing because that report's lender table doesn't add up. The last column moves partly because the debt office changes the GDP figure it divides by.</p>
        </section>

        <section className="dp-sec">
          <h2>The IMF</h2>
          <p className="dp-p">Nepal finished its last IMF programme on 5 June 2026, after seven reviews and about $384m. It still owes the IMF {usd(LAST.lenders.IMF)}. It has no restructuring under way. The IMF and World Bank's joint analysis of {rated(RATINGS.NPL.date)} gives its foreign debt their rating “{WORDS[RATINGS.NPL.ext].toLowerCase()}”.</p>
          <p className="dp-note">Sources: <a href="https://www.imf.org/en/news/articles/2026/06/08/pr26188-nepal-imf-exec-board-concludes-2026-article-iv-consult-completes-seventh-review-ecf">IMF, 8 June 2026</a>; <a href={RATINGS.NPL.url}>joint debt sustainability analysis</a></p>
        </section>

        <section className="dp-sec">
          <h2>Why you will see other numbers</h2>
          <dl className="dp-case">
            <div><dt>World Bank: {bn(wb.total)}</dt><dd>Foreign debt at the end of {wb.year}. It adds what Nepali companies and banks owe abroad, and short-term debt, to what the government owes.</dd></div>
            <div><dt>Debt office: {usd(LAST.ext)}</dt><dd>Only what the government itself owes abroad, in {monthName(LAST.k)}.</dd></div>
            <div><dt>“Rs 30 trillion”</dt><dd>Printed by some papers in October 2026. The debt had passed Rs 3 trillion. The Nepali figure is 30 kharba, and one kharba is 100 billion.</dd></div>
          </dl>
        </section>

        <section className="dp-sec">
          <h2>Where this comes from</h2>
          <p className="dp-p">The figures are read from the <a href="https://pdmo.gov.np/pages/monthlyrepo">Public Debt Management Office's monthly reports</a>. A month is used only when its lenders and its currencies both add up to the office's own total. August 2025 is missing because its lender table doesn't.</p>
          <p className="np-acts"><a className="btn pri" href="/debt/nepal/data">Download the figures (CSV)</a><a className="btn" href={LAST.src}>Latest report (PDF)</a></p>
          <p className="dp-note">To cite: Ledge Desk, “Who does Nepal owe?”, {SITE_URL.replace("https://", "")}/debt/nepal, figures for {monthName(LAST.k)}. <Link href="/method">How the site is made</Link></p>
        </section>
      </DocShell>
    </div>
  );
}
