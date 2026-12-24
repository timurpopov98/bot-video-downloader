/* Solid shapes: extruded Font Awesome icons and rounded slabs. */
import * as THREE from './vendor/three.module.min.js';
import { SVGLoader } from './vendor/SVGLoader.js';
import { ICONS } from './icons.js';

const cache = {}, PI = Math.PI;
/* outlines with repeated points make broken bevels, so drop the repeats */
function clean(shape, segments, gap) {
  const tidy = (pts) => { const out = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > gap); while (out.length > 3 && out[0].distanceTo(out[out.length - 1]) <= gap) out.pop(); return out; };
  const raw = shape.extractPoints(segments), s = new THREE.Shape(tidy(raw.shape)); s.holes = raw.holes.map((h) => new THREE.Path(tidy(h))); return s;
}
export function solid(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }

/* a solid icon, `size` units tall */
export function icon(name, size, mat, depth = 0.2, soft = 1) {
  const key = `${name}|${size}|${depth}`;
  if (!cache[key]) {
    const [w, h, d] = ICONS[name], k = 512 / size;                       // icon units per world unit
    const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${d}"/></svg>`);
    const outlines = paths.flatMap((p) => SVGLoader.createShapes(p)).map((s) => clean(s, 14, 0.6));
    const geo = new THREE.ExtrudeGeometry(outlines, { depth: depth * k * 0.72, bevelEnabled: true, bevelThickness: depth * k * 0.14, bevelSize: 11 * soft, bevelOffset: -9 * soft, bevelSegments: 5 });
    geo.rotateX(PI); geo.scale(1 / k, 1 / k, 1 / k); geo.center(); cache[key] = geo;
  }
  return solid(cache[key], mat);
}
export function slab(w, h, d, r, mat) {
  const key = `slab|${w}|${h}|${d}|${r}`, b = Math.min(0.045, d * 0.35);
  if (!cache[key]) {
    const x = w / 2 - b, y = h / 2 - b, q = Math.max(0.001, Math.min(r, x, y)), s = new THREE.Shape();
    s.absarc(x - q, -y + q, q, -PI / 2, 0); s.absarc(x - q, y - q, q, 0, PI / 2); s.absarc(-x + q, y - q, q, PI / 2, PI); s.absarc(-x + q, -y + q, q, PI, PI * 1.5);
    cache[key] = new THREE.ExtrudeGeometry(clean(s, 12, 0.0008), { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5 }).translate(0, 0, -d / 2 + b);
  }
  return solid(cache[key], mat);
}
