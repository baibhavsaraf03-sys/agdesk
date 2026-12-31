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
import { fmtMove, fmtPrice, fmtStress, fmtDay, fmtWhen, moveDir } from "@/lib/pulse.mjs";
import { archiveFor } from "@/lib/archive.mjs";
import { ShareButton } from "./Share";
import EmailBox from "./EmailBox";

const shareStory = (st) => <ShareButton q={`story=${encodeURIComponent(st.key)}`} title={st.title} name="ledge-desk-story" />;
const shareHead = (x) => <ShareButton q={`h=${encodeURIComponent(x.u)}`} title={x.t} name="ledge-desk-headline" />;

const ago = (w) => {
  const m = Math.max(0, Math.round((Date.now() - w) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const hhmm = (w) => new Date(w).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const cname = (c) => COUNTRIES[c]?.[0] || "";
const STRIP = ["us10y", "us2y", "us30y", "curve", "eurusd", "gbpusd", "usdjpy", "eurgbp"];

/**
 * A story's picture. The publisher's own photograph when there is one big enough for the space (`min` pixels wide),
 * otherwise a public-domain archive photograph with its credit. Tones are set in CSS; hovering shows the original.
 */
function Photo({ st, href, i = 0, min = 0, className = "" }) {
  const [bad, setBad] = useState(!st.img?.u);
  useEffect(() => { setBad(!st.img?.u); }, [st.img?.u]);
  const a = archiveFor(st.key, i);
  return (
    <a className={`fp-pic ${bad ? "is-archive " : ""}${className}`} href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
      {bad
        ? <><img src={a.src} alt="" loading={i ? "lazy" : "eager"} decoding="async" /><span className="fp-credit">Archive: {a.credit}</span></>
        : <img src={st.img.u} alt="" loading={i ? "lazy" : "eager"} decoding="async" referrerPolicy="no-referrer"
            onLoad={(e) => { if (e.currentTarget.naturalWidth < min) setBad(true); }} onError={() => setBad(true)} />}
    </a>
  );
}

/** The outlet whose headline is the story's title, else the first. */
const lead = (st) => st.items.find((x) => x.t === st.title) || st.items[0];

function Meta({ st, src, brief }) {
  const nC = new Set(st.items.map((x) => src[x.s]?.c)).size;
  return <span className="fp-meta">{st.n} outlets, {nC} {nC > 1 ? "countries" : "country"}{brief ? "" : `, ${ago(st.last)}`}</span>;
}

export default function FrontPage({ pulse, date, onEnter, onStory, signIn, install, inDesk, tape }) {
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
  const pics = rest.filter((s) => s.img).slice(0, 9);
  const more = rest.filter((s) => !pics.includes(s)).slice(0, 14);
  const latest = (data?.latest || []).slice(0, 14);
  const posts = (data?.posts || []).slice(0, 5);
  const countries = Object.entries(data?.byCountry || {}).filter(([c]) => cname(c)).sort((a, b) => b[1].n - a[1].n).slice(0, 12);
  const working = (data?.sources || []).filter((s) => s.ok);
  const nCountries = new Set(working.map((s) => s.c)).size;
  const byKey = pulse?.instruments ? Object.fromEntries(pulse.instruments.map((i) => [i.k, i])) : {};

  // The day in one line, the figures and the ways in. It sits under the lead photograph.
  const today = (
    <section className="fp-today">
      <div className="fp-say">
        <h1>{pulse?.mood ? `Markets were ${pulse.mood.word.toLowerCase()} on ${fmtWhen(pulse.mood.at)}.` : "Today"}</h1>
        <p>{date}{pulse?.mood ? `. US Treasury stress index ${fmtStress(pulse.mood.level)}, where 0 is average` : ""}</p>
        <nav className="fp-ways">
          {!inDesk && <button className="btn pri" onClick={() => onEnter("HOME")}>Enter the desk</button>}
          {!inDesk && signIn && <a className="btn" href="/signin">Sign in</a>}
          <button className="btn" onClick={() => onEnter("DIAL")}>Market dials</button>
          <button className="btn" onClick={() => onEnter("TV")}>Live TV</button>
          <button className="btn" onClick={() => onEnter("POD")}>Podcasts</button>
          {install}
        </nav>
      </div>
      {pulse?.instruments && (
        <div className="fp-figs" role="list" aria-label="Interest rates and currencies, daily">
          {STRIP.map((k) => byKey[k]).filter((i) => i && i.price != null).map((i) => (
            <button key={i.k} role="listitem" className="fp-q" onClick={() => onEnter("DIAL")}>
              <b>{i.name}</b><span>{fmtPrice(i.price, i.unit)}</span><em className={moveDir(i) > 0 ? "up" : moveDir(i) < 0 ? "dn" : ""}>{fmtMove(i)}</em>
            </button>
          ))}
          <span className="fp-src">Daily figures: US Treasury, {fmtDay(byKey.us10y?.at)}; European Central Bank, {fmtDay(byKey.eurusd?.at)}</span>
        </div>
      )}
      {tape && <div className="fp-tape">{tape}</div>}
    </section>
  );

  return (
    <div className={`fp${inDesk ? " fp-desk" : ""}`}>
      {!data ? <><div className="fp-hero fp-blank" aria-busy="true"><p className="fp-wait">Loading the news…</p></div>{today}</> : data.empty || !top ? (
        <><p className="fp-wait">The first world read hasn't landed yet. It runs every hour.</p>{today}</>
      ) : (
        <>
        <article className="fp-hero">
          <Photo st={top} href={lead(top).u} min={560} />
          <div className="fp-over">
            <h2><a href={lead(top).u} target="_blank" rel="noopener noreferrer">{top.title}</a></h2>
            <Meta st={top} src={src} />
          </div>
        </article>
        {today}
        <EmailBox line />
        <div className="fp-grid">
          <main className="fp-main">
            <section className="fp-lead">
              {top.sum && <p className="fp-sum">{top.sum.s} <small>Summarised by AI from the headlines.</small></p>}
              <ul className="fp-outlets">
                {top.items.filter((x) => x !== lead(top)).slice(0, 4).map((x) => (
                  <li key={x.s + x.w}><a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a><b>{src[x.s]?.name}, {cname(src[x.s]?.c)}</b></li>
                ))}
              </ul>
              <div className="fp-acts"><button className="fp-more" onClick={() => onStory(top.key)}>Compare all {top.n} outlets</button>{shareStory(top)}</div>
            </section>

            <div className="fp-cards">
              {pics.map((st, i) => (
                <article key={st.key} className="fp-card">
                  <Photo st={st} href={lead(st).u} i={i + 1} min={200} />
                  <div className="fp-over">
                    <h3><a href={lead(st).u} target="_blank" rel="noopener noreferrer">{st.title}</a></h3>
                    <div className="fp-acts"><button className="fp-more" onClick={() => onStory(st.key)}><Meta st={st} src={src} brief /></button>{shareStory(st)}</div>
                  </div>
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
        </>
      )}

      <footer className="fp-foot">
        <p>Headlines and news pictures belong to their publishers and link to them; they are shown here in muted tones. Archive photographs are in the public domain. Source labels say who runs an outlet and where; they are not political ratings. Story summaries and the hourly market notes are drafted by AI and marked as such; lessons and reference pages are fixed and checked.</p>
        <p><a href="/about">About</a> · <a href="/info">What is on the desk</a> · <a href="/privacy">Privacy</a> · For learning, not investment advice</p>
      </footer>
    </div>
  );
}
