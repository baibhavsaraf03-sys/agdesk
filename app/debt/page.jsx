import Link from "next/link";
import { DocShell } from "@/components/Doc";
import DATA from "@/lib/debt-data.json";
import { CASES, STAGES } from "@/lib/sovereign";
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
        <ul className="dp-cases">
          {CASES.map((c) => <li key={c.iso}>{slug[c.iso] ? <Link href={`/debt/${slug[c.iso]}`}>{c.name}</Link> : <Link href="/debt/venezuela">{c.name}</Link>}<span>{STAGES[c.stage]}</span><em>{bn(saved(DATA, c.iso)?.rows.at(-1).total)}</em></li>)}
        </ul>
        <section className="dp-sec">
          <h2>Every country</h2>
          <div className="dp-az">{letters.map((l) => <div key={l}><b>{l}</b><p>{all.filter((c) => c.name.normalize("NFD")[0] === l).map((c) => <Link key={c.iso} href={`/debt/${c.slug}`}>{c.name}</Link>)}</p></div>)}</div>
          <p className="dp-note">Rich countries do not report to the World Bank's debt statistics, so they are not here. Venezuela does not either.</p>
        </section>
      </DocShell>
    </div>
  );
}
