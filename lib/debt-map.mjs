/** A country drawn among its neighbours, as SVG paths, for the head of its debt page (server only). */
import fs from "node:fs";
import path from "node:path";
import { feature } from "topojson-client";
import { geoMercator, geoPath, geoArea, geoCentroid } from "d3-geo";

let world = null;
const ALIAS = { "DR Congo": "Dem. Rep. Congo", "Congo Republic": "Congo", "Central African Republic": "Central African Rep.", "Dominican Republic": "Dominican Rep.", "South Sudan": "S. Sudan", "Bosnia and Herzegovina": "Bosnia and Herz.", "Solomon Islands": "Solomon Is.", "North Macedonia": "Macedonia", "The Gambia": "Gambia", Eswatini: "eSwatini" };
export function drawCountry(name, w, h, box) {
  if (!world) { const t = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/geo-countries-110m.json"), "utf8")); world = feature(t, t.objects.countries).features; }
  const f = world.find((x) => x.properties.name === (ALIAS[name] || name));
  if (!f) return null;
  const p = geoPath(geoMercator().fitExtent(box, f)), c = geoCentroid(f);
  const near = world.filter((x) => x !== f && geoArea(x) < 6 && Math.hypot(...geoCentroid(x).map((v, i) => v - c[i])) < 70).map((x) => p(x)).filter(Boolean);
  return { w, h, d: p(f), near };
}
