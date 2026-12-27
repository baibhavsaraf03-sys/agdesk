"use client";

/**
 * Podcasts (POD, 27 Dec, owner's request): free shows on markets, economics, business, world news and
 * law, played on the site from each publisher's own feed (lib/media.mjs PODCASTS, refreshed hourly by
 * scripts/media-read.mjs, served by /api/media). Playing an episode hands it to the page's MiniPlayer,
 * which stays at the foot of the desk while the visitor moves between screens. Where each listener got
 * to is kept in the browser (agdesk.pod), never sent anywhere.
 */
import { useEffect, useRef, useState } from "react";

const POS = "agdesk.pod";
const fmt = (s) => {
  if (!s && s !== 0) return "";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};
const mins = (s) => (s ? `${Math.round(s / 60)} min` : "");
const day = (w) => (w ? new Date(w).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
const readPos = () => { try { return JSON.parse(localStorage.getItem(POS) || "{}"); } catch { return {}; } };

function Art({ src }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <span className="pod-art pod-art-none" aria-hidden="true" />;
  return <img className="pod-art" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />;
}

export default function Podcasts({ play, playing }) {
  const [data, setData] = useState(null);
  const [topic, setTopic] = useState("All");
  const [open, setOpen] = useState(null);
  const [pos, setPos] = useState({});
  useEffect(() => {
    fetch("/api/media").then((r) => r.json()).then(setData).catch(() => setData({ empty: true }));
    setPos(readPos());
  }, []);
  if (!data) return <p className="prose dim">Loading the shows…</p>;
  const shows = data.podcasts || [];
  if (!shows.length) return <p className="pos-note">The first podcast read hasn't landed yet. It runs every hour.</p>;
  const topics = ["All", ...new Set(shows.map((s) => s.topic))];
  const list = shows.filter((s) => topic === "All" || s.topic === topic);
  // Newest episode across the shown list first.
  const latest = list.flatMap((s) => s.episodes.slice(0, 2).map((e) => ({ ...e, show: s }))).sort((a, b) => (b.w || 0) - (a.w || 0)).slice(0, 8);
  const go = (s, e) => play({ a: e.a, t: e.t, show: s.name, art: s.art, d: e.d, link: s.link });

  return (
    <div className="pod">
      <div className="wire-chips">
        {topics.map((t) => <button key={t} className={`btn${topic === t ? " on" : ""}`} onClick={() => setTopic(t)}>{t}</button>)}
      </div>

      <h3 className="pod-h">Newest episodes</h3>
      <ul className="pod-eps">
        {latest.map((e) => (
          <li key={e.a} className={playing?.a === e.a ? "on" : ""}>
            <Art src={e.show.art} />
            <div>
              <button className="pod-play" onClick={() => go(e.show, e)}>{playing?.a === e.a ? "Playing" : pos[e.a] ? `Resume at ${fmt(pos[e.a])}` : "Play"}</button>
              <b>{e.t}</b>
              <span>{e.show.name} · {day(e.w)}{e.d ? ` · ${mins(e.d)}` : ""}</span>
            </div>
          </li>
        ))}
      </ul>

      <h3 className="pod-h">Shows</h3>
      <div className="pod-shows">
        {list.map((s) => (
          <section key={s.name} className={`pod-show${open === s.name ? " open" : ""}`}>
            <button className="pod-show-head" onClick={() => setOpen(open === s.name ? null : s.name)} aria-expanded={open === s.name}>
              <Art src={s.art} />
              <span><b>{s.name}</b><i>{s.publisher}{s.publisher ? " · " : ""}{s.topic}</i><em>Latest: {s.episodes[0]?.t}</em></span>
            </button>
            {open === s.name && (
              <ul className="pod-list">
                {s.episodes.map((e) => (
                  <li key={e.a} className={playing?.a === e.a ? "on" : ""}>
                    <button className="pod-play" onClick={() => go(s, e)}>{playing?.a === e.a ? "Playing" : pos[e.a] ? "Resume" : "Play"}</button>
                    <div><b>{e.t}</b><span>{day(e.w)}{e.d ? ` · ${mins(e.d)}` : ""}</span>{e.s && <p>{e.s}</p>}</div>
                  </li>
                ))}
                {s.link && <li className="pod-src"><a href={s.link} target="_blank" rel="noopener noreferrer">The show's own page</a></li>}
              </ul>
            )}
          </section>
        ))}
      </div>
      <p className="prose dim pos-foot">Episodes play from each publisher's own podcast feed, as a podcast app would; the shows and their adverts are theirs. Playback keeps going while you move around the desk. Where you got to in each episode is remembered in this browser only.</p>
    </div>
  );
}

/** The player at the foot of the desk. */
export function MiniPlayer({ ep, onClose }) {
  const ref = useRef(null);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    const a = ref.current;
    if (!a || !ep) return;
    const start = readPos()[ep.a];
    const onMeta = () => { if (start && start < (a.duration || Infinity) - 10) a.currentTime = start; a.playbackRate = rate; };
    let last = 0;
    const onTime = () => {
      if (Math.abs(a.currentTime - last) < 10) return;
      last = a.currentTime;
      try { const p = readPos(); p[ep.a] = Math.floor(a.currentTime); const keys = Object.keys(p); if (keys.length > 60) delete p[keys[0]]; localStorage.setItem(POS, JSON.stringify(p)); } catch {}
    };
    const onEnd = () => { try { const p = readPos(); delete p[ep.a]; localStorage.setItem(POS, JSON.stringify(p)); } catch {} };
    a.addEventListener("loadedmetadata", onMeta); a.addEventListener("timeupdate", onTime); a.addEventListener("ended", onEnd);
    a.play().catch(() => {});
    return () => { a.removeEventListener("loadedmetadata", onMeta); a.removeEventListener("timeupdate", onTime); a.removeEventListener("ended", onEnd); };
  }, [ep]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ref.current) ref.current.playbackRate = rate; }, [rate]);
  if (!ep) return null;
  const skip = (s) => { const a = ref.current; if (a) a.currentTime = Math.max(0, a.currentTime + s); };
  const rates = [1, 1.25, 1.5, 2];
  return (
    <div className="mini" role="region" aria-label="Podcast player">
      <div className="mini-meta"><b>{ep.t}</b><span>{ep.show}</span></div>
      <audio ref={ref} src={ep.a} controls preload="metadata" />
      <div className="mini-acts">
        <button className="btn" onClick={() => skip(-15)}>Back 15 s</button>
        <button className="btn" onClick={() => skip(30)}>Ahead 30 s</button>
        <button className="btn" onClick={() => setRate(rates[(rates.indexOf(rate) + 1) % rates.length])}>{rate}x</button>
        <button className="btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
