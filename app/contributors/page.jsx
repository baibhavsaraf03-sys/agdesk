import Link from "next/link";
import { notFound } from "next/navigation";
import { DocShell } from "@/components/Doc";
import { OPEN, PIECES, RULES, AGREEMENT } from "@/lib/contributors";
export const metadata = { title: "Contributors | Ledge Desk", description: "Guest pieces on sovereign debt, by invitation.", alternates: { canonical: "/contributors" } };
export default function Contributors() {
  if (!OPEN) notFound();
  return (
    <DocShell crumbs={[{ t: "Contributors" }]}>
      <h1>Contributors</h1>
      <p className="doc-lede">Guest pieces on sovereign debt. They are the writers' own views, kept apart from the data and the case files.</p>
      {PIECES.length > 0 && <ul className="doc-list doc-arts">{PIECES.map((p) => <li key={p.slug}><Link href={`/contributors/${p.slug}`}>{p.title}</Link><span>{p.summary}</span><span className="doc-by">{p.name}, {p.role}</span></li>)}</ul>}
      <section className="doc-sec"><h2>Who writes</h2><p className="doc-p">Writers are invited, or pitch an idea before writing it. Students, researchers, people at debt charities and think tanks, and practitioners writing for themselves are all welcome.</p></section>
      <section className="doc-sec"><h2>The rules</h2><ul className="doc-rules">{RULES.map((r) => <li key={r}>{r}</li>)}</ul></section>
      <section className="doc-sec"><h2>What you agree to</h2><ul className="doc-rules">{AGREEMENT.map((r) => <li key={r}>{r}</li>)}</ul></section>
    </DocShell>
  );
}
