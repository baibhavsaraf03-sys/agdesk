"use client";
/** The two parts of the tracker that need the browser: find a country, and the hour's debt headlines. */
import { useEffect, useState } from "react";
import { browserClient, supabaseConfigured } from "@/lib/supabase-browser";
import { SOV_RE } from "@/lib/sovereign";

export function CountryFind({ list }) {
  const [q, setQ] = useState("");
  const k = q.trim().toLowerCase(), hit = k ? list.filter(([n]) => n.toLowerCase().includes(k)).sort((a, b) => b[0].toLowerCase().startsWith(k) - a[0].toLowerCase().startsWith(k)).slice(0, 8) : [];
  return (
    <form className="tk-find" role="search" onSubmit={(e) => { e.preventDefault(); if (hit[0]) location.href = `/debt/${hit[0][1]}`; }}>
      <label htmlFor="tk-q">Country</label>
      <input id="tk-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kenya, Pakistan, Ecuador" autoComplete="off" />
      {k && <ul>{hit.length ? hit.map(([n, s]) => <li key={s}><a href={`/debt/${s}`}>{n}</a></li>) : <li>No figures for that country. Rich countries don't report to the World Bank's debt statistics.</li>}</ul>}
    </form>
  );
}

// "World Bank" or "IMF" alone brings in general news, so a headline needs a debt word too.
const DEBT = /\b(debt|bonds?|eurobonds?|bondholders?|creditors?|default(s|ed)?|restructur\w*|haircut|bailout|paris club|common framework|loan)\b/i;
export function DebtNews() {
  const [d, setD] = useState(null);
  useEffect(() => { fetch("/api/wire").then((r) => r.json()).then(setD).catch(() => {}); }, []);
  const src = Object.fromEntries((d?.sources || []).map((s) => [s.id, s.name]));
  const seen = new Set(), items = [...(d?.stories || []).flatMap((s) => s.items), ...(d?.latest || [])]
    .filter((x) => SOV_RE.test(x.t) && DEBT.test(x.t) && !seen.has(x.u) && seen.add(x.u)).sort((a, b) => b.w - a.w).slice(0, 8);
  if (!items.length) return null;
  return (
    <section className="tk-sec">
      <h2>In today's news</h2>
      <ul className="tk-news">{items.map((x) => <li key={x.u}><a href={x.u} target="_blank" rel="noopener noreferrer">{x.t}</a><span>{src[x.s]}</span></li>)}</ul>
    </section>
  );
}

/** One visit per tab, counted like the desk's screens (no cookie, no identifier, not under Do Not Track). */
export function Count() {
  useEffect(() => {
    try {
      if (!supabaseConfigured || navigator.doNotTrack === "1" || window.globalPrivacyControl || navigator.webdriver || /HeadlessChrome|bot|crawl|spider|vercel/i.test(navigator.userAgent)) return;
      if (localStorage.getItem("agdesk.nocount") === "1") return;
      const seen = JSON.parse(sessionStorage.getItem("agdesk.counted") || "[]");
      if (seen.includes("FRONT")) return;
      sessionStorage.setItem("agdesk.counted", JSON.stringify([...seen, "FRONT"]));
      browserClient()?.rpc("count_visit", { p_screen: "FRONT" }).then(() => {}, () => {});
    } catch {}
  }, []);
  return null;
}
