import Link from "next/link";
import { notFound } from "next/navigation";
import { Top, Foot, Art } from "@/components/SiteFrame";
import StoryShare from "@/components/StoryShare";
import { outStories, comingStories, longDate } from "@/lib/stories.mjs";
import { slugOf } from "@/lib/country-pages.mjs";

// A story that isn't out yet is "not found"; checked again every ten minutes, so it opens on its day.
export const revalidate = 600;
export const dynamicParams = true;
export const generateStaticParams = () => outStories().map((s) => ({ slug: s.slug }));
const find = (slug) => outStories().find((s) => s.slug === slug);

export async function generateMetadata({ params }) {
  const s = find((await params).slug);
  if (!s) return {};
  const images = [{ url: `/card/story?s=${s.slug}`, width: 1200, height: 630, alt: s.title }];
  return { title: `${s.title} | Ledge Desk`, description: s.tease, alternates: { canonical: `/stories/${s.slug}` }, openGraph: { title: s.title, description: s.tease, siteName: "Ledge Desk", type: "article", publishedTime: s.out, images }, twitter: { card: "summary_large_image", title: s.title, description: s.tease, images: [images[0].url] } };
}

export default async function Story({ params }) {
  const s = find((await params).slug);
  if (!s) notFound();
  const others = outStories().filter((x) => x.n !== s.n), next = comingStories()[0];
  const more = others.find((x) => x.n === s.n - 1) || others[0];
  return (
    <>
      <main className="story">
        <Top sky={s.beats[0].s.sky[0]} />
        <article>
          {s.beats.map((b, i) => (
            <section className="part" key={i}>
              <Art s={b.s} />
              <div className="tell">
                {i === 0 && <h1 style={{ marginBottom: 30 }}>{s.title}</h1>}
                <p className="src">{b.w}</p>
                <h2>{b.h}</h2>
                <p>{b.p}</p>
              </div>
            </section>
          ))}
        </article>
        <section className="band ask"><div className="in">
          <h2>{s.ask}</h2>
          <div className="go">
            <StoryShare url={`https://ledgedesk.com/stories/${s.slug}`} title={s.title} />
            {s.iso ? <Link className="btn" href={`/countries/${slugOf(s.country)}`}>What {s.country} owes today</Link> : null}
            {more && <Link className="btn" href={`/stories/${more.slug}`}>Next: {more.short}</Link>}
          </div>
          {!more && next && <p style={{ marginTop: 18 }}>The next story, {next.short}, comes out on {longDate(next.out)}.</p>}
        </div></section>
        <section className="band"><div className="in">
          <h3 style={{ marginBottom: 14 }}>Where this comes from</h3>
          <ul className="srcs">{s.src.map(([t, u]) => <li key={u}><a href={u} rel="noopener">{t}</a></li>)}</ul>
          <p className="src" style={{ marginTop: 16 }}>Researched and written by AI from these sources, 30 December 2026.</p>
        </div></section>
      </main>
      <Foot count="STORY" />
    </>
  );
}
