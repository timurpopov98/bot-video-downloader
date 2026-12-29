/* Small tools shared by the 3D pictures: timing, materials, simple parts. */
import * as THREE from './vendor/three.module.min.js';
import { solid } from './shapes.js';
import { createBot } from './bot.js';
import { t } from './words.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const seg = (t, a, b) => ease((t - a) / (b - a));
export const spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13);   // overshoots, then settles
export const pop = (t, a, b, len = 0.7) => spring((t - a) / len) * (1 - seg(t, b, b + 0.3));          // in at a, out at b
export const mix = (a, b, t) => a + (b - a) * t;
export const PI = Math.PI;

/* ---- materials and shapes ---- */
export const plastic = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...more });
export const M = {
  white: plastic(0xf6f3f8), ink: plastic(0x1d1220), orange: plastic(0xff6b1a), amber: plastic(0xffc046),
  rose: plastic(0xe2476b), plum: plastic(0x6a2f9e), grey: plastic(0x75697b), peach: plastic(0xffa36b),
};
export const ball = (r, mat) => solid(new THREE.SphereGeometry(r, 32, 24), mat);
export const at = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };
export const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
export const show = (o, s) => { o.visible = s > 0.004; o.scale.setScalar(Math.max(0.001, s)); };
/* flat printing on a slab */
export function print(w, h, draw, res = 260) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res;
  const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.55 }));
  m.receiveShadow = true;
  m.redraw = (...a) => { g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); map.needsUpdate = true; };
  m.redraw(); return m;
}
export const words = (text, color, weight = 600) => (g, w, h) => {
  text = t(text);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * 0.62;
  do { g.font = `${weight} ${s}px Unbounded, system-ui, sans-serif`; s -= 2; } while (g.measureText(text).width > w * 0.96 && s > 8);
  g.fillText(text, w / 2, h * 0.53);
};

/* the mascot as an actor in a scene. cues: [[second, act], ...] within a loop of `length` seconds */
export function actor(scale, cues = [], length = 8) {
  const bot = createBot(), root = new THREE.Group(); root.add(bot.root); bot.root.scale.setScalar(scale);
  bot.root.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  let before = 1e9, done = new Set();
  return {
    root, bot,
    frame(t, { dt, still }, { x = 0, y = 0, yaw = 0, speed = 0 } = {}) {
      const p = t % length; if (p < before) done = new Set(); before = p;
      if (!still) cues.forEach(([at, act], i) => { if (p >= at && !done.has(i)) { done.add(i); if (p - at < 0.4) bot.play(act, t); } });
      bot.update(t, dt || 0.016, { look: { x, y }, speed, yaw, still });
    },
  };
}
