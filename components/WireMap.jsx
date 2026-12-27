"use client";

/**
 * World news map for WIRE: each country shaded by how many headlines named it in the last 36 hours
 * (one hue, light to dark, five steps), with its count and top story on hover, and a tap that opens
 * the country. The By country tab is the same data as a list. Shapes: world-atlas 110m (Natural
 * Earth), served from /public, projected with d3-geo.
 */
import { useEffect, useMemo, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { COUNTRIES } from "@/lib/sources.mjs";

const W = 960, H = 500;
let cache = null;

export default function WireMap({ byCountry, stories, onPick }) {
  const [shapes, setShapes] = useState(cache);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    if (cache) return;
    fetch("/geo-countries-110m.json").then((r) => r.json()).then((topo) => {
      cache = feature(topo, topo.objects.countries).features.filter((f) => f.properties.name !== "Antarctica");
      setShapes(cache);
    }).catch(() => setShapes([]));
  }, []);

  const path = useMemo(() => {
    if (!shapes?.length) return null;
    const proj = geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], { type: "FeatureCollection", features: shapes });
    return geoPath(proj);
  }, [shapes]);

  // Five steps on a square-root scale, so one huge story does not leave everything else blank.
  const max = Math.max(1, ...Object.values(byCountry).map((v) => v.n));
  const step = (n) => (!n ? 0 : Math.min(5, 1 + Math.floor(Math.sqrt(n / max) * 4.999)));
  const bounds = [1, 2, 3, 4, 5].map((k) => Math.floor(max * ((k - 1) / 5) ** 2) + 1).map((b, k, a) => (k && b <= a[k - 1] ? null : b));

  if (!shapes) return <p className="prose dim">Drawing the map…</p>;
  if (!path) return <p className="pos-note">The map could not be loaded. The By country tab has the same figures.</p>;

  const h = hover && byCountry[hover.id];
  const top = h?.top?.[0] != null ? stories[h.top[0]] : null;

  return (
    <div className="wmap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="World map shaded by how many headlines name each country">
        {shapes.map((f) => {
          const id = f.id, n = byCountry[id]?.n || 0;
          return (
            <path key={id || f.properties.name} d={path(f)} className={`wm${step(n)}${hover?.id === id ? " hov" : ""}`}
              onMouseEnter={() => setHover({ id, name: f.properties.name })} onMouseLeave={() => setHover(null)}
              onClick={() => n && onPick(id)} />
          );
        })}
        {/* Circles sized by count, so small countries in the news (Israel, Lebanon, Gaza) still show. */}
        {shapes.map((f) => {
          const n = byCountry[f.id]?.n || 0;
          if (!n) return null;
          const [x, y] = path.centroid(f);
          if (!isFinite(x)) return null;
          const r = 3 + Math.sqrt(n / max) * 19;
          return <circle key={"c" + f.id} cx={x} cy={y} r={r} className={`wbub${hover?.id === f.id ? " hov" : ""}`}
            onMouseEnter={() => setHover({ id: f.id, name: f.properties.name })} onMouseLeave={() => setHover(null)} onClick={() => onPick(f.id)} />;
        })}
      </svg>
      <div className="wmap-tip" aria-live="polite">
        {hover ? (
          <>
            <b>{COUNTRIES[hover.id]?.[0] || hover.name}</b> {h ? `${h.n} headline${h.n > 1 ? "s" : ""}` : "no headlines"}
            {top ? <span>Top story: {top.title}</span> : null}
          </>
        ) : <span>Hover a country for its count; tap one to read its stories.</span>}
      </div>
      <div className="wmap-legend" aria-hidden="true">
        <span>Headlines naming the country, last 36 hours</span>
        <i className="wm0" /><em>0</em>
        {bounds.map((b, k) => b == null ? null : <span key={k} className="wmap-step"><i className={`wm${k + 1}`} /><em>{b}+</em></span>)}
        <span className="wmap-step"><i className="wbub-key" /><em>circle size: headlines</em></span>
      </div>
    </div>
  );
}
