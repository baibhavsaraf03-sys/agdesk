"use client";

/**
 * Live TV (TV): free official live streams from news channels' own YouTube channels, in YouTube's
 * privacy-enhanced player, muted until the viewer turns the sound on. Every hour scripts/media-read.mjs
 * checks which channels are live right now and allow embedding (/api/media); only those are offered,
 * embedded by their current video id, so no blank or "unavailable" frames. Channels off air stay in the list
 * marked "not currently streaming" and show that notice with a link to their YouTube page. Channel list: lib/media.mjs TV.
 */
import { useEffect, useMemo, useState } from "react";
import { TV } from "@/lib/media.mjs";

const KEY = "agdesk.tv";
const KINDS = ["Business", "World", "Americas", "Asia-Pacific"];
const embed = (c, sound) => c.state === "live" && c.video
  ? `https://www.youtube-nocookie.com/embed/${c.video}?autoplay=1&mute=${sound ? 0 : 1}&playsinline=1&rel=0`
  : `https://www.youtube-nocookie.com/embed/live_stream?channel=${c.id}&autoplay=1&mute=${sound ? 0 : 1}&playsinline=1&rel=0`;

export default function LiveTV() {
  const [media, setMedia] = useState(null);
  const [main, setMain] = useState(null);
  const [grid, setGrid] = useState(false);
  const [four, setFour] = useState([]);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    fetch("/api/media").then((r) => r.json()).then(setMedia).catch(() => setMedia({ empty: true }));
    try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s.main) setMain(s.main); if (Array.isArray(s.four)) setFour(s.four); if (s.grid) setGrid(true); } catch {}
  }, []);

  // Channels to offer: the live, embeddable ones from the hourly check; before any check has landed, all of them.
  const checked = !!media?.tv?.length;
  // live: the hourly check saw the stream; unknown: YouTube wouldn't tell GitHub's servers, so the
  // browser asks YouTube directly (embed/live_stream?channel=); off: the channel page said nothing is on air.
  const playable = (c) => !checked || c.state === "live" && c.embed !== false || c.state === "unknown";
  const live = useMemo(() => checked ? media.tv.filter(playable) : TV, [media, checked]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = checked ? media.tv : TV;
  const isOn = playable;
  const byId = Object.fromEntries(all.map((c) => [c.id, c]));
  const cur = byId[main] || live[0] || all[0];
  const quad = [...four.filter((id) => byId[id]), ...live.map((c) => c.id).filter((id) => !four.includes(id))].slice(0, 4);
  const checkedAt = checked ? new Date(media.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
  const off = (c) => (
    <div className="tv-offair">
      <b>{c.name}</b>
      <p>Not currently streaming.</p>
      <span>{c.embed === false && c.state === "live" ? "This channel is live but doesn't allow its stream on other sites." : `Checked at ${checkedAt}; the list is checked every hour.`}</span>
      <a href={`https://www.youtube.com/channel/${c.id}/live`} target="_blank" rel="noopener noreferrer">Open its YouTube page</a>
    </div>
  );
  const screen = (c, snd) => isOn(c)
    ? <iframe key={c.id + snd} src={embed(c, snd)} title={c.name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    : off(c);

  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ main, four: quad, grid, ...o })); } catch {} };
  const pick = (id) => {
    if (grid) { const next = [id, ...quad.filter((x) => x !== id)].slice(0, 4); setFour(next); save({ four: next }); }
    else { setMain(id); save({ main: id }); }
  };

  if (!media) return <p className="prose dim">Checking which channels are on air…</p>;

  return (
    <div className="tv">
      <div className="tv-bar">
        <button className={`btn${!grid ? " on" : ""}`} onClick={() => { setGrid(false); save({ grid: false }); }}>One screen</button>
        <button className={`btn${grid ? " on" : ""}`} onClick={() => { setGrid(true); save({ grid: true }); }}>Four at once</button>
        <button className="btn" onClick={() => setSound(!sound)}>{sound ? "Mute" : "Sound on"}</button>
        {checked && <span className="tv-note">{all.filter((c) => c.state === "off").length ? `${all.filter((c) => c.state === "off").length} off air · ` : ""}checked {checkedAt}</span>}
      </div>
      {!grid ? (
        <figure className="tv-main">
          {screen(cur, sound)}
          <figcaption>{cur.name} · {cur.c}{cur.title ? ` · ${cur.title}` : ""}</figcaption>
        </figure>
      ) : (
        <div className="tv-grid">
          {quad.map((id, i) => (
            <figure key={id}>
              {screen(byId[id], i === 0 && sound)}
              <figcaption>{byId[id].name}{i === 0 && sound ? " · sound" : ""}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="tv-list">
        {KINDS.map((k) => {
          const list = all.filter((c) => c.kind === k).sort((a, b) => isOn(b) - isOn(a));
          if (!list.length) return null;
          return (
            <div key={k}>
              <h4>{k}</h4>
              {list.map((c) => <button key={c.id} className={`btn${(grid ? quad.includes(c.id) : cur.id === c.id) ? " on" : ""}${isOn(c) ? "" : " tv-idle"}`} onClick={() => pick(c.id)}>{c.name}{isOn(c) ? "" : <small> · not currently streaming</small>}</button>)}
            </div>
          );
        })}
      </div>
      <p className="prose dim pos-foot">Official live streams from each channel's own YouTube page, played in YouTube's privacy-enhanced player. Which channels are on air is checked every hour. In four-screen view the first screen carries the sound.</p>
    </div>
  );
}
