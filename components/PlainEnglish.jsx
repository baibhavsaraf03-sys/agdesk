"use client";

/**
 * Plain English everywhere (27 Dec, owner: "the plain english button isn't working properly"). Before,
 * only text drawn through `Prose` in app/page.jsx could explain its jargon, so most screens (Home, World
 * news, live headlines, AI notes) did nothing when the button was on. This layer works on any screen:
 *
 * - It marks glossary terms with the CSS Custom Highlight API: ranges over the page's text, so React's
 *   own DOM is never touched (changing nodes React owns would break the page). Browsers without the API
 *   still get the click lookup below, just without the underline.
 * - A click on a marked word opens a small card with the definition; Escape, a second click or a click
 *   elsewhere closes it. Headlines are links, so a marked word inside one shows its definition instead of
 *   opening the article (only while Plain English is on); the rest of the headline still opens it.
 * - New text (hourly reads, live headlines) is picked up as it arrives, at most every half second.
 */
import { useEffect, useRef, useState } from "react";
import { EXTRA_TERMS, AMBIGUOUS } from "@/lib/plain-terms";

const SKIP = "input, textarea, select, code, pre, script, style, [contenteditable], .term, .termdef, .pe-card, svg, .tv, .fp-strip, .tbtn, .mini";

export default function PlainEnglish({ on, rootRef, glossary }) {
  const [card, setCard] = useState(null);
  const ranges = useRef([]);
  const map = useRef(null);
  const re = useRef(null);
  if (!map.current) {
    // The futures glossary minus everyday words ("long", "short", "contract"...), plus general market terms.
    const terms = [...glossary.filter(([t]) => !AMBIGUOUS.has(t.toLowerCase())), ...EXTRA_TERMS];
    map.current = new Map(terms.map(([t, d]) => [t.toLowerCase(), [t, d]]));
    re.current = new RegExp(
      "\\b(" + [...map.current.values()].map(([t]) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|") + ")\\b",
      "gi"
    );
  }

  // Find the terms and mark them.
  useEffect(() => {
    const hl = typeof CSS !== "undefined" && CSS.highlights && typeof Highlight !== "undefined";
    const clear = () => { ranges.current = []; if (hl) CSS.highlights.delete("pe-term"); };
    if (!on) { clear(); setCard(null); return; }
    let timer = null;
    const scan = () => {
      // Looked up each time: the desk's wrapper can be replaced when the screen changes.
      const root = (rootRef?.current && rootRef.current.isConnected && rootRef.current) || document.querySelector(".wrap") || document.body;
      const found = [];
      const seen = new WeakMap(); // block element -> terms already marked in it (first use only, like Prose)
      // No filter function: Chrome stopped a filtered walk after a rejected node in testing.
      const walker = document.createTreeWalker(root, NodeFilter.FILTER_SHOW_TEXT);
      const ok = (n) => n.nodeValue && n.nodeValue.length >= 3 && n.parentElement && !n.parentElement.closest(SKIP);
      for (let n = walker.nextNode(); n && found.length < 3000; n = walker.nextNode()) {
        if (!ok(n)) continue;
        re.current.lastIndex = 0;
        let m;
        const block = n.parentElement.closest("p, li, h1, h2, h3, h4, td, dd, blockquote, figcaption, article, section, div") || root;
        let used = seen.get(block);
        if (!used) { used = new Set(); seen.set(block, used); }
        while ((m = re.current.exec(n.nodeValue))) {
          if (used.has(m[1].toLowerCase())) continue;
          const canon = map.current.get(m[1].toLowerCase())?.[0] || "";
          if (/^[A-Z]{2,}$|^Fed$/.test(canon) && m[1] !== canon) continue; // "Fed" and acronyms only as written
          used.add(m[1].toLowerCase());
          const r = document.createRange();
          r.setStart(n, m.index);
          r.setEnd(n, m.index + m[1].length);
          r.peKey = m[1].toLowerCase();
          found.push(r);
        }
      }
      ranges.current = found;
      if (hl) CSS.highlights.set("pe-term", new Highlight(...found));
    };
    scan();
    const mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 500); });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); clearTimeout(timer); clear(); };
  }, [on, rootRef]);

  // Click on a marked word: show its definition.
  useEffect(() => {
    if (!on) return;
    const onClick = (e) => {
      if (e.target.closest?.(".pe-card")) return;
      if (e.target.closest?.(SKIP)) return;
      let node = null, off = 0;
      if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(e.clientX, e.clientY); if (p) { node = p.offsetNode; off = p.offset; } }
      else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(e.clientX, e.clientY); if (r) { node = r.startContainer; off = r.startOffset; } }
      const hit = node && ranges.current.find((r) => r.startContainer === node && off >= r.startOffset && off <= r.endOffset);
      if (!hit) { setCard(null); return; }
      e.preventDefault(); e.stopPropagation(); // a term inside a headline link: explain it, don't navigate
      const box = hit.getBoundingClientRect();
      const [term, def] = map.current.get(hit.peKey) || [];
      if (!def) return;
      setCard((c) => (c && c.term === term && Math.abs(c.y - box.bottom) < 2 ? null : {
        term, def,
        x: Math.max(8, Math.min(box.left, window.innerWidth - 340)),
        y: box.bottom + 6,
        up: box.bottom + 200 > window.innerHeight ? window.innerHeight - box.top + 6 : null
      }));
    };
    const onKey = (e) => { if (e.key === "Escape") setCard(null); };
    const onScroll = () => setCard(null);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { document.removeEventListener("click", onClick, true); document.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll); };
  }, [on]);

  // The ::highlight() rule is added here because the build's CSS tool can't parse it in globals.css.
  const mark = on ? <style>{`::highlight(pe-term){text-decoration:underline dotted;text-decoration-color:var(--gilt);text-decoration-thickness:1.5px;text-underline-offset:3px;background-color:color-mix(in srgb,var(--gilt) 14%,transparent)}`}</style> : null;
  if (!on || !card) return mark;
  // Position comes from the clicked word, so it is set as CSS variables (data-driven, like the bar widths).
  const pos = card.up != null ? { "--pe-x": `${card.x}px`, "--pe-b": `${card.up}px` } : { "--pe-x": `${card.x}px`, "--pe-y": `${card.y}px` };
  return (
    <>{mark}<div className={`pe-card${card.up != null ? " up" : ""}`} role="dialog" aria-label={`${card.term}: definition`} style={pos}>
      <b>{card.term}</b>
      <p>{card.def}</p>
      <button type="button" className="pe-x" onClick={() => setCard(null)}>Close</button>
    </div></>
  );
}
