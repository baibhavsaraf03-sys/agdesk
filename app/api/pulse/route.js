import { fetchPulse } from "@/lib/pulse.mjs";

export const runtime = "nodejs";

/**
 * The front-page figures and the mood: official daily numbers only (US
 * Treasury, ECB, the Treasury's stress index; see lib/pulse.mjs). Public, no
 * database. Each source is kept half an hour per server instance and the
 * answer is edge-cached ten minutes.
 */
export async function GET() {
  return Response.json(await fetchPulse(), { headers: { "cache-control": "public, s-maxage=600, stale-while-revalidate=3600" } });
}
