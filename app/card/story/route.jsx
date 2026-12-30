import { ImageResponse } from "next/og";
import { outStories } from "@/lib/stories.mjs";
import { scene } from "@/lib/story-scenes.mjs";

export const runtime = "nodejs";

/** /card/story?s=<slug>: a story's link preview, its cover drawing with the title over the sky. */
export async function GET(req) {
  const all = outStories();
  const s = all.find((x) => x.slug === new URL(req.url).searchParams.get("s")) || all[0];
  const svg = "data:image/svg+xml;base64," + Buffer.from(scene(s.cover, { still: true })).toString("base64");
  let fonts;
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700", { cache: "force-cache" })).text();
    const src = css.match(/src:\s*url\(([^)]+)\)/)?.[1];
    fonts = [{ name: "Barlow Condensed", data: await (await fetch(src, { cache: "force-cache" })).arrayBuffer(), weight: 700, style: "normal" }];
  } catch { fonts = undefined; }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: `linear-gradient(${s.cover.sky[0]}, ${s.cover.sky[1]} 85%)`, color: "#0b2329", fontFamily: "Barlow Condensed" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 500, padding: "52px 0 48px 56px", justifyContent: "space-between" }}>
          <div style={{ fontSize: 66, lineHeight: 1, fontWeight: 700 }}>{s.title}</div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>ledgedesk.com</div>
        </div>
        <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}><img src={svg} width={1080} height={630} style={{ position: "absolute", left: -215, top: 0 }} /></div>
      </div>
    ),
    { width: 1200, height: 630, fonts, headers: { "cache-control": "public, s-maxage=86400" } }
  );
}
