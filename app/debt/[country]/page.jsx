import Link from "next/link";
import { notFound } from "next/navigation";
import { DocShell } from "@/components/Doc";
import EmailBox from "@/components/EmailBox";
import { countryDetail } from "@/lib/sovdata.mjs";
import { debtCountries, describe, money, bn, lenderName, inText } from "@/lib/debt-pages.mjs";
import { drawCountry } from "@/lib/debt-map.mjs";
import { CASES, STAGES } from "@/lib/sovereign";

export const dynamic = "force-dynamic"; // mock-up: three heads to choose from (?v=map|ledger|column)

const Map = ({ m, cls }) => m && (
  <svg className={`dp-map ${cls}`} viewBox={`0 0 ${m.w} ${m.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {m.near.map((d, i) => <path key={i} d={d} className="dp-near" />)}
    <path d={m.d} className="dp-it" />
  </svg>
);

export default async function Page({ params, searchParams }) {
  const { country } = await params, v = (await searchParams).v || "map";
  const c = (await debtCountries()).find((x) => x.slug === country);
  if (!c) notFound();
  const d = await countryDetail(c.iso);
  if (!d.rows.length) notFound();
  const { last, first, mix, lede, trend } = describe(d, c.name);
  const kase = CASES.find((x) => x.iso === c.iso);
  const title = `Who does ${inText(c.name)} owe?`;
  const maxY = Math.max(...d.rows.map((r) => r.total)), maxL = d.lenders[0]?.value || 1;
  const wide = v === "map" ? drawCountry(c.name, 1280, 600, [[660, 50], [1220, 550]]) : null;
  const tall = v === "map" ? drawCountry(c.name, 390, 560, [[60, 40], [330, 310]]) : null;

  return (
    <div className={`dp dp-${v}`}>
      <DocShell crumbs={v === "map" ? [] : [{ t: "Who owes whom", href: "/debt" }, { t: c.name }]}>
        {v === "map" && (
          <header className="dp-hero">
            <Map m={wide} cls="w" /><Map m={tall} cls="t" />
            <div className="dp-over"><h1>{title}</h1><p>{lede}</p></div>
          </header>
        )}
        {v === "ledger" && (
          <header className="dp-led">
            <h1>{title}</h1>
            <p className="dp-big">{money(last.total)}</p>
            <p className="dp-sub">{lede.replace(/^.*?\. /, "")} {trend}</p>
          </header>
        )}
        {v === "column" && (
          <header className="dp-col">
            <div className="dp-colt"><h1>{title}</h1><p>{lede}</p></div>
            <div className="dp-stack" role="img" aria-label={mix.map((x) => `${x.t} ${bn(x.v)}`).join(", ")}>
              {mix.map((x) => (
                <div key={x.k} className={`k-${x.k}`} style={{ flexGrow: Math.max(x.share, 0.055) }}><b>{x.t}</b><span>{bn(x.v)}</span></div>
              ))}
            </div>
          </header>
        )}

        <dl className="dp-figs">
          <div><dt>Total owed abroad</dt><dd>{bn(last.total)}</dd></div>
          {last.gni != null && <div><dt>Share of national income</dt><dd>{Math.round(last.gni)}%</dd></div>}
          {last.service != null && <div><dt>Export earnings spent on repayments</dt><dd>{Math.round(last.service)}%</dd></div>}
          <div><dt>Owed to the IMF</dt><dd>{last.imf ? bn(last.imf) : "Nothing"}</dd></div>
        </dl>

        {v !== "column" && (
          <section className="dp-sec">
            <h2>The lenders, by kind</h2>
            <ul className="dp-bars">
              {mix.map((x) => <li key={x.k}><span>{x.t}</span><em>{bn(x.v)}, {Math.round(x.share * 100)}%</em><i style={{ width: `${(100 * x.v) / mix[0].v}%` }} /></li>)}
            </ul>
          </section>
        )}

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
          </section>
        )}

        <EmailBox />

        <section className="dp-sec">
          <h2>Other countries</h2>
          <p className="dp-links">{CASES.filter((x) => x.iso !== c.iso).map((x) => <Link key={x.iso} href={`/debt/${x.id === "lka" ? "sri-lanka" : x.name.toLowerCase()}`}>{x.name}</Link>)}<Link href="/debt">All countries</Link></p>
          <p className="dp-note">Figures: World Bank, International Debt Statistics, end of {last.year}, in US dollars.</p>
        </section>
      </DocShell>
    </div>
  );
}
