import Link from "next/link";
import { Top, Foot, Art } from "@/components/SiteFrame";
import { outStories, comingStories, longDate } from "@/lib/stories.mjs";
import { countryDetail } from "@/lib/sovdata.mjs";
import { usd } from "@/lib/country-pages.mjs";

// Rebuilt every ten minutes, so a new story takes the front page on its morning without a deploy.
export const revalidate = 600;

export function generateMetadata() {
  const s = outStories()[0];
  const images = [{ url: `/card/story?s=${s.slug}`, width: 1200, height: 630, alt: s.title }];
  return { alternates: { canonical: "/", types: { "application/rss+xml": "/stories/feed.xml" } }, openGraph: { title: "Ledge Desk: who owes who", description: s.title, siteName: "Ledge Desk", type: "website", images }, twitter: { card: "summary_large_image", images: [images[0].url] } };
}

export default async function Home() {
  const [top, ...older] = outStories();
  const next = comingStories();
  const np = await countryDetail("NPL").catch(() => null);
  const last = np?.rows?.at(-1);
  return (
    <>
      <main>
        <section className="hero" style={{ background: top.cover.sky[0] }}>
          <Top sky={top.cover.sky[0]} />
          <div className="t"><div className="in">
            <h1>{top.title}</h1>
            <p>True stories about countries that owe money, and the people who come to collect.</p>
            <Link className="btn" href={`/stories/${top.slug}`}>Read the story, 2 minutes</Link>
          </div></div>
          <Art s={top.cover} />
        </section>
        {older.length > 0 && (
          <section className="band rows"><div className="in">
            <h2 style={{ marginBottom: 26 }}>More true stories</h2>
            {older.map((s) => <Link key={s.slug} href={`/stories/${s.slug}`}><h3>{s.title}</h3><p>{s.tease}</p></Link>)}
          </div></section>
        )}
        <section className="band look"><div className="in">
          <div>
            <h2>Look up what any country owes</h2>
            <p style={{ margin: "16px 0 22px" }}>Who lent the money, how much is left, and how much of what the country earns abroad goes on repayments.</p>
            <Link className="btn y" href="/countries">Find a country</Link>
          </div>
          {last && <div><div className="big">{usd(last.total).replace(" billion", "bn")}</div><p>is what Nepal owed the rest of the world in {last.year}.</p><p className="src" style={{ marginTop: 8 }}>World Bank, International Debt Statistics</p></div>}
        </div></section>
        {next.length > 0 && (
          <section className="band rows"><div className="in">
            <h2 style={{ marginBottom: 26 }}>Coming next</h2>
            {next.slice(0, 3).map((s) => <article key={s.slug}><h3>{s.short}</h3><p>{s.tease} <span className="src">{longDate(s.out)}</span></p></article>)}
          </div></section>
        )}
      </main>
      <Foot count="FRONT" />
    </>
  );
}
