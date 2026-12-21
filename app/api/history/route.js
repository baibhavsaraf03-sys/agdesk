import { yahooDaily } from "@/lib/sec.mjs";
import { yahooTicker } from "@/lib/valuation.mjs";

export const runtime = "nodejs";

/**
 * One year of daily closes for up to 20 tickers plus SPY, for the portfolio
 * figures on POS. Only tickers are sent here, never quantities. Edge-cached an hour.
 */
export async function GET(req) {
  const list = String(new URL(req.url).searchParams.get("symbols") || "")
    .split(",").map((s) => s.trim().toUpperCase().replace(/^[A-Z]+:/, "")).filter((s) => /^[A-Z.\-]{1,10}$/.test(s));
  const syms = [...new Set([...list.slice(0, 20), "SPY"])];
  const out = {};
  await Promise.all(syms.map(async (s) => {
    try { out[s] = await yahooDaily(yahooTicker(s), "1y"); } catch { out[s] = null; }
  }));
  return Response.json({ series: out }, { headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=7200" } });
}
