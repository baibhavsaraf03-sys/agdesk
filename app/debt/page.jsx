import Link from "next/link";
import { DocShell } from "@/components/Doc";
import EmailBox from "@/components/EmailBox";
import { debtCountries } from "@/lib/debt-pages.mjs";
import { creditorMix } from "@/lib/sovdata.mjs";
import { CASES, STAGES } from "@/lib/sovereign";
import { bn } from "@/lib/debt-pages.mjs";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [all, mix] = await Promise.all([debtCountries(), creditorMix(CASES.map((c) => c.iso))]);
  const slug = Object.fromEntries(all.map((c) => [c.iso, c.slug]));
  const letters = [...new Set(all.map((c) => c.name.normalize("NFD")[0]))];
  return (
    <div className="dp">
      <DocShell crumbs={[{ t: "Who owes whom" }]}>
        <h1>Who owes whom</h1>
        <p className="dp-intro">What {all.length} countries owe abroad, and to which lenders. Start with the ones renegotiating their debts now.</p>
        <ul className="dp-cases">
          {CASES.map((c) => <li key={c.iso}><Link href={`/debt/${slug[c.iso]}`}>{c.name}</Link><span>{STAGES[c.stage]}</span><em>{bn(mix.countries[c.iso]?.total)}</em></li>)}
        </ul>
        <EmailBox />
        <section className="dp-sec">
          <h2>Every country</h2>
          <div className="dp-az">{letters.map((l) => <div key={l}><b>{l}</b><p>{all.filter((c) => c.name.normalize("NFD")[0] === l).map((c) => <Link key={c.iso} href={`/debt/${c.slug}`}>{c.name}</Link>)}</p></div>)}</div>
          <p className="dp-note">Rich countries do not report to the World Bank's debt statistics, so they are not here.</p>
        </section>
      </DocShell>
    </div>
  );
}
