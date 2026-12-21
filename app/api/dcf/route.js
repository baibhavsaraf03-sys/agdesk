import { dcfInputs } from "@/lib/valuation.mjs";

export const runtime = "nodejs";

/** Inputs for the VAL screen's DCF, from SEC filings. Public; edge-cached a day. */
export async function GET(req) {
  const t = new URL(req.url).searchParams.get("ticker") || "";
  if (!/^[A-Za-z.\-]{1,10}$/.test(t)) return Response.json({ error: "bad_ticker" }, { status: 400 });
  try {
    const j = await dcfInputs(t);
    return Response.json(j, { status: j.error ? 404 : 200, headers: { "cache-control": j.error ? "public, s-maxage=600" : "public, s-maxage=86400, stale-while-revalidate=86400" } });
  } catch (e) {
    return Response.json({ error: "unreachable", detail: String(e.message).slice(0, 200) }, { status: 502 });
  }
}
