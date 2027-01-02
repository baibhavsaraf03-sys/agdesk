import Link from "next/link";
import { DocShell } from "@/components/Doc";
import DATA from "@/lib/debt-data.json";
import { CASES, STAGES, STAGE_MEANS, CHECKED } from "@/lib/sovereign";
import Byline from "@/components/Byline";
import { Src } from "@/components/CaseFile";
import { bn, debtCountries, saved } from "@/lib/debt-pages.mjs";

export const metadata = { title: "Who owes whom: every country's foreign debt by lender | Ledge Desk", description: "What 120 countries owe abroad and to which lenders, from the World Bank, with the state of every live debt restructuring.", alternates: { canonical: "/debt" } };

export default function Page() {
  const all = debtCountries().filter((c) => DATA.countries[c.iso]);
  const slug = Object.fromEntries(all.map((c) => [c.iso, c.slug]));
  const letters = [...new Set(all.map((c) => c.name.normalize("NFD")[0]))];
  return (
    <div className="dp">
      <DocShell crumbs={[{ t: "Who owes whom" }]}>
        <h1>Who owes whom</h1>
        <p className="dp-intro">What {all.length} countries owe abroad, and to which lenders. Start with the ones renegotiating their debts now.</p>
        <Byline />
        <p className="dp-key"><span>Country and where its restructuring stands, checked {CHECKED}</span><span>Owed abroad, end of {DATA.latest}, US dollars</span></p>
        <ul className="dp-cases is-src">
          {CASES.map((c) => <li key={c.iso}>{slug[c.iso] ? <Link href={`/debt/${slug[c.iso]}`}>{c.name}</Link> : <Link href="/debt/venezuela">{c.name}</Link>}<span><a className="dp-stage" href="#labels">{STAGES[c.stage]}</a><Src list={c.ref.stage} /></span><em>{bn(saved(DATA, c.iso)?.rows.at(-1).total) || <a href="#venezuela">No figure</a>}</em></li>)}
        </ul>
        <p className="dp-note">Amounts are everything owed to lenders abroad by the government, companies and banks, from the <a href="https://www.worldbank.org/en/programs/debt-statistics/ids">World Bank's International Debt Statistics</a>. “bn” is a thousand million.</p>
        <p className="dp-note" id="venezuela">Venezuela has no figure because it doesn't report to those statistics. Its government put the total at $237.5bn in November 2026 (<Src list={[CASES.find((c) => c.iso === "VEN").ref.stage[0]]} />). That counts unpaid interest and the state oil company's debts, so it can't be compared with the column above.</p>

        <section className="dp-sec" id="labels">
          <h2>What the labels mean</h2>
          <dl className="dp-case">{[...new Set(CASES.map((c) => c.stage))].map((k) => <div key={k}><dt>{STAGES[k]}</dt><dd>{STAGE_MEANS[k]}</dd></div>)}</dl>
          <p className="dp-note">The labels are Ledge Desk's own shorthand for what the sources report. They aren't ratings.</p>
        </section>
        <section className="dp-sec">
          <h2>Every country</h2>
          <div className="dp-az">{letters.map((l) => <div key={l}><b>{l}</b><p>{all.filter((c) => c.name.normalize("NFD")[0] === l).map((c) => <Link key={c.iso} href={`/debt/${c.slug}`}>{c.name}</Link>)}</p></div>)}</div>
          <p className="dp-note">Rich countries do not report to the World Bank's debt statistics, so they are not here.</p>
        </section>
      </DocShell>
    </div>
  );
}
