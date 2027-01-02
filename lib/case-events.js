/**
 * Dated events for the ten restructuring cases, for the tracker's front page and each country's timeline.
 * Every line restates something in CASES or LAW (lib/sovereign.js), where the sources are; when a case
 * changes, change both and CHECKED. Dates are as exact as the sources: "2026-12-15", "2026-12" or "2026".
 * who: default | imf | gov (other governments) | bonds (bondholders and banks) | court
 * steps: how far each part has got. gov may be [signed, total].
 */
export const EVENTS = {
  ZMB: { start: "2020-11", bonds: "2024-05", steps: { imf: "done", gov: [10, 16], bonds: "done" }, waiting: "Six of sixteen governments, and a few commercial lenders", ev: [
    ["2020-11", "default", "Defaults on its Eurobonds"],
    ["2022-08", "imf", "The IMF approves a programme"],
    ["2023-06", "gov", "Other governments agree terms in principle"],
    ["2024-05", "bonds", "Bondholders swap their bonds for new ones"],
    ["2026-01", "imf", "The IMF programme is completed"],
    ["2026-10", "gov", "Ten of sixteen governments have signed"],
    ["2026-12-14", "imf", "The IMF approves a new programme of about $1.43bn"]] },
  GHA: { start: "2022-12", bonds: "2024-10", steps: { imf: "done", gov: [16, 25], bonds: "done" }, waiting: "Nine of twenty-five governments, and a few commercial lenders", ev: [
    ["2022-12", "default", "Stops paying most of its foreign debt"],
    ["2023-05", "imf", "The IMF approves a programme"],
    ["2024-01", "gov", "Other governments agree terms in principle"],
    ["2024", "bonds", "About $13bn of Eurobonds are exchanged at a loss to holders"],
    ["2026-07", "imf", "The sixth and final IMF review is completed"],
    ["2026-10", "gov", "Sixteen of twenty-five governments have signed"]] },
  ETH: { start: "2023-12", bonds: "2026-12-18", steps: { imf: "done", gov: [11, 14], bonds: "done" }, waiting: "Three of fourteen governments", ev: [
    ["2023-12", "default", "Misses a payment on its only Eurobond"],
    ["2024-07", "imf", "The IMF approves a programme"],
    ["2025-03", "gov", "Other governments agree terms in principle"],
    ["2026-01", "bonds", "A deal with bondholders; governments reject it as too generous"],
    ["2026-05", "bonds", "Bondholders turn down a revised offer"],
    ["2026-06-29", "bonds", "A third deal is struck, with a 12% cut"],
    ["2026-08-20", "gov", "Governments accept it as a fair share of the loss"],
    ["2026-12-18", "bonds", "The bond exchange settles, with 98.46% taking part"],
    ["2026-12-21", "imf", "IMF staff agree the sixth review"]] },
  LKA: { start: "2022-04", bonds: "2024-12", steps: { imf: "done", gov: [9, 17], bonds: "holdout" }, waiting: "Eight of seventeen governments, and one bondholder that went to court", ev: [
    ["2022-04", "default", "Suspends payments on its foreign debt"],
    ["2023-03", "imf", "The IMF approves a programme"],
    ["2023-11", "gov", "Seventeen governments agree terms in principle"],
    ["2024-12", "bonds", "Bondholders swap their bonds for new ones"],
    ["2026-12-02", "imf", "The seventh IMF review is completed"],
    ["2026-12-15", "court", "Hamilton Reserve Bank, which refused the swap, wins in a New York court"]] },
  UKR: { start: "2022-08", bonds: "2024-08", steps: { imf: "done", gov: "paused", bonds: "done" }, waiting: "Other governments, which have suspended payments until the IMF programme ends", ev: [
    ["2022", "default", "Creditors agree to a wartime pause in payments"],
    ["2024", "bonds", "About $20bn of Eurobonds are restructured"],
    ["2025-12", "bonds", "Warrants tied to economic growth are exchanged for new notes"],
    ["2026-04", "gov", "Governments sign a new pause in payments"],
    ["2026-12-22", "imf", "Two IMF reviews are completed, releasing about $1.6bn"]] },
  SEN: { start: null, steps: { imf: "done", gov: "talks", bonds: "none" }, waiting: "Everyone. Talks have only just begun, and it is still paying", ev: [
    ["2026-09", "gov", "Asks for help under the G20 Common Framework"],
    ["2026-11", "gov", "Governments form a creditor committee, led by China and France"],
    ["2026-12-18", "gov", "The committee commits to negotiate"],
    ["2026-12-21", "imf", "The IMF approves a programme of about $2bn"],
    ["2026-12", "bonds", "Bondholders ask for talks to start without delay"]] },
  VEN: { start: "2017-11", steps: { imf: "none", gov: "none", bonds: "none" }, waiting: "Everyone. There are no terms yet, and US sanctions limit any deal", ev: [
    ["2017", "default", "Stops paying its bonds"],
    ["2026-05-13", "bonds", "Says it intends to restructure state and oil company debt"],
    ["2026-11", "bonds", "Puts the total at $237.5bn"],
    ["2026-12-16", "bonds", "Bondholders ask for talks"]] },
  LBN: { start: "2020-03", steps: { imf: "none", gov: "none", bonds: "none" }, waiting: "Its own parliament, which has to pass a banking law before the IMF will lend", ev: [
    ["2020-03", "default", "Defaults on its Eurobonds for the first time"],
    ["2026-11", "imf", "The IMF says more work is needed on the banks"]] },
  TCD: { start: null, steps: { imf: "done", gov: "done", bonds: "done" }, waiting: null, ev: [
    ["2021-12", "imf", "The IMF approves a programme"],
    ["2022-11", "gov", "Creditors agree, with no cut to the debt itself"],
    ["2025-07", "imf", "The IMF approves a new programme of about $625m"],
    ["2026-12", "imf", "IMF staff agree the first two reviews"]] },
  SUR: { start: "2020-11", bonds: "2023-11", steps: { imf: "done", gov: "done", bonds: "done" }, waiting: null, ev: [
    ["2020", "default", "Stops paying its bonds"],
    ["2023-11", "bonds", "Bondholders swap their bonds for new ones linked to oil"],
    ["2025-04", "imf", "The final IMF review is completed"],
    ["2026-01", "bonds", "Buys back the oil-linked part"],
    ["2026-04-20", "gov", "The Paris Club agrees to be repaid early"]] }
};

export const WHO = { default: "Default", imf: "IMF", gov: "Governments", bonds: "Bondholders", court: "Court" };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-15" -> "15 Dec 2026"; "2026-12" -> "Dec 2026"; "2026" -> "2026" */
export const when = (d) => { const [y, m, dd] = d.split("-"); return [dd && Number(dd), m && MON[m - 1], y].filter(Boolean).join(" "); };
/** A sortable number in years; a bare year counts as its middle, a bare month as its end. */
export const at = (d) => { const [y, m, dd] = d.split("-").map(Number); return y + (m ? (m - 1) / 12 + (dd || 28) / 372 : 0.5); };
export const lastOf = (iso) => [...EVENTS[iso].ev].sort((a, b) => at(b[0]) - at(a[0]))[0];
/** Everything that has happened, newest first. */
export const moves = (n = 10) => Object.entries(EVENTS).flatMap(([iso, c]) => c.ev.map(([d, who, t]) => ({ iso, d, who, t }))).sort((a, b) => at(b.d) - at(a.d)).slice(0, n);
