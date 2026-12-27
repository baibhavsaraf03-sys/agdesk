import { serverClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

/**
 * The world wire for the WIRE screen: stories, the latest headlines, source health and the country
 * counts, as published hourly by scripts/wire-read.mjs (zone raw_wire, which /api/feed leaves out).
 * Same for every visitor, so cached at the edge for five minutes.
 */
export async function GET() {
  try {
    const supabase = await serverClient();
    const { data, error } = await supabase.from("market_reads").select("payload, updated_at").eq("zone", "raw_wire").maybeSingle();
    if (error) throw error;
    if (!data?.payload) return Response.json({ empty: true }, { headers: { "cache-control": "public, s-maxage=120" } });
    return Response.json({ ...data.payload, _updatedAt: data.updated_at }, { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=1800" } });
  } catch {
    return Response.json({ empty: true, error: "unavailable" }, { status: 200, headers: { "cache-control": "public, s-maxage=60" } });
  }
}
