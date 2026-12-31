"use client";

/**
 * The Noir home instruments (12 Nov): a 911-style cluster of five dials, the
 * hour's brief, the next major release counting down, the S&P 500 and the
 * other markets (both TradingView widgets, passed in by the page).
 *
 * Figures and the mood word come from /api/pulse (official daily numbers; the
 * mood is read off the US Treasury's stress index in fixed bands, see
 * lib/pulse.mjs). The brief is the
 * newest market read's `short`. The AI-exposure dial counts the Doomsday
 * tabs whose latest verdict "supports" the bubble argument. Nothing here is
 * invented: a dial with no figure says so.
 */
import { useEffect, useMemo, useState } from "react";
import { upcomingEvents } from "@/lib/calendar";
import { fmtMove, fmtPrice, fmtStress, fmtDay } from "@/lib/pulse.mjs";
import { ShareButton } from "./Share";

const MARKET_ZONES = ["ams", "eur", "eas", "ind", "anz"];

/** Polls /api/pulse every two minutes while the page is visible. */
export function usePulse() {
  const [pulse, setPulse] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let dead = false;
    const load = () => {
      if (document.visibilityState === "hidden") return;
      fetch("/api/pulse")
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((j) => { if (!dead) { setPulse(j); setFailed(false); } })
        .catch(() => { if (!dead) setFailed(true); });
    };
    load();
    const t = setInterval(load, 120000);
    document.addEventListener("visibilitychange", load);
    return () => { dead = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, []);
  return { pulse, failed };
}

/** The newest market read with a short version: `{ text, stamp, zone }` or null. */
const ZONE_NAMES = { ams: "Americas", eur: "Europe", eas: "East Asia", ind: "India", anz: "Australia & NZ", ag: "Farm markets" };

/**
 * The hour's headlines (18 Nov, owner: "I like hourly headlines"): every
 * market read's headline, newest first, with the time it was written. The
 * first is shown large on the home page, the rest as a short list.
 */
export function hourlyHeadlines(reads) {
  return [...MARKET_ZONES, "ag"]
    .map((z) => ({ z, r: reads?.[z] }))
    .filter(({ r }) => r && (r.headline || r.short?.length))
    .map(({ z, r }) => ({
      zone: z, name: ZONE_NAMES[z] || z, at: r._updatedAt || null,
      headline: (r.headline || r.short[0]).replace(/\s+/g, " ").trim(),
      line: Array.isArray(r.short) && r.short.length ? r.short[0] : ""
    }))
    .sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
}
const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");

export function deskBrief(reads) {
  const pick = MARKET_ZONES.map((z) => ({ z, r: reads?.[z] }))
    .filter(({ r }) => r && (r.short?.length || r.headline))
    .sort((a, b) => String(b.r._updatedAt || "").localeCompare(String(a.r._updatedAt || "")))[0];
  if (!pick) return null;
  const s = Array.isArray(pick.r.short) && pick.r.short.length ? pick.r.short.slice(0, 2).join(" ") : pick.r.headline;
  return { text: s, stamp: pick.r.stamp || "", zone: pick.z, at: pick.r._updatedAt || null };
}

/** `{ on, of }` from the Doomsday read's tab verdicts, or null before the first doom read. */
export function doomLights(reads) {
  const tabs = reads?.doom?.tabs;
  if (!Array.isArray(tabs) || !tabs.length) return null;
  return { on: tabs.filter((t) => t.verdict === "supports").length, of: tabs.length };
}

function ticks(c, r, n, dangerFrom, majorLen, minorLen) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = ((150 + (240 * i) / n) * Math.PI) / 180;
    const major = i % 5 === 0;
    const r2 = r - (major ? majorLen : minorLen);
    out.push({
      i,
      x1: c + r * Math.cos(a), y1: c + r * Math.sin(a), x2: c + r2 * Math.cos(a), y2: c + r2 * Math.sin(a),
      tone: i / n >= dangerFrom ? "danger" : major ? "major" : "minor",
      w: major ? 1.5 : 1
    });
  }
  return out;
}

/**
 * One gauge. `t` is the needle from 0 to 1 (null hides it), `value` the
 * dot-matrix figure, `sub` the small unit line.
 */
