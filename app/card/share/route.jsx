import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { fetchPulse, fmtMove, fmtPrice, fmtStress, fmtDay, moveDir } from "@/lib/pulse.mjs";
import { COUNTRIES, TYPES } from "@/lib/sources.mjs";

export const runtime = "nodejs";

/**
 * A card for one item, for sharing to Instagram (29 Dec, owner: "share a specific news story,
 * headline, statistic, etc. on the instagram"). The Share buttons fetch it and hand it to the phone's
 * share sheet.
 *   /card/share?story=KEY        a world-news story: title, outlets, the AI summary (labelled)
 *   /card/share?h=URL            one headline, by its article address
 *   /card/share?stat=us10y       one official figure from /api/pulse (its codes, or mood)
 *   &fmt=post                    1080×1350 for a feed post; default 1080×1920 for a Story
 *   &fmt=og                      1200×630, the link preview on X, LinkedIn, Facebook, WhatsApp… (app/s/page.jsx)
 * The card only ever draws items the site itself has (looked up by key, address or code), never text
 * from the query string, so nobody can make a Ledge Desk card that says something the desk did not.
 * No publisher photographs: those belong to the publishers.
 */

const C = { bg: "#12100e", panel: "#191613", fg: "#efe6d2", dim: "#b3a690", line: "#38302a", gilt: "#f2df9f", up: "#b8bd86" };

