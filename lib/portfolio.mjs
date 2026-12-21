/**
 * Portfolio figures for POS: how today's mix of holdings would have behaved
 * over the past year. Pure functions over daily closes ([{ t, c }], oldest
 * first). Weights are today's values, held fixed (a back-test of the mix,
 * not of the trades actually made); shorts carry negative weight.
 */
const DAYS = 252;

/** Daily simple returns keyed by date. */
function returns(series) {
  const out = new Map();
  for (let i = 1; i < series.length; i++) out.set(series[i].t, series[i].c / series[i - 1].c - 1);
  return out;
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
function corr(a, b) {
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? num / Math.sqrt(da * db) : null;
}

function stats(daily) {
  let v = 1, peak = 1, dd = 0;
  for (const r of daily) { v *= 1 + r; peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); }
  const vol = sd(daily) * Math.sqrt(DAYS);
  const ret = v - 1;
  return { ret, vol, maxDrawdown: dd, sharpeLike: vol ? (mean(daily) * DAYS) / vol : null };
}

/**
 * holdings: [{ symbol, value }] (value signed: negative for a short).
 * series: { SYMBOL: [{ t, c }] }, which must include SPY.
 */
export function analyse(holdings, series) {
  const usable = holdings.filter((h) => series[h.symbol]?.length > 40 && h.value);
  const gross = usable.reduce((s, h) => s + Math.abs(h.value), 0);
  if (!usable.length || !gross || !series.SPY?.length) return null;
  const rets = Object.fromEntries(usable.map((h) => [h.symbol, returns(series[h.symbol])]));
  const spy = returns(series.SPY);
  // Only days every holding traded, so a missing day never counts as a flat one.
  const dates = [...spy.keys()].filter((d) => usable.every((h) => rets[h.symbol].has(d)));
  if (dates.length < 40) return null;
  const w = Object.fromEntries(usable.map((h) => [h.symbol, h.value / gross]));
  const port = dates.map((d) => usable.reduce((s, h) => s + w[h.symbol] * rets[h.symbol].get(d), 0));
  const mkt = dates.map((d) => spy.get(d));
  const cov = mean(port.map((x, i) => (x - mean(port)) * (mkt[i] - mean(mkt)))) * (port.length / (port.length - 1));
  const beta = cov / sd(mkt) ** 2;
  const syms = usable.map((h) => h.symbol);
  const col = (s) => dates.map((d) => rets[s].get(d));
  const matrix = syms.map((a) => syms.map((b) => (a === b ? 1 : corr(col(a), col(b)))));
  const each = usable.map((h) => ({ symbol: h.symbol, weight: w[h.symbol], ...stats(col(h.symbol)), corrMarket: corr(col(h.symbol), mkt) }));
  return {
    from: dates[0], to: dates.at(-1), days: dates.length,
    portfolio: { ...stats(port), beta, corrMarket: corr(port, mkt) },
    market: stats(mkt),
    each, syms, matrix,
    left: holdings.filter((h) => !usable.includes(h)).map((h) => h.symbol)
  };
}
