"use client";
/**
 * The door's engraving (20 Dec, owner's pick from "website effects that don't feel like AI slop":
 * the liquid cursor reveal). Under the calling card sits a banknote-style guilloché engraving in
 * the gilt colour. It is hidden until the pointer (or a finger) moves over the door; wherever it
 * passes, a soft pool of the engraving shows through and then fades, like ink drying.
 *
 * Drawn once per size into an offscreen canvas; a second canvas holds the fading mask. The loop
 * only runs while something is still visible, so an idle door costs nothing. With reduced motion
 * the engraving is shown faintly and still, with no trail.
 */
import { useEffect, useRef } from "react";

function drawEngraving(ctx, w, h, colour) {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.55;
  ctx.globalAlpha = 0.6;
  const cx = w / 2, cy = h / 2;
  // A banknote's central medallion: woven bands, each many fine lines of the same wave, each
  // line a little out of phase with the last, so they cross and form the guilloché lattice.
  const R = Math.min(w, h) * 0.46;
  for (let band = 0; band < 4; band++) {
    const base = R * (0.42 + band * 0.17), amp = base * 0.045, lobes = 40 + band * 16, lines = 14;
    for (let k = 0; k < lines; k++) {
      const off = (k / lines) * ((Math.PI * 2) / lobes);
      ctx.beginPath();
      for (let i = 0; i <= 1440; i++) {
        const t = (i / 1440) * Math.PI * 2;
        const r = base + amp * Math.sin(lobes * (t + off)) + (k - lines / 2) * 0.7;
        const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t) * 0.82;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  }
  // Wavy bands across the full width, top and bottom, like the border of a note.
  [0.12, 0.88].forEach((fy) => {
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * fy + Math.sin(x / 26 + k * 0.35) * 10 + (k - 4) * 2.2;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
}

export default function DoorEngraving() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const host = canvas.parentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const ctx = canvas.getContext("2d");
    const pattern = document.createElement("canvas"), pctx = pattern.getContext("2d");
    const mask = document.createElement("canvas"), mctx = mask.getContext("2d");
    let w = 0, h = 0, raf = 0, lastMove = 0, last = null, phase = 0;
    const pending = [];

    const colour = () => getComputedStyle(document.documentElement).getPropertyValue("--gilt").trim() || "#c2a66b";

    function size() {
      const r = host.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
      [canvas, pattern, mask].forEach((c) => { c.width = w * dpr; c.height = h * dpr; });
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      [ctx, pctx, mctx].forEach((c) => c.setTransform(dpr, 0, 0, dpr, 0, 0));
      drawEngraving(pctx, w, h, colour());
      paint();
    }

    function paint() {
      ctx.clearRect(0, 0, w, h);
      if (still.matches) {
        ctx.globalAlpha = 0.16; ctx.drawImage(pattern, 0, 0, w, h); ctx.globalAlpha = 1;
        return;
      }
      ctx.drawImage(pattern, 0, 0, w, h);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(mask, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    }

    function blob(x, y) {
      const r = 120 * (1 + 0.14 * Math.sin(phase * 3.1 + x * 0.02));
      const g = mctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.6, "rgba(0,0,0,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g; mctx.beginPath(); mctx.arc(x, y, r, 0, Math.PI * 2); mctx.fill();
    }

    function tick(now) {
      phase = now / 1000;
      // Fade what is there, like ink drying, then lay down the new trail.
      mctx.globalCompositeOperation = "destination-out";
      mctx.fillStyle = "rgba(0,0,0,0.035)"; mctx.fillRect(0, 0, w, h);
      mctx.globalCompositeOperation = "source-over";
      while (pending.length) { const [x, y] = pending.shift(); blob(x, y); }
      paint();
      raf = now - lastMove < 4000 ? requestAnimationFrame(tick) : 0;
    }

    function move(e) {
      if (still.matches) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > w || y > h) return;
      // Fill in between fast moves so the trail is a stream, not dots.
      if (last) { const dx = x - last[0], dy = y - last[1], n = Math.min(12, Math.floor(Math.hypot(dx, dy) / 14));
        for (let i = 1; i <= n; i++) pending.push([last[0] + (dx * i) / (n + 1), last[1] + (dy * i) / (n + 1)]); }
      pending.push([x, y]); last = [x, y]; lastMove = performance.now();
      if (!raf) raf = requestAnimationFrame(tick);
    }
    const leave = () => { last = null; };

    size();
    const ro = new ResizeObserver(size); ro.observe(host);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    const onStill = () => { mctx.clearRect(0, 0, w, h); paint(); };
    still.addEventListener?.("change", onStill);
    // The theme switch changes --gilt: redraw the engraving in the new colour.
    const mo = new MutationObserver(() => { drawEngraving(pctx, w, h, colour()); paint(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave);
      still.removeEventListener?.("change", onStill);
    };
  }, []);

  return <canvas ref={ref} className="door-engraving" aria-hidden="true" />;
}
