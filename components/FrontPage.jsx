"use client";

/**
 * The front page (27 Dec, owner: "take the front page off and have all the news flow right in front of
 * your face… a mix of what Monolith has and what we have… I really like the pictures"). Replaces the
 * calling-card door. Masthead with the desk's way in, a market strip from /api/pulse, the lead story with
 * its picture, a picture grid of the next stories, a text list after that, and a live column (newest
 * headlines, newsroom posts on Bluesky, countries in the news). Everything comes from /api/wire
 * (scripts/wire-read.mjs, hourly). Pictures are the ones publishers put in their own feeds, shown linked
 * to the article; a picture that fails to load is hidden.
 */
import { useEffect, useMemo, useState } from "react";
import { TYPES, COUNTRIES } from "@/lib/sources.mjs";
import { fmtChange, fmtPrice } from "@/lib/pulse.mjs";
import { ShareButton } from "./Share";

const shareStory = (st) => <ShareButton q={`story=${encodeURIComponent(st.key)}`} link={`/?story=${encodeURIComponent(st.key)}#WIRE`} name="ledge-desk-story" />;
const shareHead = (x) => <ShareButton q={`h=${encodeURIComponent(x.u)}`} link="/#WIRE" name="ledge-desk-headline" />;

const ago = (w) => {
  const m = Math.max(0, Math.round((Date.now() - w) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const hhmm = (w) => new Date(w).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const cname = (c) => COUNTRIES[c]?.[0] || "";
const STRIP = ["spx", "ndx", "ftse", "dax", "nky", "gold", "brent", "eurusd"];

function Pic({ src, href, alt, className }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return null;
  return (
    <a className={`fp-pic ${className || ""}`} href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
      <img src={src} alt={alt || ""} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(true)} />
    </a>
  );
}

/** The outlet whose headline is the story's title, else the first. */
const lead = (st) => st.items.find((x) => x.t === st.title) || st.items[0];

function Meta({ st, src }) {
  const nC = new Set(st.items.map((x) => src[x.s]?.c)).size;
  return <span className="fp-meta">{st.n} outlets · {nC} {nC > 1 ? "countries" : "country"} · {ago(st.last)}</span>;
}

export default function FrontPage({ pulse, date, onEnter, onStory, signIn, install, partOfDay, inDesk }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/wire").then((r) => r.json()).then((j) => live && setData(j)).catch(() => live && setData({ empty: true }));
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => { live = false; clearInterval(id); };
  }, []);

  const src = useMemo(() => Object.fromEntries((data?.sources || []).map((s) => [s.id, s])), [data]);
  const acct = useMemo(() => Object.fromEntries((data?.social || []).map((a) => [a.handle, a])), [data]);
  const multi = (data?.stories || []).filter((s) => s.n >= 2);
  const top = multi.slice(0, 5).find((s) => s.img) || multi[0];
  const rest = multi.filter((s) => s !== top);
  const pics = rest.filter((s) => s.img).slice(0, 8);
  const more = rest.filter((s) => !pics.includes(s)).slice(0, 14);
  const latest = (data?.latest || []).slice(0, 30);
  const posts = (data?.posts || []).slice(0, 8);
  const countries = Object.entries(data?.byCountry || {}).filter(([c]) => cname(c)).sort((a, b) => b[1].n - a[1].n).slice(0, 12);
  const working = (data?.sources || []).filter((s) => s.ok);
  const nCountries = new Set(working.map((s) => s.c)).size;
  const byKey = pulse?.instruments ? Object.fromEntries(pulse.instruments.map((i) => [i.k, i])) : {};

  return (
    <div className={`fp${inDesk ? " fp-desk" : ""}`}>
      <header className="fp-mast">
        <div className="fp-brand">
          <h1>{inDesk ? "Today" : "Ledge Desk"}</h1>
          <p>{date}{pulse?.mood ? ` · The market is ${pulse.mood.word.toLowerCase()} this ${partOfDay}, VIX ${pulse.mood.level.toFixed(1)}` : ""}</p>
        </div>
        {!inDesk && <nav className="fp-acts">
          <button className="btn pri" onClick={() => onEnter("HOME")}>Enter the desk</button>
          {signIn && <a className="btn" href="/signin">Sign in</a>}
          <button className="btn" onClick={() => onEnter("START")}>Lessons</button>
          {install}
        </nav>}
        {inDesk && <nav className="fp-acts"><button className="btn" onClick={() => onEnter("DIAL")}>Market dials</button><button className="btn" onClick={() => onEnter("TV")}>Live TV</button><button className="btn" onClick={() => onEnter("POD")}>Podcasts</button></nav>}
      </header>

      {pulse?.instruments && (
        <div className="fp-strip" role="list" aria-label="Markets, delayed">
          {STRIP.map((k) => byKey[k]).filter((i) => i && i.price != null).map((i) => (
            <button key={i.k} role="listitem" className="fp-q" onClick={() => onEnter("DIAL")}>
              <b>{i.short}</b><span>{fmtPrice(i.price, i.unit)}</span><em className={i.change > 0 ? "up" : i.change < 0 ? "dn" : ""}>{fmtChange(i.change)}</em>
            </button>
          ))}
          <span className="fp-src">Delayed, Yahoo Finance</span>
        </div>
      )}

      {!data ? <p className="fp-wait">Loading the news…</p> : data.empty || !top ? (
        <p className="fp-wait">The first world read hasn't landed yet. It runs every hour. <button className="btn" onClick={() => onEnter("HOME")}>Enter the desk</button></p>
      ) : (
        <div className="fp-grid">
          <main className="fp-main">
            <article className="fp-lead">
              <Pic src={top.img?.u} href={lead(top).u} className="fp-pic-lead" />
              <div className="fp-lead-txt">
                <h2><a href={lead(top).u} target="_blank" rel="noopener noreferrer">{top.title}</a></h2>
                <Meta st={top} src={src} />
                {top.sum && <p className="fp-sum">{top.sum.s} <small>Summarised by AI from the headlines.</small></p>}
                <ul className="fp-outlets">
                  {top.items.filter((x) => x !== lead(top)).slice(0, 4).map((x) => (
                    <li key={x.s + x.w}><b>{src[x.s]?.name}</b> <i>{cname(src[x.s]?.c)}</i> <a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a></li>
                  ))}
                </ul>
                <div className="fp-acts"><button className="fp-more" onClick={() => onStory(top.key)}>Compare all {top.n} outlets</button>{shareStory(top)}</div>
              </div>
            </article>

            <div className="fp-cards">
              {pics.map((st) => (
                <article key={st.key} className="fp-card">
                  <Pic src={st.img.u} href={lead(st).u} />
                  <h3><a href={lead(st).u} target="_blank" rel="noopener noreferrer">{st.title}</a></h3>
                  <p className="fp-by">{src[lead(st).s]?.name}</p>
                  <div className="fp-acts"><button className="fp-more" onClick={() => onStory(st.key)}><Meta st={st} src={src} /></button>{shareStory(st)}</div>
                </article>
              ))}
            </div>

            <ul className="fp-list">
              {more.map((st) => (
                <li key={st.key}>
                  <a href={lead(st).u} target="_blank" rel="noopener noreferrer">{st.title}</a>
                  <div className="fp-acts"><button className="fp-more" onClick={() => onStory(st.key)}><Meta st={st} src={src} /></button>{shareStory(st)}</div>
                </li>
              ))}
            </ul>
            <button className="btn" onClick={() => onStory(null)}>All world news, map and sources</button>
          </main>

          <aside className="fp-side">
            <section>
              <h4>Live <span>{working.length} outlets in {nCountries} countries</span></h4>
              <ul className="fp-live">
                {latest.map((x) => (
                  <li key={x.s + x.w + x.t.slice(0, 16)}>
                    <time>{hhmm(x.w)}</time>
                    <span><b>{src[x.s]?.name}</b> <i>{TYPES[src[x.s]?.type]}, {cname(src[x.s]?.c)}</i></span>
                    <a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a>
                    {shareHead(x)}
                  </li>
                ))}
              </ul>
            </section>
            {posts.length > 0 && (
              <section>
                <h4>Newsrooms on Bluesky</h4>
                <ul className="fp-live">
                  {posts.map((p) => (
                    <li key={p.u}>
                      <time>{hhmm(p.w)}</time>
                      <span><b>{acct[p.h]?.name || p.h}</b></span>
                      <a href={p.u} target="_blank" rel="noopener noreferrer">{p.t.length > 180 ? p.t.slice(0, 177) + "…" : p.t}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {countries.length > 0 && (
              <section>
                <h4>In the news</h4>
                <p className="fp-countries">{countries.map(([c, v]) => <button key={c} onClick={() => onEnter("MAP")}>{cname(c)} <span>{v.n}</span></button>)}</p>
              </section>
            )}
          </aside>
        </div>
      )}

      <footer className="fp-foot">
        <p>Headlines and pictures belong to their publishers and link to them. Source labels say who runs an outlet and where; they are not political ratings. Story summaries and the hourly market notes are drafted by AI and marked as such; lessons and reference pages are fixed and checked.</p>
        <p><a href="/about">About</a> · <a href="/info">What is on the desk</a> · <a href="/privacy">Privacy</a> · For learning, not investment advice</p>
      </footer>
    </div>
  );
}
