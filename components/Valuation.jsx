"use client";

/**
 * Valuation (VAL): a discounted cash flow for any US-listed company, built
 * from its own SEC filings. The visitor sets three assumptions; the screen
 * shows the value per share, what the price implies, where the value comes
 * from, and how much it moves with the two rates nobody can know.
 */
import { useEffect, useMemo, useState } from "react";
import { cagr, dcf, impliedGrowth } from "@/lib/valuation.mjs";

const KEY = "agdesk.val";
const SUGGEST = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "KO", "JPM", "COST", "NFLX"];

const bn = (v) => (v == null ? "–" : `${v < 0 ? "−" : ""}$${(Math.abs(v) / 1e9).toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 1e10 ? 2 : 1 })}bn`);
const usd = (v) => (v == null || !isFinite(v) ? "–" : `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const pc = (v, d = 1) => (v == null || !isFinite(v) ? "–" : `${v < 0 ? "−" : ""}${Math.abs(100 * v).toFixed(d)}%`);

function Slider({ label, value, set, min, max, step, note }) {
  return (
    <label className="val-slider">
      <span>{label} <b>{pc(value, 1)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
      {note && <small>{note}</small>}
    </label>
  );
}

export default function Valuation({ ask, openChart, initial }) {
  const [ticker, setTicker] = useState("");
  const [typed, setTyped] = useState("");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [g1, setG1] = useState(0.08);
  const [gT, setGT] = useState(0.025);
  const [r, setR] = useState(0.09);
  const [base, setBase] = useState("latest");

  useEffect(() => {
    let t = initial;
    if (!t) try { t = JSON.parse(localStorage.getItem(KEY) || "{}").ticker; } catch {}
    setTicker(t || "AAPL");
  }, [initial]);

  useEffect(() => {
    if (!ticker) return;
    let live = true;
    setBusy(true);
    setTyped(ticker);
    try { localStorage.setItem(KEY, JSON.stringify({ ticker })); } catch {}
    fetch(`/api/dcf?ticker=${encodeURIComponent(ticker)}`)
      .then((x) => x.json())
      .then((j) => {
        if (!live) return;
        setData(j);
        // Start from the company's own recent sales growth (cash flow is lumpier), kept within sane bounds.
        const hist = j.years ? cagr(j.years, "revenue") ?? cagr(j.years, "fcf") : null;
        if (hist != null) setG1(Math.round(Math.min(0.25, Math.max(0, hist)) * 200) / 200);
      })
      .catch(() => live && setData({ error: "unreachable" }))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [ticker]);

  const ok = data && !data.error;
  const fcf = useMemo(() => {
    if (!ok) return null;
    const v = data.years.map((y) => y.fcf).filter((x) => x != null);
    return base === "average" ? v.slice(0, 3).reduce((a, b) => a + b, 0) / Math.min(3, v.length) : v[0];
  }, [ok, data, base]);
  const inp = ok ? { fcf, gT, r, cash: data.cash, debt: data.debt, shares: data.shares } : null;
  const out = inp ? dcf({ ...inp, g1 }) : null;
  const implied = inp && data.price ? impliedGrowth(inp, data.price) : null;
  const gap = out && data.price ? out.perShare / data.price - 1 : null;

  const grid = useMemo(() => {
    if (!inp) return null;
    const rs = [r - 0.02, r - 0.01, r, r + 0.01, r + 0.02];
    const gs = [gT - 0.01, gT - 0.005, gT, gT + 0.005, gT + 0.01];
    return { rs, gs, v: gs.map((gg) => rs.map((rr) => dcf({ ...inp, g1, gT: gg, r: rr })?.perShare ?? null)) };
  }, [inp?.fcf, g1, gT, r, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => { e.preventDefault(); const t = typed.trim().toUpperCase(); if (t) setTicker(t); };

  // Where the value comes from, as shares of the total before debt.
  const parts = out ? [
    { k: "Next 10 years of cash", v: out.pvFlows },
    { k: "Everything after year 10", v: out.pvTerminal },
    { k: "Cash and short-term investments", v: data.cash }
  ] : [];
  const whole = parts.reduce((s, p) => s + Math.max(0, p.v), 0);

  return (
    <div className="val">
      <form className="val-pick" onSubmit={submit}>
        <label>Company ticker<input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="AAPL" spellCheck={false} /></label>
        <button className="btn pri" type="submit">Value it</button>
        <div className="val-suggest">
          {SUGGEST.map((s) => <button type="button" key={s} className={`btn${s === ticker ? " on" : ""}`} onClick={() => setTicker(s)}>{s}</button>)}
        </div>
      </form>

      {busy && !ok && <p className="prose dim">Reading the filings…</p>}
      {data?.error && (
        <p className="pos-note">
          {data.error === "not_found" ? `${data.ticker} is not in the SEC's list of US-listed companies.`
            : data.error === "no_cash_flow" ? `${data.name} does not report operating cash flow in a form this screen can read. Banks and insurers often don't; a DCF suits them poorly anyway.`
            : "The SEC did not answer just now. Try again in a minute."}
        </p>
      )}

      {ok && (data.financial || !(fcf > 0)) && (
        <p className="pos-note">
          {data.financial
            ? `${data.name} is a bank or insurer. Its cash flow is mostly customers' deposits or premiums moving in and out, so a discounted cash flow of it means little; banks and insurers are usually valued on earnings and book value instead.`
            : `${data.name}'s free cash flow was negative in the period chosen${base === "latest" ? "; try the 3-year average" : ""}. A discounted cash flow needs cash coming in to value.`}
        </p>
      )}

      {ok && out && !data.financial && fcf > 0 && (
        <>
          <div className="val-head">
            <h3>{data.name} <span>{data.ticker}</span></h3>
            <div className="val-figs">
              <div><small>Value per share</small><b>{usd(out.perShare)}</b></div>
              <div><small>Price {data.priceAt ? `on ${data.priceAt}` : ""}</small><b>{usd(data.price)}</b></div>
              <div><small>{gap == null ? "Gap" : gap >= 0 ? "Price below value by" : "Price above value by"}</small><b className={gap == null ? "" : gap >= 0 ? "up" : "down"}>{gap == null ? "–" : pc(Math.abs(gap), 0)}</b></div>
              <div><small>Growth the price assumes</small><b>{implied == null ? "–" : `${pc(implied)} a year`}</b></div>
            </div>
          </div>

          <div className="val-body">
            <div className="val-controls">
              <h4>Your assumptions</h4>
              <div className="val-base">
                <span>Start from free cash flow of</span>
                <button type="button" className={`btn${base === "latest" ? " on" : ""}`} onClick={() => setBase("latest")}>latest year</button>
                <button type="button" className={`btn${base === "average" ? " on" : ""}`} onClick={() => setBase("average")}>3-year average</button>
                <b>{bn(fcf)}</b>
              </div>
              <Slider label="Growth, years 1 to 5" value={g1} set={setG1} min={-0.1} max={0.4} step={0.005} note="Fades in a straight line to the long-run rate over years 6 to 10." />
              <Slider label="Long-run growth after year 10" value={gT} set={setGT} min={0} max={0.04} step={0.0025} note="Above the economy's own growth (about 2 to 3%) means the company eventually outgrows it." />
              <Slider label="Discount rate" value={r} set={setR} min={0.05} max={0.15} step={0.0025} note="The return you want for the risk. Higher means future cash is worth less today." />
            </div>

            <div className="val-split">
              <h4>Where the value comes from</h4>
              <div className="val-bar" role="img" aria-label="Share of value by source">
                {parts.map((p, i) => <span key={p.k} className={`val-b${i}`} style={{ flexGrow: Math.max(0, p.v) / whole || 0 }} />)}
              </div>
              <ul className="val-legend">
                {parts.map((p, i) => <li key={p.k}><i className={`val-b${i}`} />{p.k}<b>{bn(p.v)}</b></li>)}
                <li><i className="val-b3" />Less debt<b>{bn(-data.debt)}</b></li>
                <li className="val-eq">Equity value<b>{bn(out.equity)}</b></li>
                <li className="val-eq">Shares<b>{(data.shares / 1e9).toFixed(2)}bn</b></li>
              </ul>
              {out.terminalShare > 0.7 && <p className="prose dim">{pc(out.terminalShare, 0)} of the value sits after year 10, so small changes to the long-run rates move it a lot.</p>}
            </div>
          </div>

          <div className="val-grid-wrap">
            <h4>Value per share if the two rates are different</h4>
            <table className="val-grid">
              <thead><tr><th>Long-run growth ↓ · discount rate →</th>{grid.rs.map((x) => <th key={x}>{pc(x)}</th>)}</tr></thead>
              <tbody>
                {grid.gs.map((gg, i) => (
                  <tr key={gg}><th>{pc(gg)}</th>{grid.v[i].map((v, j) => (
                    <td key={j} className={[i === 2 && j === 2 ? "val-mid" : "", v != null && data.price ? (v >= data.price ? "up" : "down") : ""].join(" ")}>{v == null ? "–" : usd(v)}</td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="val-hist">
            <h4>From the filings</h4>
            <table className="val-grid">
              <thead><tr><th>Year to</th><th>Revenue</th><th>Operating cash</th><th>Capital spending</th><th>Free cash flow</th></tr></thead>
              <tbody>{data.years.map((y) => <tr key={y.end}><th>{y.end}</th><td>{bn(y.revenue)}</td><td>{bn(y.opCash)}</td><td>{bn(y.capex)}</td><td>{bn(y.fcf)}</td></tr>)}</tbody>
            </table>
          </div>

          <div className="pos-actions">
            {openChart && <button className="btn" onClick={() => openChart(data.ticker.replace(/-/g, "."))}>Chart</button>}
            {ask && <button className="btn" onClick={() => ask(`I valued ${data.name} (${data.ticker}) with a 10-year DCF: free cash flow ${bn(fcf)}, growth ${pc(g1)} for 5 years fading to ${pc(gT)}, discount rate ${pc(r)}, cash ${bn(data.cash)}, debt ${bn(data.debt)}. It gives ${usd(out.perShare)} a share against a price of ${usd(data.price)}; the price implies ${implied == null ? "unknown" : pc(implied)} growth. In plain English, which of my assumptions is most doubtful for this company and why? No buy or sell advice.`, `Question my ${data.ticker} valuation`)}>Ask the analyst to question it</button>}
          </div>
          <p className="prose dim pos-foot">
            Free cash flow is operating cash flow less capital spending, from the company's 10-K filings at the SEC; share-based pay is not
            deducted, which flatters some technology companies. The price is delayed (Yahoo Finance). A DCF shows what you would have to
            believe; it is not a forecast or advice.
          </p>
        </>
      )}
    </div>
  );
}
