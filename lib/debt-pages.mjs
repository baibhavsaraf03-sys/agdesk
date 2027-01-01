/**
 * Public pages at /debt and /debt/<country>: "Who does Zambia owe?". The figures are the World Bank's
 * (lib/sovdata.mjs), written into plain sentences by rule, never by AI.
 */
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

/** The 120 countries in the World Bank's debt statistics (31 Dec 2026; its own list also holds 14 regions and income groups). Kept here so no page depends on fetching it. */
const LIST = `AFG Afghanistan|ALB Albania|DZA Algeria|AGO Angola|ARG Argentina|ARM Armenia|AZE Azerbaijan|BGD Bangladesh|BLR Belarus|BLZ Belize|BEN Benin|BTN Bhutan|BOL Bolivia|BIH Bosnia and Herzegovina|BWA Botswana|BRA Brazil|BFA Burkina Faso|BDI Burundi|CPV Cabo Verde|KHM Cambodia|CMR Cameroon|CAF Central African Republic|TCD Chad|CHN China|COL Colombia|COM Comoros|COD Congo, Dem. Rep.|COG Congo, Rep.|CIV Cote d'Ivoire|DJI Djibouti|DMA Dominica|DOM Dominican Republic|ECU Ecuador|EGY Egypt, Arab Rep.|SLV El Salvador|GNQ Equatorial Guinea|ERI Eritrea|SWZ Eswatini|ETH Ethiopia|FJI Fiji|GAB Gabon|GMB Gambia, The|GEO Georgia|GHA Ghana|GRD Grenada|GTM Guatemala|GIN Guinea|GNB Guinea-Bissau|GUY Guyana|HTI Haiti|HND Honduras|IND India|IDN Indonesia|IRN Iran, Islamic Rep.|IRQ Iraq|JAM Jamaica|JOR Jordan|KAZ Kazakhstan|KEN Kenya|XKX Kosovo|KGZ Kyrgyz Republic|LAO Lao PDR|LBN Lebanon|LSO Lesotho|LBR Liberia|MDG Madagascar|MWI Malawi|MDV Maldives|MLI Mali|MRT Mauritania|MUS Mauritius|MEX Mexico|MDA Moldova|MNG Mongolia|MNE Montenegro|MAR Morocco|MOZ Mozambique|MMR Myanmar|NPL Nepal|NIC Nicaragua|NER Niger|NGA Nigeria|MKD North Macedonia|PAK Pakistan|PNG Papua New Guinea|PRY Paraguay|PER Peru|PHL Philippines|RWA Rwanda|WSM Samoa|STP Sao Tome and Principe|SEN Senegal|SRB Serbia|SLE Sierra Leone|SLB Solomon Islands|SOM Somalia, Fed. Rep.|ZAF South Africa|LKA Sri Lanka|LCA St. Lucia|VCT St. Vincent and the Grenadines|SDN Sudan|SUR Suriname|SYR Syrian Arab Republic|TJK Tajikistan|TZA Tanzania|THA Thailand|TLS Timor-Leste|TGO Togo|TON Tonga|TUN Tunisia|TUR Turkiye|TKM Turkmenistan|UGA Uganda|UKR Ukraine|UZB Uzbekistan|VUT Vanuatu|VNM Viet Nam|YEM Yemen, Rep.|ZMB Zambia|ZWE Zimbabwe`.split("|").map((x) => ({ iso: x.slice(0, 3), name: x.slice(4) }));

const PLURAL = /^(Philippines|Maldives|Solomon Islands|Comoros)$/;
/** "Who does Zambia owe?" */
export const question = (n) => `Who ${PLURAL.test(n) ? "do" : "does"} ${inText(n)} owe?`;

export function debtCountries() {
  return LIST.map((c) => { const name = plainName(c.name); return { iso: c.iso, name, slug: slugify(name) }; })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const LENDER = { "Multiple Lenders": "Several lenders together", "Cote D`Ivoire, Republic Of": "Côte d'Ivoire", "Germany, Fed. Rep. of": "Germany", "Iran, Islamic Republic Of": "Iran", "Venezuela, Republic Bolivarian": "Venezuela", "Islamic Dev. Bank": "Islamic Development Bank", "Caribbean Dev. Bank": "Caribbean Development Bank", "Korea, Republic of": "South Korea", "Korea, Rep.": "South Korea", "World Bank-IDA": "World Bank, low-interest arm (IDA)", "World Bank-IBRD": "World Bank, main lending arm (IBRD)", "African Dev. Bank": "African Development Bank", "Asian Dev. Bank": "Asian Development Bank", "Inter-American Dev. Bank": "Inter-American Development Bank", "International Fund for Agricultural Dev.": "International Fund for Agricultural Development", "OPEC Fund for International Dev.": "OPEC Fund for International Development" };
export const lenderName = (n) => LENDER[n] || plainName(n);

export const money = (v) => (v == null ? "" : v >= 1e12 ? `$${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `$${(v / 1e9).toFixed(1)} billion` : `$${Math.round(v / 1e6)} million`);
export const bn = (v) => (v == null ? "" : v >= 1e9 ? `$${(v / 1e9).toFixed(1)}bn` : `$${Math.round(v / 1e6)}m`);

export const KINDS = [["bonds", "Bondholders"], ["multilateral", "Development banks"], ["bilateral", "Other governments"], ["imf", "The IMF"], ["banks", "Banks and other lenders"], ["other", "Company and short-term debt"]];

/** The page's figures and sentences. */
export function describe(d, name) {
  const last = d.rows.at(-1), first = d.rows[0], top = d.lenders.find((l) => l.name !== "Multiple Lenders"), n = inText(name);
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

/** A country's saved figures (lib/debt-data.json, see scripts/debt-snapshot.mjs) in the shape of countryDetail(). */
export function saved(data, iso) {
  const c = data.countries[iso], m = (v) => (v == null ? null : v * 1e6);
  if (!c) return null;
  return {
    rows: c.rows.map(([year, total, imf, multilateral, bilateral, bonds, banks, other, gni, service]) => ({ year, total: m(total), imf: m(imf), multilateral: m(multilateral), bilateral: m(bilateral), bonds: m(bonds), banks: m(banks), other: m(other), gni, service })),
    lenders: c.lenders.map(([id, name, value]) => ({ id, name, value: m(value) }))
  };
}
