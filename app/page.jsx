import Tracker from "@/components/Tracker";
import { JsonLd } from "@/components/Doc";
import { SITE_URL } from "@/lib/pages";

// Rebuilt daily so the featured country changes on Mondays.
export const revalidate = 86400;

export const metadata = { alternates: { canonical: "/" } };

// Old addresses such as /#CAL or /?story=...#WIRE were the desk, which moved to /desk on 2 Jan 2027.
const MOVED = `if(/^#[A-Za-z]{2,6}$/.test(location.hash)||/[?&](story|shared|broker|notme|countme)\\b/.test(location.search))location.replace("/desk"+location.search+location.hash)`;

/** The front page. `v` is the opening: a (Rembrandt), b (framed painting) or c (chart). */
export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: MOVED }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "Ledge Desk", url: SITE_URL, description: "A tracker of sovereign debt restructurings." }} />
      <Tracker v="a" />
    </>
  );
}
