import Link from "next/link";
import { notFound } from "next/navigation";
import { DocShell } from "@/components/Doc";
import { countryDetail } from "@/lib/sovdata.mjs";
import { debtCountries, describe, bn, lenderName, question } from "@/lib/debt-pages.mjs";
import { CASES, STAGES, CHECKED } from "@/lib/sovereign";

// Each page is built the first time someone opens it and refreshed once a day.
export const revalidate = 86400;
export const dynamicParams = true;
export const generateStaticParams = () => [];

async function load(params) {
  const { country } = await params;
  const all = debtCountries();
  const c = all.find((x) => x.slug === country);
  if (!c) return null;
  const d = await countryDetail(c.iso);
  // An empty answer usually means the World Bank did not reply: throw, so a blank page is never kept.
  if (!d.rows.length) throw new Error(`no World Bank figures for ${c.iso}`);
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
            <div className="dp-colt"><h1>{title}</h1><p>{lede}</p></div>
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

        {d.lenders.length > 0 && (
          <section className="dp-sec">
            <h2>The largest lenders to its government</h2>
            <ol className="dp-lend">
              {d.lenders.map((l) => <li key={l.id}><span>{lenderName(l.name)}</span><em>{bn(l.value)}</em></li>)}
            </ol>
            <p className="dp-note">Debt owed or guaranteed by the government. IMF loans are counted separately.</p>
          </section>
        )}

        <section className="dp-sec">
          <h2>{first.year} to {last.year}</h2>
          <p className="dp-p">{trend}</p>
          <div className="dp-years" role="img" aria-label={d.rows.map((r) => `${r.year}: ${bn(r.total)}`).join(", ")}>
            {d.rows.map((r, i) => <div key={r.year}><p><i style={{ height: `${(100 * r.total) / maxY}%` }} className={r === last ? "on" : ""}>{(r === last || i === 0) && <b>{bn(r.total)}</b>}</i></p><span>{i % 2 === (d.rows.length - 1) % 2 ? r.year : ""}</span></div>)}
          </div>
        </section>

        {kase && (
          <section className="dp-sec">
            <h2>Where the restructuring stands</h2>
            <p className="dp-p"><b>{STAGES[kase.stage]}.</b> {kase.now}</p>
            <dl className="dp-case"><div><dt>Defaulted</dt><dd>{kase.default}</dd></div><div><dt>IMF</dt><dd>{kase.imf}</dd></div><div><dt>Governments</dt><dd>{kase.official}</dd></div><div><dt>Bondholders and banks</dt><dd>{kase.private}</dd></div></dl>
            <p className="dp-note">Checked {CHECKED}. Sources: {kase.src.map((x, i) => <span key={x.u}>{i ? "; " : ""}<a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a></span>)}</p>
          </section>
        )}

        <section className="dp-sec">
          <h2>Other countries</h2>
          <p className="dp-links">{CASES.filter((x) => x.iso !== c.iso && slug[x.iso]).map((x) => <Link key={x.iso} href={`/debt/${slug[x.iso]}`}>{x.name}</Link>)}<Link href="/debt">All countries</Link></p>
          <p className="dp-note">Figures: World Bank, International Debt Statistics, end of {last.year}, in US dollars.</p>
        </section>
      </DocShell>
    </div>
  );
}
