import Link from "next/link";
import { notFound } from "next/navigation";
import { Top, Foot } from "@/components/SiteFrame";
import { countryList, countryDetail } from "@/lib/sovdata.mjs";
import { slugOf, plainName, usd, LENDERS } from "@/lib/country-pages.mjs";
import { CASES, CHECKED } from "@/lib/sovereign";
import { outStories } from "@/lib/stories.mjs";

// Annual figures: each page is made on its first visit and kept for a day.
export const revalidate = 86400;
export const dynamicParams = true;
export const generateStaticParams = () => [];

async function load(slug) {
  const list = await countryList();
  // Never store "not found" because the World Bank was down: an error keeps the last good page.
  if (!list.length) throw new Error("World Bank country list unavailable");
  return list.find((c) => slugOf(c.name) === slug || slugOf(plainName(c)) === slug) || null;
}

export async function generateMetadata({ params }) {
  const c = await load((await params).slug);
  if (!c) return {};
  const n = plainName(c);
  return { title: `What ${n} owes, and who it owes | Ledge Desk`, description: `${n}'s foreign debt: the total, the lenders, and how much of its export earnings go on repayments.`, alternates: { canonical: `/countries/${slugOf(c.name)}` } };
}

export default async function Country({ params }) {
  const c = await load((await params).slug);
  if (!c) notFound();
  const name = plainName(c), d = await countryDetail(c.iso), r = d.rows.at(-1);
  if (!r) throw new Error("World Bank figures unavailable for " + c.iso);
  const parts = LENDERS.map(([k, t]) => [t, r[k] || 0]).filter((x) => x[1] >= 5e5).sort((a, b) => b[1] - a[1]);
  const max = parts[0]?.[1] || 1;
  const svc = [...d.rows].reverse().find((x) => x.service != null);
  const old = d.rows[0], cs = CASES.find((x) => x.iso === c.iso), tale = outStories().find((s) => s.iso === c.iso);
  return (
    <>
      <main>
        <section style={{ background: "#ffe05c" }}><Top sky="#ffe05c" /><div className="band"><div className="in"><p><Link href="/countries">All countries</Link></p><h1 style={{ marginTop: 8 }}>What {name} owes</h1></div></div></section>
        <section className="band"><div className="in">
          <div className="tot">
            <div><div className="big">{usd(r.total).replace(" billion", "bn").replace(" million", "m").replace(" trillion", "tn")}</div><p>owed to lenders abroad in {r.year}{r.gni != null ? `, equal to ${Math.round(r.gni)}% of the country's yearly income` : ""}.</p></div>
            {svc && <div><div className="big">{svc.service.toFixed(svc.service < 10 ? 1 : 0)}%</div><p>of what it earned from exports in {svc.year} went on repayments.</p></div>}
          </div>
          <h2 style={{ marginBottom: 14 }}>Who it owes</h2>
          {parts.map(([t, v], i) => <div className={`row${i ? "" : " m"}`} key={t}><span>{t}</span><svg aria-hidden="true"><rect width={`${Math.max(0.6, (v / max) * 100)}%`} height="26" /></svg><b>{usd(v)}</b></div>)}
          {old && old.year < r.year && <p style={{ marginTop: 26, fontSize: 19 }}>In {old.year} it owed {usd(old.total)}.</p>}
        </div></section>
        {(d.lenders.length > 0 || cs || tale) && (
          <section className="band" style={{ background: "#ffe05c" }}><div className="in cols">
            {d.lenders.length > 0 && <div><h2 style={{ marginBottom: 14 }}>Its biggest lenders</h2><ul>{d.lenders.map((l) => <li key={l.id}><span>{l.name}</span><b>{usd(l.value)}</b></li>)}</ul></div>}
            {(cs || tale) && <div>
              {cs && <><h2 style={{ marginBottom: 14 }}>Where things stand</h2><p>{cs.now}</p><p className="src" style={{ marginTop: 10 }}>Checked {CHECKED}. Defaulted: {cs.default}.</p></>}
              {tale && <p style={{ marginTop: cs ? 24 : 0 }}><Link className="btn" href={`/stories/${tale.slug}`}>Read: {tale.title}</Link></p>}
            </div>}
          </div></section>
        )}
        <section className="band"><div className="in"><p className="src">World Bank, International Debt Statistics, {r.year}, in US dollars at that year&apos;s rates. The total covers governments, banks and companies.</p></div></section>
      </main>
      <Foot count="CTRY" />
    </>
  );
}
