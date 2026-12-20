"use client";
/**
 * Clip-path reveal for the reading pages (20 Dec): headings and sections are unveiled left to
 * right, like ink drawn across, as they scroll into view. The pages are server-rendered and must
 * read fine with no JavaScript, so nothing is hidden until this runs (it adds `reveal-on` to
 * <html>), anything already on screen shows at once, and reduced motion turns it off.
 */
import { useEffect } from "react";

const PICK = ".doc-main h2, .doc-main section, .doc-main .doc-sec, .doc-main .doc-gloss > div, .doc-main .doc-list > li, .doc-main figure";

export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vh = () => window.innerHeight;
    let waiting = [...document.querySelectorAll(PICK)].filter((el) => el.getBoundingClientRect().top > vh() * 0.92);
    if (!waiting.length) return;
    // A fully clipped element never counts as visible to IntersectionObserver in Chrome, so
    // positions are checked on scroll instead (once a frame at most).
    waiting.forEach((el) => el.classList.add("reveal"));
    document.documentElement.classList.add("reveal-on");
    let raf = 0;
    const check = () => {
      raf = 0;
      const edge = vh() * 0.92;
      waiting = waiting.filter((el) => { if (el.getBoundingClientRect().top < edge) { el.classList.add("revealed"); return false; } return true; });
      if (!waiting.length) stop();
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    const stop = () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { stop(); cancelAnimationFrame(raf); document.documentElement.classList.remove("reveal-on"); };
  }, []);
  return null;
}
