"use client";

/**
 * Live TV (TV): free official live streams from news channels' own YouTube channels, embedded with
 * YouTube's privacy-enhanced player (no cookies until play). One big screen or four at once, muted
 * until the viewer turns the sound on. A channel that isn't live, or that blocks embedding, shows
 * YouTube's own notice inside the frame; remove it from CHANNELS if it stays that way.
 */
import { useEffect, useState } from "react";

export const CHANNELS = [
  { id: "UCIALMKvObZNtJ6AmdCLP7Lg", name: "Bloomberg Television", kind: "Business", c: "United States" },
  { id: "UCEAZeUIeJs0IjQiqTCdVSIg", name: "Yahoo Finance", kind: "Business", c: "United States" },
  { id: "UCoMdktPbSTixAyNGwb-UYkQ", name: "Sky News", kind: "World", c: "United Kingdom" },
  { id: "UCNye-wNBqNL5ZzHSJj3l8Bg", name: "Al Jazeera English", kind: "World", c: "Qatar" },
  { id: "UCknLrEdhRCp1aegoMqRaCZg", name: "DW News", kind: "World", c: "Germany" },
  { id: "UCQfwfsi5VrQ8yKZ-UWmAEFg", name: "France 24 English", kind: "World", c: "France" },
  { id: "UCSrZ3UV4jOidv8ppoVuvW9Q", name: "Euronews", kind: "World", c: "France" },
  { id: "UCBi2mrWuNuyYy4gbM6fW3Bw", name: "ABC News", kind: "World", c: "United States" },
  { id: "UCeY0bbntWzzVIaj2z3QigXg", name: "NBC News", kind: "World", c: "United States" },
  { id: "UC8p1vwvWtl6T73JiExfWs1g", name: "CBS News", kind: "World", c: "United States" },
  { id: "UC83jt4dlz1Gjl58fzQrrKZg", name: "CNA", kind: "Asia", c: "Singapore" },
  { id: "UC_gUM8rL-Lrg6O3adPW9K1g", name: "WION", kind: "Asia", c: "India" },
  { id: "UC7fWeaHhqgM4Ry-RMpM2YYw", name: "TRT World", kind: "World", c: "Turkey" }
];
const KEY = "agdesk.tv";
const src = (id, sound) => `https://www.youtube-nocookie.com/embed/live_stream?channel=${id}&autoplay=1&mute=${sound ? 0 : 1}&playsinline=1&rel=0`;

export default function LiveTV() {
  const [main, setMain] = useState(CHANNELS[0].id);
  const [grid, setGrid] = useState(false);
  const [four, setFour] = useState(CHANNELS.slice(0, 4).map((c) => c.id));
  const [sound, setSound] = useState(false);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s.main) setMain(s.main); if (s.four?.length === 4) setFour(s.four); if (s.grid) setGrid(true); } catch {}
  }, []);
  const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify({ main, four, grid, ...o })); } catch {} };
  const pick = (id) => {
    if (grid) { const next = [id, ...four.filter((x) => x !== id)].slice(0, 4); setFour(next); save({ four: next }); }
    else { setMain(id); save({ main: id }); }
  };
  const ch = (id) => CHANNELS.find((c) => c.id === id);

  return (
    <div className="tv">
      <div className="tv-bar">
        <button className={`btn${!grid ? " on" : ""}`} onClick={() => { setGrid(false); save({ grid: false }); }}>One screen</button>
        <button className={`btn${grid ? " on" : ""}`} onClick={() => { setGrid(true); save({ grid: true }); }}>Four at once</button>
        <button className="btn" onClick={() => setSound(!sound)}>{sound ? "Mute" : "Sound on"}</button>
      </div>
      {!grid ? (
        <figure className="tv-main">
          <iframe key={main + sound} src={src(main, sound)} title={ch(main)?.name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          <figcaption>{ch(main)?.name} · {ch(main)?.c}</figcaption>
        </figure>
      ) : (
        <div className="tv-grid">
          {four.map((id, i) => (
            <figure key={id}>
              <iframe key={id + (i === 0 && sound)} src={src(id, i === 0 && sound)} title={ch(id)?.name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              <figcaption>{ch(id)?.name}{i === 0 && sound ? " · sound" : ""}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="tv-list">
        {["Business", "World", "Asia"].map((k) => (
          <div key={k}>
            <h4>{k}</h4>
            {CHANNELS.filter((c) => c.kind === k).map((c) => (
              <button key={c.id} className={`btn${(grid ? four.includes(c.id) : main === c.id) ? " on" : ""}`} onClick={() => pick(c.id)}>{c.name}</button>
            ))}
          </div>
        ))}
      </div>
      <p className="prose dim pos-foot">Official live streams from each channel's own YouTube page, played in YouTube's privacy-enhanced player. If a channel isn't broadcasting live, YouTube shows a notice in its place. In four-screen view the first screen carries the sound.</p>
    </div>
  );
}
