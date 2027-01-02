import { notFound } from "next/navigation";
import { DocShell } from "@/components/Doc";
import { Markdown } from "@/lib/markdown";
import { OPEN, PIECES } from "@/lib/contributors";
const find = async (params) => { const { slug } = await params; return OPEN ? PIECES.find((p) => p.slug === slug) : null; };
export async function generateMetadata({ params }) { const p = await find(params); return p ? { title: `${p.title} | Ledge Desk`, description: p.summary, authors: [{ name: p.name }], alternates: { canonical: `/contributors/${p.slug}` } } : {}; }
export default async function Piece({ params }) {
  const p = await find(params);
  if (!p) notFound();
  const day = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <DocShell crumbs={[{ t: "Contributors", href: "/contributors" }, { t: p.name }]}>
      <article className="doc-article">
        <p className="ct-label">Contributor view</p>
        <h1>{p.title}</h1>
        <p className="doc-by">{p.name}, {p.role}. {day(p.published)}</p>
        <p className="ct-disc"><b>Interests:</b> {p.conflicts} <b>Use of AI:</b> {p.ai}</p>
        <div className="doc-body"><Markdown text={p.body} /></div>
        <section className="doc-sec"><h2>Sources</h2><ul className="doc-rules">{p.sources.map((s) => <li key={s.u}><a href={s.u}>{s.t}</a></li>)}</ul></section>
        {p.corrections?.length > 0 && <section className="doc-sec"><h2>Corrections</h2><ul className="doc-rules">{p.corrections.map((c) => <li key={c.d + c.t}>{day(c.d)}: {c.t}</li>)}</ul></section>}
        <p className="doc-by">Copyright {p.name}. Published under CC BY 4.0. These are the writer's views, not Ledge Desk's.</p>
      </article>
    </DocShell>
  );
}
