import Link from "next/link";
import { DocShell } from "@/components/Doc";
import Byline from "@/components/Byline";
import CaseFile from "@/components/CaseFile";
import { CASES, CHECKED } from "@/lib/sovereign";
// Venezuela doesn't report to the World Bank's debt statistics, so it has a case but no figures page.
const kase = CASES.find((c) => c.iso === "VEN");
export const metadata = { title: "Who does Venezuela owe? The debt and the restructuring | Ledge Desk", description: kase.now, alternates: { canonical: "/debt/venezuela" } };
export default function Page() {
  return (
    <div className="dp">
      <DocShell crumbs={[{ t: "Who owes whom", href: "/debt" }, { t: "Venezuela" }]}>
        <h1>Who does Venezuela owe?</h1>
        <p className="dp-intro">Nobody outside the government knows exactly. Venezuela doesn't report its debts to the World Bank. In November 2026 it put the total at $237.5bn, including $110.1bn of bonds with unpaid interest.</p>
        <Byline />
        <CaseFile kase={kase} />
        <section className="dp-sec"><p className="dp-note">To cite: Ledge Desk, “Who does Venezuela owe?”, ledgedesk.com/debt/venezuela, checked {CHECKED}. <Link href="/method">How the site is made</Link></p></section>
      </DocShell>
    </div>
  );
}
