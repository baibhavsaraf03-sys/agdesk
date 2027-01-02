import Link from "next/link";
import { DocShell } from "@/components/Doc";
import Byline from "@/components/Byline";
import { CHECKED } from "@/lib/sovereign";
export const metadata = { title: "How Ledge Desk is made: sources, checks and corrections", description: "Where the debt figures and case records come from, how they are checked, what AI does, and how to report a mistake.", alternates: { canonical: "/method" } };
export default function Method() {
  return (
    <DocShell crumbs={[{ t: "How it is made" }]}>
      <article className="doc-article doc-body">
        <h1>How it is made</h1>
        <Byline />
        <p className="doc-lede">Ledge Desk follows countries that can't pay their debts: who they owe, what has been agreed, and who is holding out.</p>
        <h2>Figures</h2>
        <p>What each country owes abroad comes from the World Bank's International Debt Statistics, used under its CC BY 4.0 licence. It is saved on the site and checked for changes every month. <Link href="/debt/nepal">Nepal</Link> also has its debt office's own monthly tables, which are used only when they add up.</p>
        <h2>Cases</h2>
        <p>A country is listed when it is restructuring its debt, has formally asked to, or is in default with no deal. Each record gives the IMF programme, other governments and bondholders separately, because they settle at different times. The status and each of those three parts carry their own dated source links. All of them were last checked on {CHECKED}.</p>
        <p>Dates are only as exact as the source. If a report gives a month, so does the tracker.</p>
        <h2>What it leaves out</h2>
        <p>There are no predictions and no advice to governments. Ledge Desk doesn't rate countries: the <Link href="/watch">Distress watch</Link> uses the joint IMF and World Bank ratings, linked to each report. Loans between governments are often secret, so a total can miss debts nobody has published.</p>
        <h2>What AI does</h2>
        <p>AI tools help build the site, search for changes and draft the case notes, which are checked against the linked sources. That is why pages say “edited by” and not “by”. The sentences on country pages are filled in from the figures by fixed rules. The market notes in the <Link href="/desk">Markets</Link> section are written by AI and say so.</p>
        <h2>Mistakes</h2>
        <p>If something is wrong or out of date, please <a href="https://github.com/baibhavsaraf03-sys/agdesk/issues">report it here</a> with a source. Corrections are made on the page and the date checked is changed.</p>
        <h2>Money</h2>
        <p>The site is free and carries no adverts or sponsors. Nobody it writes about pays for it.</p>
      </article>
    </DocShell>
  );
}
