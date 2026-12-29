"use client";

/**
 * World (WIRE): every story from a few hundred outlets in 60+ countries, the same event compared
 * outlet by outlet, a live stream, a world map of where the news is, and browsing by region and
 * country. Data from /api/wire (scripts/wire-read.mjs, hourly). Source labels say who runs an
 * outlet and where; they are not political ratings.
 */
import { useEffect, useMemo, useState } from "react";
import { TYPES, REGIONS, COUNTRIES } from "@/lib/sources.mjs";
import WireMap from "@/components/WireMap";
import { ShareButton } from "./Share";

const ago = (w) => {
  const m = Math.max(0, Math.round((Date.now() - w) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const cname = (c) => COUNTRIES[c]?.[0] || null;
const TABS = [["top", "Top stories"], ["live", "Live"], ["posts", "Posts"], ["map", "Map"], ["countries", "By country"], ["sources", "Sources"]];

function Label({ src }) {
  if (!src) return null;
  return <span className="wire-lab"><b>{src.name}</b><i>{TYPES[src.type]}</i><i>{cname(src.c)}</i></span>;
}

function PostLabel({ a }) {
  if (!a) return null;
  return <span className="wire-lab"><b>{a.name}</b><i>Bluesky</i><i>{cname(a.c)}</i></span>;
}

function Post({ p, acct, time }) {
  return (
    <li>
      {time && <time>{new Date(p.w).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>}
      <PostLabel a={acct[p.h]} />
      <a href={p.u} target="_blank" rel="noopener noreferrer">{p.t}</a>
      {p.link && p.lt && p.lt !== p.t ? <a className="wire-post-link" href={p.link} target="_blank" rel="noopener noreferrer">{p.lt}</a> : null}
      {!time && <time>{ago(p.w)}</time>}
    </li>
  );
}

function Story({ st, src, ask, open, onToggle, postsBy, acct }) {
  const regions = Object.entries(st.regions || {}).sort((a, b) => b[1] - a[1]);
  const top = regions[0];
  const lopsided = st.n >= 4 && top && top[1] / st.n >= 0.75;
  const nCountries = new Set(st.items.map((x) => src[x.s]?.c)).size;
  return (
    <article id={"st-" + st.key} className={`wire-story${open ? " open" : ""}`}>
      <button className="wire-story-head" onClick={onToggle} aria-expanded={open}>
        <h3>{st.title}</h3>
        <span className="wire-meta">{st.n} outlet{st.n > 1 ? "s" : ""} in {nCountries} countr{nCountries > 1 ? "ies" : "y"} · {ago(st.last)}
          {st.countries?.length ? <> · about {st.countries.slice(0, 3).map(([c]) => cname(c)).filter(Boolean).join(", ")}</> : null}</span>
        {st.n >= 2 && (
          <span className="wire-bar" aria-label="Outlets by region">
            {regions.map(([r, n], i) => <span key={r} className={`wb${Math.min(i, 3)}`} style={{ flexGrow: n }} title={`${REGIONS[r] || r}: ${n}`} />)}
          </span>
        )}
      </button>
      {open && (
        <div className="wire-story-body">
          {st.img && <a className="wire-pic" href={st.items.find((x) => x.i === st.img.u)?.u || st.img.a} target="_blank" rel="noopener noreferrer"><img src={st.img.u} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.parentElement.hidden = true; }} /></a>}
          {st.sum && (
            <div className="wire-sum">
              <p>{st.sum.s}</p>
              <p><b>How coverage differs.</b> {st.sum.a}</p>
              <small>Summarised by AI from the headlines below only.</small>
            </div>
          )}
          <p className="wire-regions">{regions.map(([r, n]) => `${REGIONS[r] || r} ${n}`).join(" · ")}
            {lopsided ? <em> · Mostly covered by outlets in {REGIONS[top[0]]}</em> : null}</p>
          <div className="shr-row"><ShareButton q={`story=${encodeURIComponent(st.key)}`} link={`/?story=${encodeURIComponent(st.key)}#WIRE`} name="ledge-desk-story" label="Share this story" /></div>
          <ul className="wire-items">
            {st.items.map((x) => (
              <li key={x.s + x.w}>
                <Label src={src[x.s]} />
                <a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a>
                <time>{ago(x.w)}</time>
              </li>
            ))}
          </ul>
          {st.posts?.length ? (
            <>
              <p className="wire-regions">On Bluesky</p>
              <ul className="wire-items">{st.posts.map((u) => postsBy[u]).filter(Boolean).slice(0, 8).map((p) => <Post key={p.u} p={p} acct={acct} />)}</ul>
            </>
          ) : null}
          {ask && <button className="btn" onClick={() => ask(`How are outlets around the world covering this story? Headlines, with each outlet's type and country:\n${st.items.slice(0, 15).map((x) => `- ${src[x.s]?.name} (${TYPES[src[x.s]?.type]}, ${cname(src[x.s]?.c)}): ${x.t}`).join("\n")}\nIn plain English: what do they agree on, where do they differ, and what is missing? Use only these headlines; say what cannot be known from them.`, `Compare coverage: ${st.title.slice(0, 60)}`)}>Ask the analyst to compare the coverage</button>}
        </div>
      )}
    </article>
  );
}

export default function Wire({ ask, initialTab, focus }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(initialTab || "top");
  const [region, setRegion] = useState("all");
  const [openKey, setOpenKey] = useState(null);
  const [country, setCountry] = useState(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/wire").then((r) => r.json()).then((j) => live && setData(j)).catch(() => live && setData({ empty: true }));
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => { live = false; clearInterval(id); };
  }, []);
  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  useEffect(() => {
    if (!focus || !data?.stories) return;
    setTab("top"); setOpenKey(focus);
    setTimeout(() => document.getElementById("st-" + focus)?.scrollIntoView({ block: "start" }), 60);
  }, [focus, data]);

  const src = useMemo(() => Object.fromEntries((data?.sources || []).map((s) => [s.id, s])), [data]);
  const acct = useMemo(() => Object.fromEntries((data?.social || []).map((a) => [a.handle, a])), [data]);
  const postsBy = useMemo(() => Object.fromEntries((data?.posts || []).map((p) => [p.u, p])), [data]);
  const working = (data?.sources || []).filter((s) => s.ok);
  const nCountries = new Set(working.map((s) => s.c)).size;

  const inRegion = (st) => region === "all" || st.items.some((x) => COUNTRIES[src[x.s]?.c]?.[1] === region) || (st.countries || []).some(([c]) => COUNTRIES[c]?.[1] === region);
  const match = (t) => !q || t.toLowerCase().includes(q.toLowerCase());
  const stories = (data?.stories || []).filter((st) => inRegion(st) && (match(st.title) || st.items.some((x) => match(x.t))));
  const latest = (data?.latest || []).filter((x) => (region === "all" || COUNTRIES[src[x.s]?.c]?.[1] === region) && match(x.t));

  const posts = (data?.posts || []).filter((p) => (region === "all" || COUNTRIES[acct[p.h]?.c]?.[1] === region) && match(p.t + " " + (p.lt || "")));

  if (!data) return <p className="prose dim">Loading the world wire…</p>;
  if (data.empty) return <p className="pos-note">The first world read hasn't landed yet. It runs every hour; check back shortly.</p>;

  const countryList = Object.entries(data.byCountry || {}).filter(([c]) => cname(c)).sort((a, b) => b[1].n - a[1].n);
  const pickCountry = (c) => { setCountry(c); setTab("countries"); };
  const cStories = country ? (data.byCountry?.[country]?.top || []).map((i) => data.stories[i]).filter(Boolean) : [];
  const cLocal = country ? (data.latest || []).filter((x) => src[x.s]?.c === country).slice(0, 25) : [];

  return (
    <div className="wire">
      <p className="wire-head">{working.length} sources in {nCountries} countries · {data.stories?.length || 0} stories · updated {new Date(data.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
      <div className="tabs">
        {TABS.map(([k, t]) => <button key={k} className="tab" aria-current={tab === k} onClick={() => setTab(k)}>{t}</button>)}
      </div>

      {(tab === "top" || tab === "live" || tab === "posts") && (
        <div className="wire-filters">
          <input className="wire-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headlines" aria-label="Search headlines" />
          <div className="wire-chips">
            <button className={`btn${region === "all" ? " on" : ""}`} onClick={() => setRegion("all")}>Everywhere</button>
            {Object.entries(REGIONS).map(([k, t]) => <button key={k} className={`btn${region === k ? " on" : ""}`} onClick={() => setRegion(k)}>{t}</button>)}
          </div>
        </div>
      )}

      {tab === "top" && (
        <div className="wire-stories">
          {stories.filter((s) => s.n >= 2).slice(0, 60).map((st) => (
            <Story key={st.key} st={st} src={src} ask={ask} postsBy={postsBy} acct={acct} open={openKey === st.key} onToggle={() => setOpenKey(openKey === st.key ? null : st.key)} />
          ))}
          {!stories.some((s) => s.n >= 2) && <p className="prose dim">No story picked up by more than one outlet matches.</p>}
        </div>
      )}

      {tab === "live" && (
        <ul className="wire-live">
          {latest.slice(0, 200).map((x) => (
            <li key={x.s + x.w + x.t.slice(0, 20)}>
              <time>{new Date(x.w).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
              <Label src={src[x.s]} />
              <a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a>
              <ShareButton q={`h=${encodeURIComponent(x.u)}`} link="/#WIRE" name="ledge-desk-headline" />
            </li>
          ))}
        </ul>
      )}

      {tab === "posts" && (
        <>
          <p className="prose dim">Posts from newsrooms' own Bluesky accounts. Every account here is verified by its publisher's web domain (the handle is the domain itself). X/Twitter is not included: it charges for access and forbids collecting posts.</p>
          {posts.length ? <ul className="wire-live">{posts.slice(0, 200).map((p) => <Post key={p.u} p={p} acct={acct} time />)}</ul>
            : <p className="prose dim">{data.posts ? "No posts match." : "The first Bluesky read lands with the next hourly run."}</p>}
        </>
      )}

      {tab === "map" && <WireMap byCountry={data.byCountry || {}} stories={data.stories || []} onPick={pickCountry} />}

      {tab === "countries" && (
        <div className="wire-cty">
          <ol className="wire-cty-list">
            {countryList.map(([c, v]) => (
              <li key={c}><button className={country === c ? "on" : ""} onClick={() => setCountry(c)}><span>{cname(c)}</span><b>{v.n}</b></button></li>
            ))}
          </ol>
          <div className="wire-cty-main">
            {!country && <p className="prose dim">Pick a country to see the stories about it and what its own outlets are reporting. Numbers are headlines in the last 36 hours that name the country.</p>}
            {country && (
              <>
                <h3 className="wire-cty-h">{cname(country)}</h3>
                <h4>Stories about {cname(country)}</h4>
                {cStories.length ? cStories.map((st) => <Story key={st.key} st={st} src={src} ask={ask} postsBy={postsBy} acct={acct} open={openKey === st.key} onToggle={() => setOpenKey(openKey === st.key ? null : st.key)} />) : <p className="prose dim">No multi-outlet story names it right now.</p>}
                <h4>From outlets in {cname(country)}</h4>
                {cLocal.length ? (
                  <ul className="wire-live">{cLocal.map((x) => <li key={x.s + x.w}><time>{ago(x.w)}</time><Label src={src[x.s]} /><a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a></li>)}</ul>
                ) : <p className="prose dim">No working source from here yet.</p>}
              </>
            )}
          </div>
        </div>
      )}

      {tab === "sources" && (
        <div className="wire-srcs">
          <p className="prose dim">Labels say who runs each outlet and where it is based: news agency, public broadcaster, state-controlled media, newspaper, broadcaster, financial press, online outlet or official body. They are not political ratings. Every headline links to the publisher.</p>
          {Object.entries(REGIONS).map(([r, rt]) => {
            const list = (data.sources || []).filter((s) => COUNTRIES[s.c]?.[1] === r).sort((a, b) => cname(a.c).localeCompare(cname(b.c)) || a.name.localeCompare(b.name));
            if (!list.length) return null;
            return (
              <section key={r}>
                <h4>{rt} <span>{list.filter((s) => s.ok).length} of {list.length} answering</span></h4>
                <ul>{list.map((s) => <li key={s.id} className={s.ok ? "" : "off"}><b>{s.name}</b><i>{TYPES[s.type]}</i><i>{cname(s.c)}</i><span>{s.ok ? `${s.n} headlines` : "not answering"}</span></li>)}</ul>
              </section>
            );
          })}
          {data.social?.length ? (
            <section>
              <h4>Bluesky accounts <span>{data.social.filter((a) => a.ok).length} of {data.social.length} answering</span></h4>
              <ul>{[...data.social].sort((a, b) => a.name.localeCompare(b.name)).map((a) => <li key={a.handle} className={a.ok ? "" : "off"}><b>{a.name}</b><i>@{a.handle}</i><i>{cname(a.c)}</i><span>{a.ok ? `${a.n} posts` : "not found"}</span></li>)}</ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
