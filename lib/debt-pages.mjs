/**
 * Public pages at /debt and /debt/<country>: "Who does Zambia owe?". The figures are the World Bank's
 * (lib/sovdata.mjs), written into plain sentences by rule, never by AI.
 */
import { countryList } from "./sovdata.mjs";
import { slugify } from "./pages.js";

/** The World Bank's formal names, as people write them. */
const PLAIN = {
  "Egypt, Arab Rep.": "Egypt", "Congo, Dem. Rep.": "DR Congo", "Congo, Rep.": "Congo Republic", "Gambia, The": "The Gambia",
  "Iran, Islamic Rep.": "Iran", "Kyrgyz Republic": "Kyrgyzstan", "Lao PDR": "Laos", "Russian Federation": "Russia", "Syrian Arab Republic": "Syria",
  "Turkiye": "Turkey", "Türkiye": "Turkey", "Venezuela, RB": "Venezuela", "Yemen, Rep.": "Yemen", "Viet Nam": "Vietnam", "Cote d'Ivoire": "Côte d'Ivoire",
  "St. Lucia": "St Lucia", "St. Vincent and the Grenadines": "St Vincent and the Grenadines", "Micronesia, Fed. Sts.": "Micronesia", "Somalia, Fed. Rep.": "Somalia"
};
export const plainName = (n) => PLAIN[n] || n;
/** Names that take "the" in a sentence. */
const THE = /^(Philippines|Maldives|Solomon Islands|Comoros|Central African Republic|Dominican Republic|Congo Republic)$/;
export const inText = (n) => (THE.test(n) ? `the ${n}` : n);

/** Regions and income groups the World Bank lists beside the countries. */
const GROUPS = new Set(["EAP", "ECA", "IDX", "IDA", "LAC", "LDC", "LMY", "LIC", "LMC", "MNA", "MIC", "SAS", "SSA", "UMC"]);

export async function debtCountries() {
  return (await countryList()).filter((c) => !GROUPS.has(c.iso)).map((c) => { const name = plainName(c.name); return { iso: c.iso, name, slug: slugify(name) }; })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const LENDER = { "World Bank-IDA": "World Bank, low-interest arm (IDA)", "World Bank-IBRD": "World Bank, main lending arm (IBRD)", "African Dev. Bank": "African Development Bank", "Asian Dev. Bank": "Asian Development Bank", "Inter-American Dev. Bank": "Inter-American Development Bank", "International Fund for Agricultural Dev.": "International Fund for Agricultural Development", "OPEC Fund for International Dev.": "OPEC Fund for International Development" };
export const lenderName = (n) => LENDER[n] || plainName(n);

export const money = (v) => (v == null ? "" : v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${Math.round(v / 1e6)} million`);
export const bn = (v) => (v == null ? "" : v >= 1e9 ? `$${(v / 1e9).toFixed(1)}bn` : `$${Math.round(v / 1e6)}m`);

export const KINDS = [["bonds", "Bondholders"], ["multilateral", "Development banks"], ["bilateral", "Other governments"], ["imf", "The IMF"], ["banks", "Banks and other lenders"], ["other", "Company and short-term debt"]];

/** The page's figures and sentences. */
export function describe(d, name) {
  const last = d.rows.at(-1), first = d.rows[0], top = d.lenders[0], n = inText(name);
  const N = n[0].toUpperCase() + n.slice(1);
  const mix = KINDS.map(([k, t]) => ({ k, t, v: last[k] || 0, share: (last[k] || 0) / last.total })).filter((x) => x.share >= 0.005).sort((a, b) => b.v - a.v);
  const ratio = last.total / first.total;
  return {
    last, first, mix, top,
    lede: `${N} owed ${money(last.total)} to lenders abroad at the end of ${last.year}${last.gni ? `, equal to ${Math.round(last.gni)}% of its national income` : ""}.` +
      (top ? (/bondholders/i.test(top.name) ? ` The largest group its government owes is bondholders, at ${money(top.value)}.` : ` The largest single lender to its government is ${/^World|Bank|Fund/.test(top.name) ? "the " : ""}${lenderName(top.name)}, at ${money(top.value)}.`) : ""),
    trend: ratio > 1.1 ? `The total has grown by ${Math.round((ratio - 1) * 100)}% since ${first.year}.` : ratio < 0.9 ? `The total has fallen by ${Math.round((1 - ratio) * 100)}% since ${first.year}.` : `The total is close to where it was in ${first.year}.`
  };
}
