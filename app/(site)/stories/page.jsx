import Link from "next/link";
import { Top, Foot } from "@/components/SiteFrame";
import { outStories, comingStories, longDate } from "@/lib/stories.mjs";

export const revalidate = 600;
export const metadata = { title: "True stories | Ledge Desk", description: "Ships, princes, tractors and warships: true stories about countries that owe money.", alternates: { canonical: "/stories" } };

export default function Stories() {
  const next = comingStories()[0];
  return (
    <>
      <main>
        <section style={{ background: "#ff6b4a" }}><Top /><div className="band"><div className="in"><h1>True stories</h1><p style={{ marginTop: 14, fontSize: 19 }}>About countries that owe money, and the people who come to collect.</p></div></div></section>
        <section className="band rows"><div className="in">
          {outStories().map((s) => <Link key={s.slug} href={`/stories/${s.slug}`}><h3>{s.title}</h3><p>{s.tease}</p></Link>)}
          {next && <article><h3>Next: {next.short}</h3><p>{longDate(next.out)}</p></article>}
        </div></section>
      </main>
      <Foot count="STORY" />
    </>
  );
}
