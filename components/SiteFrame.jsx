import Link from "next/link";
import Count from "./Count";
import { scene } from "@/lib/story-scenes.mjs";

/** The public site's header, footer and drawings (app/(site)). */
export function Top({ sky = "#ff6b4a" }) {
  return (
    <header className="top" style={{ background: sky }}>
      <Link className="logo" href="/">Ledge Desk</Link>
      <Link href="/stories">Stories</Link>
      <Link href="/countries">Who owes who</Link>
      <a href="/desk">Markets</a>
    </header>
  );
}
export const Art = ({ s }) => <div className="art" dangerouslySetInnerHTML={{ __html: scene(s) }} />;

export function Foot({ count }) {
  return (
    <footer className="foot band">
      <Count code={count} />
      <div className="in">
        <h3>How this is made</h3>
        <p style={{ marginTop: 12 }}>
          The stories are researched and written by AI from the court records, archives and news reports listed under each one. Theo, who
          tells them, is made up. The stories are not. Debt figures come from the World Bank.
        </p>
        <p className="src">For learning, not investment or legal advice.</p>
        <nav aria-label="More">
          <a href="/about">About</a><a href="/desk">The markets desk</a><a href="/learn">Lessons</a><a href="/articles">Articles</a>
          <a href="/stories/feed.xml">RSS</a><a href="/privacy">Privacy</a><a href="/accessibility">Accessibility</a>
        </nav>
      </div>
    </footer>
  );
}
