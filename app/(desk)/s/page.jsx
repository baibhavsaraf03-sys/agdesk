import { createClient } from "@supabase/supabase-js";
import { COUNTRIES } from "@/lib/sources.mjs";
import Go from "./Go";

/**
 * The address a shared item travels under (29 Dec, owner: share to "all platforms like twitter,
 * linkedin, etc"): ledgedesk.com/s?story=KEY, /s?h=<article URL>, /s?stat=spx. X, LinkedIn,
 * Facebook, WhatsApp, Bluesky and the rest read this page's tags and show that item's own card
 * (/card/share?…&fmt=og) as the link preview; a person who opens it is sent on to the desk.
 */

export const dynamic = "force-dynamic";

const NAMES = { spx: "S&P 500", ndx: "Nasdaq 100", ftse: "FTSE 100", dax: "DAX", nky: "Nikkei 225", gold: "Gold", brent: "Brent crude", eurusd: "Euro / dollar", vix: "VIX, the fear gauge" };

async function wire() {
  // Local testing only (never set on Vercel).
  if (process.env.SHARE_MOCK_WIRE) return JSON.parse(await (await import("node:fs/promises")).readFile(process.env.SHARE_MOCK_WIRE, "utf8"));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await sb.from("market_reads").select("payload").eq("zone", "raw_wire").maybeSingle();
    return data?.payload || null;
  } catch {
    return null;
  }
}

async function item(sp) {
  const story = sp.story, h = sp.h, stat = sp.stat;
  if (story || h) {
    const w = await wire();
    const src = Object.fromEntries((w?.sources || []).map((s) => [s.id, s]));
    if (story) {
      const st = (w?.stories || []).find((s) => s.key === story);
      const nC = st ? new Set(st.items.map((x) => src[x.s]?.c)).size : 0;
      return {
        q: `story=${encodeURIComponent(story)}`, to: `/desk?story=${encodeURIComponent(story)}&shared=1#WIRE`,
        title: st?.title || "World news on Ledge Desk",
        desc: st ? `Reported by ${st.n} outlets in ${nC} countr${nC > 1 ? "ies" : "y"}. Compare how each one covers it.` : "Today's world news, compared across hundreds of outlets."
      };
    }
    const x = (w?.latest || []).find((y) => y.u === h) || (w?.stories || []).flatMap((s) => s.items).find((y) => y.u === h);
    const s = x && src[x.s];
    return {
      q: `h=${encodeURIComponent(h)}`, to: "/desk?shared=1#WIRE",
      title: x?.t || "A headline on Ledge Desk",
      desc: s ? `${s.name}, ${COUNTRIES[s.c]?.[0] || ""}. Live headlines from hundreds of outlets on Ledge Desk.` : "Live headlines from hundreds of outlets."
    };
  }
  if (stat && NAMES[stat]) {
    return { q: `stat=${stat}`, to: "/desk?shared=1#DIAL", title: `${NAMES[stat]} today`, desc: "Delayed price and the day's move, with the market mood, on Ledge Desk." };
  }
  return { q: "", to: "/desk", title: "Ledge Desk", desc: "Markets, world news and the law of sovereign debt." };
}

export async function generateMetadata({ searchParams }) {
  const it = await item(await searchParams);
  const img = it.q ? `/card/share?${it.q}&fmt=og` : "/card?format=og";
  return {
    title: `${it.title} | Ledge Desk`,
    description: it.desc,
    robots: { index: false },
    openGraph: { title: it.title, description: it.desc, siteName: "Ledge Desk", type: "article", images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: it.title, description: it.desc, images: [img] }
  };
}

export default async function SharedItem({ searchParams }) {
  const it = await item(await searchParams);
  return (
    <main className="doc-body shr-land">
      <p>Opening <a href={it.to}>{it.title}</a> on Ledge Desk…</p>
      <Go to={it.to} />
    </main>
  );
}
