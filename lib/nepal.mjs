/** Words and sums for the Nepal explorer, from lib/nepal-debt.json (scripts/nepal-debt.mjs). Amounts are in crore of rupees (10 million). */
import DATA from "./nepal-debt.json";
export const LENDERS = {
  IDA: ["World Bank", "multilateral"], ADB: ["Asian Development Bank", "multilateral"], IMF: ["IMF", "imf"], JICA: ["Japan", "bilateral"],
  EIBC: ["China, Export-Import Bank", "bilateral"], EBLCI: ["India, EXIM Bank credit lines", "bilateral"], EIB: ["European Investment Bank", "multilateral"],
  IFAD: ["International Fund for Agricultural Development", "multilateral"], AIIB: ["Asian Infrastructure Investment Bank", "multilateral"], OFID: ["OPEC Fund", "multilateral"],
  EBK: ["Korea, EXIM Bank", "bilateral"], SAUDI: ["Saudi Arabia", "bilateral"], KUWAIT: ["Kuwait", "bilateral"], NDF: ["Nordic Development Fund", "multilateral"],
  BELGIUM: ["Belgium", "bilateral"], NBF: ["France, Natixis", "bilateral"], EEC: ["European Economic Community", "multilateral"], AUSTRIA: ["Austria", "bilateral"]
};
export const CURRENCY = { SDR: "Special drawing rights", USD: "US dollars", JPY: "Japanese yen", CNY: "Chinese yuan", EUR: "Euros", KRW: "Korean won", SAR: "Saudi riyals", KWD: "Kuwaiti dinars", GBP: "Pounds", DKK: "Danish kroner" };
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const KEYS = Object.keys(DATA.months).sort();
export const MONTHS = KEYS.map((k) => ({ k, ...DATA.months[k] }));
export const LAST = MONTHS.at(-1);
export const monthName = (k) => `mid-${MON[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`;
/** The same month a year earlier, when it was read. */
export const YEAR_AGO = MONTHS.find((m) => m.k === `${Number(LAST.k.slice(0, 4)) - 1}${LAST.k.slice(4)}`) || null;
export const rate = (m) => (m.ext * 10) / m.usd;                       // rupees to the dollar that the debt office used
export const rs = (crore) => (crore >= 1e5 ? `Rs ${(crore / 1e5).toFixed(2)} trillion` : `Rs ${(crore / 100).toFixed(crore < 1000 ? 1 : 0)}bn`);
export const usd = (crore, m = LAST) => { const v = (crore * 10) / rate(m); return v >= 1000 ? `$${(v / 1000).toFixed(1)}bn` : `$${Math.round(v) || "<1"}m`; };
/** Securities due: the latest month whose table was read. */
export const DUE = [...MONTHS].reverse().find((m) => m.due);
