/** Shared by the country pages: addresses, creditor names, money in words. */
export const slugOf = (name) => String(name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** World Bank names read like an index ("Egypt, Arab Rep."); these read like a sentence. */
const PLAIN = { EGY: "Egypt", IRN: "Iran", YEM: "Yemen", COD: "DR Congo", COG: "Congo", GMB: "The Gambia", LAO: "Laos", KGZ: "Kyrgyzstan", SYR: "Syria", TUR: "Turkey", VCT: "St Vincent and the Grenadines", LCA: "St Lucia", RUS: "Russia", SOM: "Somalia", VEN: "Venezuela", CIV: "Côte d'Ivoire", STP: "São Tomé and Príncipe", MKD: "North Macedonia", VNM: "Vietnam" };
export const plainName = (c) => PLAIN[c.iso] || c.name;

export function usd(v) {
  if (v == null) return "";
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)} trillion`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(v >= 1e11 ? 0 : v >= 1e10 ? 1 : 2)} billion`;
  if (v >= 1e6) return `$${Math.round(v / 1e6)} million`;
  return "under $1 million";
}
export const LENDERS = [
  ["multilateral", "The World Bank and other development banks"], ["bilateral", "Other governments"], ["bonds", "Bondholders"],
  ["banks", "Commercial banks and other private lenders"], ["imf", "The IMF"], ["other", "Short-term debt and private companies' own borrowing"]
];
