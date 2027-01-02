import { MONTHS, LENDERS } from "@/lib/nepal.mjs";
export const dynamic = "force-static";
/** The explorer's figures as a spreadsheet: one line per month and lender, plus domestic debt. Rupees in crore (10 million). */
export function GET() {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = ["month,lender,code,npr_crore,source"];
  for (const m of MONTHS) {
    for (const [k, v] of Object.entries(m.lenders)) lines.push([m.k, q(LENDERS[k]?.[0] || k), k, v, q(m.src)].join(","));
    lines.push([m.k, q("Domestic debt"), "DOMESTIC", m.dom, q(m.src)].join(","));
  }
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="nepal-debt-by-lender.csv"' } });
}