export function Dial({ size = 200, t, value, sub, label, aria, danger = 0.85 }) {
  const c = size / 2, r = c - 6;
  const ts = useMemo(() => ticks(c, r, 40, danger, size > 260 ? 16 : 13, size > 260 ? 8 : 6), [c, r, danger, size]);
  const na = t == null ? null : ((150 + 240 * Math.max(0, Math.min(1, t))) * Math.PI) / 180;
  const nl = r - (size > 260 ? 30 : 24);
  const big = size > 260;
  return (
    <figure className={"dial" + (big ? " dial-big" : "")}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={aria}>
        <circle cx={c} cy={c} r={r + 4} className="dial-face" />
        {ts.map((k) => (
          <line key={k.i} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} className={"dial-t " + k.tone} strokeWidth={k.w} />
        ))}
        {na != null && <line x1={c} y1={c} x2={c + nl * Math.cos(na)} y2={c + nl * Math.sin(na)} className="dial-needle" />}
        <circle cx={c} cy={c} r={big ? 6 : 5} className="dial-hub" />
        <text x={c} y={c + size * 0.24} textAnchor="middle" className={"dial-val" + (big ? " big" : String(value || "").length > 6 ? " long" : "")}>
          {value || "—"}
        </text>
        <text x={c} y={c + size * 0.34} textAnchor="middle" className="dial-sub">{sub}</text>
      </svg>
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}

/**
 * A dot-matrix time or countdown. Doto draws ":" as two crosses, so the
 * colons are drawn here as two round dots the size of one Doto pixel
 * (owner, 12 Nov). Screen readers get the plain text from the parent.
 */
export function DotTime({ value }) {
  const parts = String(value || "").split(":");
  return (
    <span className="dottime" aria-hidden="true">
      {parts.map((p, i) => (
        <span key={i} className="dottime-part">
          {i > 0 && <span className="dt-colon"><i /><i /></span>}
          {p}
        </span>
      ))}
    </span>
  );
}

/** The needle for a day's move: 15 basis points, or 1.5% for a currency, fills the dial. */
function needleFor(i) {
  const c = i?.unit === "yield" ? (i.bp == null ? null : i.bp / 15) : i?.change == null ? null : i.change / 1.5;
  return c == null ? null : 0.5 + Math.max(-1, Math.min(1, c)) / 2;
}

/** The mood dial on its own, for the menu sheet. */
export function MoodDial({ pulse, size = 260 }) {
  const m = pulse?.mood;
  return (
    <Dial
      size={size}
      t={m ? m.needle : null}
      value={m ? m.word : null}
      sub={m ? `stress index ${fmtStress(m.level)}` : "market mood"}
      aria={m ? `Market mood: ${m.word}, stress index ${fmtStress(m.level)}` : "Market mood unavailable"}
      danger={0.8}
    />
  );
}