async function font(family, weight) {
  const url = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`;
  const css = await (await fetch(url, { cache: "force-cache" })).text();
  const src = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/)?.[1];
  if (!src) throw new Error(`no TTF for ${family}`);
  return { name: family, data: await (await fetch(src, { cache: "force-cache" })).arrayBuffer(), weight, style: "normal" };
}

async function wire() {
  // Local testing only: SHARE_MOCK_WIRE=/path/to/payload.json (never set on Vercel).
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

const cname = (c) => COUNTRIES[c]?.[0] || "";
const clip = (s, n) => (s && s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s || "");
const london = (w) => new Date(w).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
/** Title size by length, so a long headline still fits. */
const titleSize = (t, post) => {
  const n = (t || "").length, base = post === "og" ? 0.66 : post ? 0.86 : 1;
  return Math.round(base * (n < 50 ? 92 : n < 80 ? 80 : n < 110 ? 68 : n < 150 ? 58 : 50));
};

function Frame({ post, kicker, children, foot }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.bg, color: C.fg, padding: post === "og" ? "44px 60px 38px" : post ? "80px 84px 72px" : "190px 90px 200px", fontFamily: "Source Serif 4" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: post === "og" ? 12 : 22 }}>
        <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: post === "og" ? 38 : 50 }}>Ledge Desk</div>
        <div style={{ fontFamily: "Libre Caslon Text", fontSize: 28, color: C.gilt }}>{kicker}</div>
      </div>
      <div style={{ display: "flex", height: 5, borderTop: `1px solid ${C.gilt}`, borderBottom: `1px solid ${C.gilt}` }} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginTop: post === "og" ? 26 : post ? 48 : 70 }}>{children}</div>
      <div style={{ display: "flex", flexDirection: "column", paddingTop: post === "og" ? 12 : 22, borderTop: `1px solid ${C.line}`, fontSize: post === "og" ? 20 : 24, color: C.dim }}>
        {post !== "og" && <span>{foot}</span>}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: post === "og" ? 0 : 8 }}>
          <span style={{ color: C.fg, fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: post === "og" ? 30 : 36 }}>ledgedesk.com</span>
          <span>For learning, not investment advice</span>
        </div>
      </div>
    </div>
  );
}

function storyCard(st, src, post) {
  const outlets = st.items.map((x) => src[x.s]).filter(Boolean);
  const nC = new Set(outlets.map((s) => s.c)).size;
  const names = [...new Map(outlets.map((s) => [s.id, s])).values()].slice(0, post === "og" ? 0 : post ? 4 : 6);
  return (
    <Frame post={post} kicker="world news" foot={`${st.n} outlets in ${nC} countr${nC > 1 ? "ies" : "y"} · updated ${london(st.last)} London`}>
      <div style={{ fontFamily: "Libre Caslon Text", fontSize: post === "og" ? 26 : 30, color: C.gilt }}>{`reported by ${st.n} outlets in ${nC} countr${nC > 1 ? "ies" : "y"}`.toLowerCase()}</div>
      <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: titleSize(st.title, post), lineHeight: 1.08, marginTop: post === "og" ? 12 : 24 }}>{clip(st.title, 170)}</div>
      {st.sum?.s && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: post === "og" ? 22 : post ? 34 : 54, paddingLeft: 28, borderLeft: `2px solid ${C.gilt}` }}>
          <div style={{ fontSize: post === "og" ? 26 : post ? 32 : 36, lineHeight: 1.4 }}>{clip(st.sum.s, post === "og" ? 150 : post ? 200 : 260)}</div>
          {st.sum.a && !post && <div style={{ fontSize: 32, lineHeight: 1.4, color: C.dim, marginTop: 22 }}>{clip(st.sum.a, 230)}</div>}
          <div style={{ fontSize: 22, color: C.dim, marginTop: 16 }}>Summary written by AI from the outlets' headlines.</div>
        </div>
      )}
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", flexDirection: "column", marginBottom: names.length ? 34 : 0 }}>
        {names.map((s) => (
          <div key={s.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 28, padding: "12px 0", borderBottom: `1px solid ${C.line}` }}>
            <span>{s.name}</span><span style={{ color: C.dim }}>{cname(s.c)}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function headlineCard(x, s, post) {
  return (
    <Frame post={post} kicker="headline" foot={`${london(x.w)} London`}>
      <div style={{ fontFamily: "Libre Caslon Text", fontSize: post === "og" ? 28 : 32, color: C.gilt }}>{(s?.name || "").toLowerCase()}</div>
      <div style={{ fontSize: 26, color: C.dim, marginTop: 8 }}>{[TYPES[s?.type], cname(s?.c)].filter(Boolean).join(", ")}</div>
      <div style={{ flex: 1 }} />
      <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: Math.round(titleSize(x.t, post) * 1.12), lineHeight: 1.06 }}>{`“${clip(x.t, 200)}”`}</div>
      <div style={{ flex: 1.4 }} />
    </Frame>
  );
}

function Spark({ pts, prev, w, h }) {
  const ys = pts.map((p) => p[1]).concat(prev ? [prev] : []);
  const lo = Math.min(...ys), hi = Math.max(...ys), t0 = pts[0][0], t1 = pts[pts.length - 1][0];
  const X = (t) => ((t - t0) / (t1 - t0 || 1)) * w, Y = (v) => h - ((v - lo) / (hi - lo || 1)) * h;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {prev ? <line x1="0" x2={w} y1={Y(prev)} y2={Y(prev)} stroke={C.dim} strokeWidth="2" strokeDasharray="8 10" /> : null}
      <path d={d} fill="none" stroke={C.gilt} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}

function statCard(i, pulse, post) {
  const up = moveDir(i) > 0;
  const mood = pulse.mood;
  const pts = i.points?.length > 4 ? i.points : null;
  return (
    <Frame post={post} kicker="markets" foot={`${i.src}, daily figure for ${fmtDay(i.at)}`}>
      <div style={{ fontFamily: "Libre Caslon Text", fontSize: 36, color: C.gilt }}>{i.name.toLowerCase()}</div>
      <div style={{ flex: 1 }} />
      <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: post === "og" ? 120 : post ? 170 : 200, lineHeight: 1 }}>{i.k === "mood" ? i.word : fmtPrice(i.price, i.unit)}</div>
      <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: i.k === "mood" ? (post === "og" ? 40 : 54) : post === "og" ? 54 : post ? 80 : 96, color: up ? C.up : C.dim, marginTop: 10 }}>{i.k === "mood" ? `Stress index ${fmtStress(i.price)}, where 0 is average` : fmtMove(i) ? `${fmtMove(i)} on the day` : ""}</div>
      {pts && post !== "og" && <div style={{ display: "flex", marginTop: 50 }}><Spark pts={pts} prev={i.k === "mood" && Math.max(...pts.map((p) => p[1])) > -0.5 ? 0 : null} w={900} h={post ? 200 : 300} /></div>}
      {pts && post !== "og" && <div style={{ fontSize: 24, color: C.dim, marginTop: 14 }}>{`Since ${fmtDay(new Date(pts[0][0]).toISOString())}`}</div>}
      <div style={{ flex: 1 }} />
      {mood && i.k !== "mood" && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, padding: post === "og" ? "12px 0" : "20px 0", borderTop: `1px solid ${C.line}`, marginBottom: post === "og" ? 16 : 30 }}>
          <span>Market mood</span><span style={{ color: C.gilt }}>{`${mood.word}, stress index ${fmtStress(mood.level)}`}</span>
        </div>
      )}
    </Frame>
  );
}

function notFound(post) {
  return (
    <Frame post={post} kicker="ledge desk" foot="Markets, world news and the law of sovereign debt">
      <div style={{ flex: 1 }} />
      <div style={{ fontFamily: "Libre Caslon Display", fontWeight: 400, fontSize: post === "og" ? 60 : 84, lineHeight: 1.1 }}>That item has moved on. Today's news is on the desk.</div>
      <div style={{ flex: 1 }} />
    </Frame>
  );
}

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const fmt = q.get("fmt");
  const post = fmt === "og" ? "og" : fmt === "post";
  const size = post === "og" ? { width: 1200, height: 630 } : post ? { width: 1080, height: 1350 } : { width: 1080, height: 1920 };

  let body = null;
  if (q.get("story") || q.get("h")) {
    const w = await wire();
    const src = Object.fromEntries((w?.sources || []).map((s) => [s.id, s]));
    if (q.get("story")) {
      const st = (w?.stories || []).find((s) => s.key === q.get("story"));
      if (st) body = storyCard(st, src, post);
    } else {
      const u = q.get("h");
      const x = (w?.latest || []).find((y) => y.u === u) || (w?.stories || []).flatMap((s) => s.items).find((y) => y.u === u);
      if (x) body = headlineCard(x, src[x.s], post);
    }
  } else if (q.get("stat")) {
    const pulse = process.env.SHARE_MOCK_PULSE
      ? JSON.parse(await (await import("node:fs/promises")).readFile(process.env.SHARE_MOCK_PULSE, "utf8"))
      : await fetchPulse().catch(() => null);
    const k = q.get("stat");
    let i = (pulse?.instruments || []).find((x) => x.k === k);
    if (k === "mood" && pulse?.mood) i = { k: "mood", name: "The mood of the markets", price: pulse.mood.level, word: pulse.mood.word, at: pulse.mood.at, points: pulse.mood.points, src: "US Treasury, Office of Financial Research" };
    if (i && i.price != null) body = statCard(i, pulse, post);
  }

  let fonts;
  try {
    fonts = await Promise.all([font("Libre Caslon Display", 400), font("Libre Caslon Text", 400), font("Source Serif 4", 400)]);
  } catch {
    fonts = undefined;
  }
  return new ImageResponse(body || notFound(post), {
    ...size,
    fonts,
    headers: { "cache-control": body ? "public, s-maxage=300, stale-while-revalidate=1800" : "public, s-maxage=60" }
  });
}