function useClock(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function countdown(ms) {
  if (ms <= 0) return "NOW";
  const m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const p = (x) => String(x).padStart(2, "0");
  return d ? `${d}D ${p(h)}:${p(mm)}` : `${p(h)}:${p(mm)}:${p(Math.floor((ms % 60000) / 1000))}`;
}

/**
 * The home page top: cluster, brief, session, next release, positions.
 * `onAsk`, `onShare` and `onCal()` come from the page, and so do `session` and
 * `quotes`, the two TradingView widgets.
 */
export function Instruments({ pulse, failed, reads, onAsk, onShare, onCal, session, quotes }) {
  const now = useClock();
  const inst = Object.fromEntries((pulse?.instruments || []).map((i) => [i.k, i]));
  const lights = doomLights(reads);
  const heads = hourlyHeadlines(reads);
  const top = heads[0];
  const next = useMemo(() => upcomingEvents(now, 20).find((e) => e.tier === 1 && Date.parse(e.at) > now - 60000), [Math.floor(now / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now);

  const dial = (k) => {
    const i = inst[k], label = i?.short || "";
    return (
      <Dial
        t={needleFor(i)}
        value={i?.price != null ? fmtPrice(i.price, i.unit).replace("%", "") : null}
        sub={i?.price != null ? `${i.unit === "yield" ? "per cent, " : ""}${fmtMove(i)}` : "no figure"}
        label={label}
        aria={i?.price != null ? `${i.name} ${fmtPrice(i.price, i.unit)}, ${fmtMove(i)} on the day` : "No figure yet"}
      />
    );
  };

  return (
    <div className="inst">
      <section className="inst-cluster dotfield">
        <div className="inst-head">
          <div>
            <h2 className="inst-h">Instruments</h2>
            <div className="inst-rule" />
          </div>
          <span className="inst-meta">
            {day}
            {inst.us10y?.at ? `, rates for ${fmtDay(inst.us10y.at)}` : failed ? ", figures unavailable" : ", loading figures"}
          </span>
        </div>
        <div className="inst-dials">
          {dial("us10y")}
          {dial("us2y")}
          <div className="inst-mood">
            <MoodDial pulse={pulse} size={320} />
            <span className="inst-moodcap">The mood</span>
          </div>
          {dial("eurusd")}
          <Dial
            t={lights ? lights.on / Math.max(1, lights.of) : null}
            value={lights ? `${lights.on}/${lights.of}` : null}
            sub="warning lights"
            label="AI exposure"
            danger={0.75}
            aria={lights ? `AI bubble: ${lights.on} of ${lights.of} warning lights on` : "AI bubble lights: waiting for the first Doomsday read"}
          />
        </div>
        <p className="inst-note">
          The mood is read off the US Treasury&apos;s daily Financial Stress Index, where 0 is average, in fixed bands (under −2 calm, to −0.5 steady,
          to 0.5 uneasy, to 2 nervous, to 6 fearful, above that alarmed){pulse?.mood ? `. The latest is for ${fmtDay(pulse.mood.at)}; it is published two working days late` : ""}.
          Yields: US Treasury. Exchange rates: European Central Bank. Both are daily figures.
          AI exposure counts the Doomsday tabs whose latest evidence supports the bubble case.
        </p>
      </section>

      <section className="inst-brief">
        <div className="inst-brieftext">
          <div className="inst-k">The hour&apos;s headline{top ? ` · ${top.name} · ${hhmm(top.at)}` : ""}</div>
          <p>{top ? top.headline : "The first read of the day has not landed yet."}</p>
          {heads.length > 1 && (
            <ul className="inst-heads">
              {heads.slice(1, 5).map((h) => (
                <li key={h.zone}>
                  <span className="inst-heads-t">{hhmm(h.at)}</span>
                  <span className="inst-heads-z">{h.name}</span>
                  <span className="inst-heads-h">{h.headline}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="inst-actions">
          <button type="button" className="btn pri" onClick={onAsk}>Question the analyst</button>
          <button type="button" className="btn" onClick={onShare}>Share today&apos;s card</button>
          <span className="shr-figs">Share a figure:{" "}
            {[["mood", "Mood"], ["us10y", "US 10-year"], ["us2y", "US 2-year"], ["curve", "Yield curve"], ["eurusd", "EUR/USD"], ["gbpusd", "GBP/USD"], ["usdjpy", "USD/JPY"]].map(([k, n]) => (
              <ShareButton key={k} q={`stat=${k}`} title={`${n} today, on Ledge Desk`} name={`ledge-desk-${k}`} label={n} />
            ))}
          </span>
        </div>
      </section>

      <section className="inst-row">
        <div className="inst-session">
          <div className="inst-head">
            <div>
              <h2 className="inst-h small">S&amp;P 500 today</h2>
              <div className="inst-rule" />
            </div>
          </div>
          {session}
        </div>

        <div className="inst-side">
          {next && (
            <button type="button" className="cut racing inst-next" onClick={onCal}>
              <div className="cut-in">
                <div className="inst-k">Next major release</div>
                <div className="inst-nextname">{next.name}</div>
                <div className="inst-count" aria-label={`Counting down: ${countdown(Date.parse(next.at) - now)}`}><DotTime value={countdown(Date.parse(next.at) - now)} /></div>
                <div className="inst-nextmeta">
                  {new Date(next.at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase()}
                  {" · YOUR TIME · "}{next.currencies.join(" ")}
                </div>
              </div>
            </button>
          )}
          <div className="inst-pos">
            <div className="inst-k">Shares, gold and oil</div>
            <div className="inst-rule" />
            {quotes}
          </div>
        </div>
      </section>
    </div>
  );
}
