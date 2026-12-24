/* The moving 3D pictures inside the cards. Each Font Awesome icon is extruded
   into a solid shape, lit, and given a shadow on the card behind it.
   One small WebGL renderer draws every visible picture in turn and copies it
   into that card's own canvas, so pictures scroll exactly with their cards. */
import * as THREE from './vendor/three.module.min.js';
import { icon, slab, solid } from './shapes.js';
import { studioEnvironment } from './bot.js';
import { drawFilm } from './film.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13);   // overshoots, then settles
const pop = (t, a, b, len = 0.7) => spring((t - a) / len) * (1 - seg(t, b, b + 0.3));          // in at a, out at b
const mix = (a, b, t) => a + (b - a) * t;
const PI = Math.PI;

/* ---- materials and shapes ---- */
const plastic = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...more });
const M = {
  white: plastic(0xf6f3f8), ink: plastic(0x1d1220), orange: plastic(0xff6b1a), amber: plastic(0xffc046),
  rose: plastic(0xe2476b), plum: plastic(0x6a2f9e), grey: plastic(0x75697b), peach: plastic(0xffa36b),
};
const ball = (r, mat) => solid(new THREE.SphereGeometry(r, 32, 24), mat);
const at = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const show = (o, s) => { o.visible = s > 0.004; o.scale.setScalar(Math.max(0.001, s)); };
/* flat printing on a slab */
function print(w, h, draw, res = 260) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res;
  const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.55 }));
  m.receiveShadow = true;
  m.redraw = (...a) => { g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); map.needsUpdate = true; };
  m.redraw(); return m;
}
const words = (text, color, weight = 600) => (g, w, h) => {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * 0.62;
  do { g.font = `${weight} ${s}px Unbounded, system-ui, sans-serif`; s -= 2; } while (g.measureText(text).width > w * 0.96 && s > 8);
  g.fillText(text, w / 2, h * 0.53);
};

/* ---- the pictures ----
   Each returns { root, need: [w, h] the space it fills, pose: the second shown when motion is off,
   frame(t, api), and maybe layout(width, height) }. */
const SCENES = {
  /* a server's file name flips over to the page's title */
  names() {
    const file = icon('file-video', 1.55, M.white, 0.3), tag = icon('tag', 0.8, M.amber, 0.2), top = at(slab(3.7, 0.86, 0.1, 0.24, M.ink), 0, 0, 0.05), back = at(slab(3.7, 0.86, 0.1, 0.24, M.white), 0, 0, -0.05);
    const a = at(print(3.4, 0.5, words('a7f3c9e1_v4.m3u8', '#a99cb0', 600)), 0, 0, 0.106), b = at(print(3.4, 0.5, words('Paper crane at dusk', '#1d1220', 700)), 0, 0, -0.106);
    b.rotation.x = PI;
    const plate = group(top, back, a, b), left = group(file), root = group(left, plate, tag);
    let wide = true;
    return {
      root, need: [6, 2.3], pose: 3,
      layout(w, h) {
        wide = w / h > 2.1; this.need = wide ? [6.3, 2.5] : [4.1, 3.1];
        at(left, wide ? -2.1 : -0.35, wide ? 0 : 0.65); at(plate, wide ? 0.92 : 0, wide ? -0.05 : -0.85); at(tag, wide ? 2.35 : 0.95, wide ? 0.74 : 0.7, 0.3);
      },
      frame(t) {
        const p = t % 6, f = seg(p, 1.2, 1.9) + seg(p, 5.3, 6);
        plate.rotation.x = f * PI; plate.position.z = Math.sin((f % 1) * PI) * 0.55; plate.rotation.z = Math.sin(t * 0.9) * 0.02;
        const hop = Math.sin(seg(p, 1.1, 1.8) * PI);
        file.position.y = hop * 0.28 + Math.sin(t * 1.4) * 0.04; file.rotation.y = -0.35 + Math.sin(t * 0.8) * 0.22 + seg(p, 1.1, 2) * PI * 2;
        show(tag, pop(p, 1.8, 5.1)); tag.rotation.set(0.1, 0.3, 0.12 + Math.sin(t * 3.2) * 0.16);
      },
    };
  },
  /* a camera on air */
  live() {
    const cam = icon('video', 1.75, M.white, 0.42), red = plastic(0xff3b1f, { emissive: 0xff2a0a, emissiveIntensity: 0.6 }), dot = ball(0.17, red);
    const rings = [0, 1, 2].map(() => solid(new THREE.TorusGeometry(0.5, 0.045, 14, 60, PI * 0.62), plastic(0xffc046, { transparent: true })));
    rings.forEach((r) => { r.castShadow = false; }); const root = group(cam, dot, ...rings); let on = 1;
    return {
      root, need: [4.6, 2.75], pose: 0.8,
      frame(t, { flag, dt }) {
        on += ((flag() ? 1 : 0) - on) * Math.min(1, dt * 6);
        cam.position.set(-0.55, Math.sin(t * 1.5) * 0.05 * on - (1 - on) * 0.14, 0); cam.rotation.set(0.08, -0.5 + Math.sin(t * 0.7) * 0.16 * on, (1 - on) * -0.16);
        at(dot, -1.15, 0.98 + cam.position.y, 0.24); red.emissiveIntensity = on * (0.45 + 0.75 * (Math.sin(t * 5.2) > 0 ? 1 : 0)); dot.scale.setScalar(1 + on * 0.12 * Math.sin(t * 5.2)); red.color.set(on > 0.5 ? 0xff3b1f : 0x75697b);
        rings.forEach((r, i) => { const p = (t * 0.55 + i / 3) % 1; at(r, 0.62 + p * 0.35, 0, 0.1); r.rotation.set(0, -0.35, -PI * 0.31); r.scale.setScalar(0.4 + p * 1.35); r.material.opacity = Math.sin(p * PI) * on; r.visible = on > 0.02; });
      },
    };
  },
  /* four columns, tall as their megabytes; a play button hops over them */
  ladder() {
    const MB = [214, 118, 71, 38], mats = [0xffd49a, 0xffd49a, 0xffd49a, 0xffd49a].map((c) => plastic(c)), H = MB.map((m) => m / 214 * 1.75), cols = MB.map((_, i) => slab(0.78, H[i], 0.62, 0.12, mats[i]));
    const play = icon('circle-play', 0.62, M.ink, 0.2), root = group(...cols, play), hot = new THREE.Color(0xff6b1a), cool = new THREE.Color(0xffcf8f), heat = [0, 0, 0, 0], path = [0, 1, 2, 3, 2, 1]; let step = 0.96, base = -1.15;
    return {
      root, need: [3.9, 2.75], pose: 0,
      layout(w, h, W, vh) { step = W / 4; base = -vh / 2 + 0.02; cols.forEach((c, i) => { c.position.x = (i - 1.5) * step; }); },
      frame(t, { dt, still }) {
        const u = t / 1.25, n = Math.floor(u), a = path[n % 6], b = path[(n + 1) % 6], p = clamp((u % 1 - 0.42) / 0.58), squash = Math.exp(-(u % 1) * 9) * Math.cos((u % 1) * 26) * 0.09;
        const top = (i) => base + H[i] + 0.36;
        play.position.set((mix(a, b, ease(p)) - 1.5) * step, mix(top(a), top(b), p) + Math.sin(p * PI) * 0.42 - squash * 0.9, 0.05);
        play.rotation.set(0, 0, p * -PI * 2 * Math.sign(b - a)); play.scale.set(1 + squash, 1 - squash, 1);
        cols.forEach((c, i) => {
          const now = p < 0.05 && a === i ? 1 : 0; heat[i] = still ? now : heat[i] + (now - heat[i]) * Math.min(1, dt * 9); mats[i].color.lerpColors(cool, hot, heat[i]);
          const s = 1 - (a === i ? squash : 0); c.scale.y = s; c.position.y = base + H[i] * s / 2; c.rotation.y = 0.32;
        });
      },
    };
  },
  /* the sound slides under the picture and locks on */
  sound() {
    let clock = 2.6; const film = print(2.72, 1.32, (g, w, h) => { g.beginPath(); g.roundRect(0, 0, w, h, h * 0.09); g.clip(); drawFilm(g, w, h, clock); }, 170); film.material.transparent = true;
    const picture = group(slab(2.9, 1.5, 0.16, 0.16, M.white), at(film, 0, 0, 0.082)), bars = Array.from({ length: 15 }, () => solid(new THREE.CapsuleGeometry(0.052, 0.2, 6, 12), M.amber));
    const track = group(slab(2.9, 0.62, 0.16, 0.16, M.ink), ...bars), loud = icon('volume-high', 1.05, M.amber, 0.24), mute = icon('volume-xmark', 1.05, M.grey, 0.24), root = group(picture, track, loud, mute);
    let wide = true;
    return {
      root, need: [5.8, 2.55], pose: 3.4,
      layout(w, h) { wide = w / h > 1.75; this.need = wide ? [5.8, 2.55] : [4.5, 2.6]; },
      frame(t, { dt, still }) {
        const p = t % 7, j = spring((p - 1.3) / 0.8) * (1 - seg(p, 6.4, 7)), x = wide ? -0.85 : -0.55, sx = wide ? 1.85 : 1.55, s = wide ? 1 : 0.72;
        at(picture, x - (1 - j) * 0.12, 0.36 + (1 - j) * 0.06); picture.rotation.set(0, -0.12 + Math.sin(t * 0.6) * 0.05, (1 - j) * 0.05);
        at(track, x + (1 - j) * 1.05, -0.76 - (1 - j) * 0.13, (1 - j) * 0.3); track.rotation.set(0, picture.rotation.y, (1 - j) * -0.12);
        const live = clamp(j);
        bars.forEach((b, i) => { const v = Math.abs(Math.sin(t * 5.1 + i * 1.7) * Math.sin(t * 2.3 + i * 0.6)); at(b, (i - 7) * 0.178, 0, 0.1); b.scale.y = mix(0.42, 0.5 + v * 1.05, live); });
        const on = spring((p - 1.5) / 0.8) * (1 - seg(p, 6.3, 6.6)), off = (1 - seg(p, 1.3, 1.55)) + spring((p - 6.6) / 0.5);
        show(loud, on * s * (1 + 0.05 * Math.sin(t * 10.2))); show(mute, clamp(off, 0, 1.2) * s * 0.9);
        at(loud, sx, 0.1, 0.1).rotation.set(0, -0.35, Math.sin(t * 5.1) * 0.06); at(mute, sx, 0.1, 0.1).rotation.set(0, -0.35, 0);
        if (!still && p > 1.6 && p < 6.4) { clock += dt; if (Math.floor(clock * 24) !== Math.floor((clock - dt) * 24)) film.redraw(); }
      },
    };
  },
  /* everything goes in the funnel, only the film comes out */
  junk() {
    const cone = icon('filter', 1.5, M.ink, 0.42), kinds = [['film', M.white], ['rectangle-ad', M.rose], ['image', M.plum], ['film', M.white], ['bullhorn', M.rose], ['rectangle-ad', M.plum]];
    const bits = kinds.map(([n, m]) => { const g = group(icon(n, 0.62, m, 0.16)); g.good = n === 'film'; return g; }), root = group(cone, ...bits);
    return {
      root, need: [3.7, 3.35], pose: 0.62,
      frame(t) {
        let gulp = 0; const mouth = 0.62;
        bits.forEach((b, i) => {
          const p = (t / 1.15 + i) % 6, side = i % 2 ? 1 : -1; b.visible = p < 2.3; if (!b.visible) return;
          if (p < 0.8) { const q = p / 0.8; at(b, side * 0.12 * (1 - q), mix(2.1, mouth + 0.1, q * q), 0.22); b.rotation.set(0, 0.3 * side, side * 0.5 * (1 - q)); b.scale.setScalar(Math.max(0.01, seg(q, 0.35, 0.75))); return; }
          const q = (p - 0.8) / 1.5;
          if (b.good) {
            const through = seg(q, 0.12, 0.42); gulp = Math.max(gulp, Math.sin(clamp(q / 0.45) * PI));
            at(b, 0, q < 0.3 ? mix(mouth + 0.1, -0.2, q / 0.3) : mix(-0.75, -2.1, Math.pow((q - 0.3) / 0.7, 1.7)), q < 0.3 ? 0.05 : 0.2);
            b.scale.setScalar(q < 0.3 ? Math.max(0.01, 1 - seg(q, 0.02, 0.26)) : mix(0.25, 1.1, through)); b.rotation.set(0, q * PI * 2, 0);
          } else { at(b, side * q * 2.5, mouth + 0.1 + Math.sin(q * 2.5) * 0.75 - q * q * 1.9, 0.35); b.rotation.set(q * 3, q * 2, -side * q * 5); b.scale.setScalar(1 - seg(q, 0.62, 1)); }
        });
        cone.position.set(0, -0.12, 0); cone.scale.set(1 + gulp * 0.07, 1 - gulp * 0.06, 1); cone.rotation.set(0.12, Math.sin(t * 0.8) * 0.22, Math.sin(t * 9) * 0.025 * gulp);
      },
    };
  },
  /* captions type themselves beside the picture */
  subs() {
    const cc = icon('closed-captioning', 1.5, M.orange, 0.34), rows = [[1.15, M.ink], [0.75, M.ink], [1.1, M.white], [0.4, M.ink], [1.05, M.ink], [0.7, M.white]].map(([w, m]) => { const pill = slab(w, 0.24, 0.16, 0.12, m); pill.w = w; return pill; });
    const spots = [[-1.62, -0.72], [-0.35, -0.72], [0.52, -0.72], [-1.2, -1.1], [-0.68, -1.1], [0.49, -1.1]], root = group(cc, ...rows);
    return {
      root, need: [3.7, 3.1], pose: 3.2,
      frame(t) {
        const p = t % 5; at(cc, 0, 0.45 + Math.sin(t * 1.6) * 0.05); cc.rotation.set(0.05, Math.sin(t * 0.8) * 0.4, 0);
        rows.forEach((r, i) => {
          const a = 0.35 + i * 0.26, s = clamp(spring((p - a) / 0.6), 0, 1.15) * (1 - seg(p, 4.4 + i * 0.04, 4.7 + i * 0.04)); r.visible = s > 0.01; r.scale.set(Math.max(0.01, s), Math.min(1, Math.max(0.01, s * 1.4)), 1);
          at(r, spots[i][0] + r.w * s / 2, spots[i][1], 0.12 + (1 - clamp(s)) * 0.5);
        });
      },
    };
  },
  /* the big one doesn't fit, and he says so before it starts */
  disk() {
    const drive = icon('hard-drive', 1.45, M.ink, 0.5), warn = icon('triangle-exclamation', 0.95, M.amber, 0.24), size = print(1.1, 0.4, words('8.2 GB', '#ffffff', 700)), big = group(slab(1.35, 0.8, 0.5, 0.14, M.orange), at(size, 0, 0, 0.253));
    const root = group(drive, big, warn);
    return {
      root, need: [3.7, 3.1], pose: 2.4,
      frame(t) {
        const p = t % 5, down = seg(p, 0.2, 1.1) * (1 - seg(p, 4, 4.8)), bump = Math.exp(-Math.max(0, p - 1.1) * 6) * (p > 1.1 ? 1 : 0), no = Math.sin(clamp((p - 1.6) / 0.9) * PI) * Math.sin(p * 30);
        at(drive, 0, -0.72 - bump * 0.09); drive.rotation.set(0.14, -0.16, bump * 0.05 * Math.sin(p * 40)); drive.scale.set(1 + bump * 0.05, 1 - bump * 0.09, 1);
        big.scale.setScalar(Math.max(0.01, seg(down, 0.1, 0.55))); at(big, no * 0.07, mix(1.5, 0.62, down) + bump * 0.1 * Math.abs(Math.sin(p * 9)), 0.1); big.rotation.set(0.1, -0.16, no * 0.05 + (1 - down) * 0.2);
        show(warn, pop(p, 1.5, 3.8)); at(warn, 1.12, 0.98, 0.55).rotation.set(0, -0.25, Math.sin(t * 7) * 0.09);
      },
    };
  },
  ban() {
    const play = icon('play', 0.95, M.ink, 0.3), ring = icon('ban', 1.9, M.white, 0.26), root = group(at(play, 0.06, 0, -0.1), at(ring, 0, 0, 0.2));
    return { root, wall: -0.32, need: [2.45, 2.45], pose: 0, frame(t) { const p = t % 4, k = Math.exp(-p * 3.5) * Math.sin(p * 18); ring.scale.setScalar(1 + k * 0.12); ring.rotation.set(0, Math.sin(t * 0.9) * 0.3, k * 0.2); play.rotation.y = Math.sin(t * 0.9) * 0.3; } };
  },
  lock() {
    const lock = icon('lock', 1.8, M.ink, 0.44), root = group(lock);
    return { root, wall: -0.32, need: [2.45, 2.45], pose: 2, frame(t) { const p = t % 4, k = Math.sin(clamp(p / 0.8) * PI); lock.rotation.set(0.05, Math.sin(t * 0.8) * 0.4, k * Math.sin(t * 34) * 0.12); lock.position.y = k * 0.06; } };
  },
  eye() {
    const eye = icon('eye-slash', 1.65, M.white, 0.34), root = group(eye);
    return { root, wall: -0.32, need: [2.45, 2.45], pose: 2, frame(t) { const p = t % 4, k = Math.sin(clamp(p / 0.32) * PI); eye.scale.y = 1 - k * 0.8; eye.rotation.set(0, Math.sin(t * 0.7) * 0.42, 0); } };
  },
  /* any icon, turning on its own */
  icon({ icon: name, tone }) {
    const it = icon(name, 1.7, M[tone] || M.orange, 0.4), root = group(it), off = Math.random() * 9;
    return { root, wall: -0.4, need: [2.6, 2.35], pose: 0.4, frame(t) { const s = t + off; it.rotation.set(0.08 + Math.sin(s * 0.9) * 0.1, Math.sin(s * 0.75) * 0.5, Math.sin(s * 0.6) * 0.05); it.position.y = Math.sin(s * 1.5) * 0.05; } };
  },
  /* pieces travel from the site to the bot, and one film travels on to the disk */
  flow() {
    const site = icon('globe', 1.35, M.white, 0.34), disk = icon('hard-drive', 1.3, M.white, 0.46), glow = new THREE.MeshBasicMaterial({ color: 0xffc77d });
    const eye = (x) => { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.13, 6, 14), glow); return at(e, x, 0, 0.36); }, eyes = [eye(-0.24), eye(0.24)];
    const ear = (s) => { const e = solid(new THREE.ConeGeometry(0.25, 0.5, 32), M.white); e.scale.z = 0.5; e.rotation.z = -s * 0.3; return at(e, s * 0.42, 0.62); };
    const head = group(slab(1.5, 1.15, 0.5, 0.45, M.white), at(slab(1.24, 0.86, 0.12, 0.34, M.ink), 0, -0.02, 0.27), ...eyes, ear(-1), ear(1));
    const dots = Array.from({ length: 18 }, () => ball(0.045, M.amber)), mats = [M.orange, M.rose, M.amber, M.white], bits = Array.from({ length: 7 }, (_, i) => slab(0.26, 0.26, 0.14, 0.07, mats[i % 4])), film = icon('film', 0.62, M.orange, 0.18);
    let X = 2.6; const root = group(at(site, -X, 0), head, at(disk, X, 0), ...dots, ...bits, film);
    return {
      root, need: [7, 2.5], pose: 2.2,
      layout(w, h, W) { X = Math.max(2.45, W / 3); site.position.x = -X; disk.position.x = X; dots.forEach((d, i) => at(d, (i < 9 ? -1 : 1) * mix(1.02, X - 0.92, (i % 9) / 8), 0, -0.1)); },
      frame(t) {
        const p = t % 4, chew = p < 2.2 ? Math.abs(Math.sin(t * 9)) * 0.035 : 0, out = clamp((p - 2.3) / 1.2), land = Math.sin(clamp((p - 3.45) / 0.4) * PI);
        site.rotation.set(0.1, Math.sin(t * 0.9) * 0.75, 0); disk.rotation.set(0.12, -0.25 + Math.sin(t * 0.7) * 0.12, 0); disk.scale.set(1 + land * 0.08, 1 - land * 0.08, 1);
        head.position.y = Math.sin(t * 1.6) * 0.05 - 0.08; head.rotation.set(0, Math.sin(t * 0.8) * 0.25, 0); head.scale.set(1 + chew, 1 - chew, 1);
        const blink = t % 3.3 < 0.13 ? 0.1 : 1; eyes.forEach((e) => { e.scale.y = blink; });
        bits.forEach((b, i) => { const q = clamp((p - i * 0.2) / 1.05); b.visible = q > 0 && q < 1; at(b, mix(-X + 0.35, -0.35, ease(q)), Math.sin(q * PI) * (0.35 + (i % 3) * 0.16) * (i % 2 ? 1 : -0.7), 0.42 - q * 0.6); b.rotation.set(t * 3 + i, t * 2 + i, 0); b.scale.setScalar(Math.sin(clamp(q * 1.05) * PI) * 0.4 + 0.75); });
        film.visible = out > 0 && out < 1; at(film, mix(0.5, X - 0.1, ease(out)), Math.sin(out * PI) * 0.55, 0.35); film.rotation.set(0, out * PI * 2, 0); film.scale.setScalar(Math.max(0.05, Math.min(1, out * 5, (1 - out) * 6)));
      },
    };
  },
  globe() {
    const globe = icon('globe', 1.7, M.orange, 0.4), root = group(globe);
    return { root, wall: -0.32, need: [2.45, 2.45], pose: 0.4, frame(t) { globe.rotation.set(0.12, Math.sin(t * 1.1) * 0.8, 0); globe.position.y = Math.sin(t * 1.6) * 0.04; } };
  },
};

export async function startArt({ still, flags }) {
  const MAXW = 1500, MAXH = 1000;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1); renderer.setSize(MAXW, MAXH, false); renderer.setScissorTest(true);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const environment = studioEnvironment(renderer), FOV = 20, reach = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2;
  await Promise.race([Promise.all(['600 40px Unbounded', '700 40px Unbounded'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  const wall = new THREE.PlaneGeometry(30, 20), dark = new THREE.ShadowMaterial({ color: 0x2a0d1c, opacity: 0.26 });
  const scene = new THREE.Scene(); scene.environment = environment; scene.environmentIntensity = 0.8;      // one lit room, shared by all pictures
  const key = new THREE.DirectionalLight(0xffffff, 2.5); key.position.set(-2.4, 4.2, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 3, bottom: -3, near: 1, far: 14 });
  const rim = new THREE.DirectionalLight(0xffb27a, 1.1); rim.position.set(4, 1, -1);
  const back = new THREE.Mesh(wall, dark); back.receiveShadow = true; scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xf0d8dc, 0.8), back);
  function make(canvas) {
    const art = SCENES[canvas.dataset.art](canvas.dataset), stage = new THREE.Group(); stage.add(art.root); stage.visible = false; scene.add(stage);
    return { canvas, g: canvas.getContext('2d'), art, stage, camera: new THREE.PerspectiveCamera(FOV, 1, 0.1, 80), t: art.pose, w: 0, h: 0, tx: 0, ty: 0, rx: 0, ry: 0, kick: 9, hover: 0 };
  }
  function fit(a) {
    const w = a.canvas.clientWidth, h = a.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2, MAXW / w, MAXH / h);
    a.pw = Math.round(w * dpr); a.ph = Math.round(h * dpr);
    if (!w || (a.w === w && a.h === h && a.canvas.width === a.pw)) return !!w;
    a.w = w; a.h = h; a.canvas.width = a.pw; a.canvas.height = a.ph;
    a.art.layout?.(w, h, 1, 1);
    const [nw, nh] = a.art.need, vh = Math.max(nh, nw * h / w); a.camera.aspect = w / h; a.camera.position.z = vh / reach; a.camera.updateProjectionMatrix();
    a.art.layout?.(w, h, vh * w / h, vh); return true;
  }
  function draw(a, dt) {
    if (!fit(a)) return;
    a.t += dt * (1 + a.hover * 0.25); a.kick += dt;
    a.rx += (a.ty * 0.2 - a.rx) * Math.min(1, dt * 7); a.ry += (a.tx * 0.38 - a.ry) * Math.min(1, dt * 7);
    const k = a.kick < 1 ? Math.sin(a.kick * PI) : 0;
    a.stage.rotation.set(a.rx, a.ry + (a.kick < 1 ? Math.sin(a.kick * PI * 2) * 0.55 * (1 - a.kick) : 0), 0); a.stage.position.z = k * 0.25; a.stage.scale.setScalar(1 + k * 0.07);
    a.art.frame(a.t, { dt, still, flag: flags[a.canvas.dataset.art] || (() => true) });
    renderer.setViewport(0, MAXH - a.ph, a.pw, a.ph); renderer.setScissor(0, MAXH - a.ph, a.pw, a.ph);
    back.position.z = a.art.wall || -0.62; a.stage.visible = true; renderer.render(scene, a.camera); a.stage.visible = false;
    a.g.clearRect(0, 0, a.pw, a.ph); a.g.drawImage(renderer.domElement, 0, 0, a.pw, a.ph, 0, 0, a.pw, a.ph);
  }

  const live = new Map(), seen = new Set();
  const watch = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return seen.delete(e.target);
    if (!live.has(e.target)) live.set(e.target, make(e.target));
    seen.add(e.target); if (still) draw(live.get(e.target), 0);
  }), { rootMargin: '120px' });
  const bind = (c) => {
    watch.observe(c); const card = c.closest('article, [data-art-card]') || c;
    card.addEventListener('pointermove', (e) => { const a = live.get(c), r = c.getBoundingClientRect(); if (a && e.pointerType === 'mouse') { a.hover = 1; a.tx = clamp((e.clientX - r.left - r.width / 2) / r.width * 2, -1, 1); a.ty = clamp((e.clientY - r.top - r.height / 2) / r.height * 2, -1, 1); } }, { passive: true });
    card.addEventListener('pointerleave', () => { const a = live.get(c); if (a) a.hover = a.tx = a.ty = 0; });
    c.addEventListener('click', () => { const a = live.get(c); if (a && !still) a.kick = 0; });
  };
  const known = new Set();
  function scan() {                                         // forget pictures that left the page, find the new ones
    known.forEach((c) => { if (c.isConnected) return; known.delete(c); seen.delete(c); watch.unobserve(c); const a = live.get(c); if (a) scene.remove(a.stage); live.delete(c); });
    document.querySelectorAll('[data-art]').forEach((c) => { if (!known.has(c)) { known.add(c); bind(c); } });
  }
  scan();
  if (still) { addEventListener('resize', () => seen.forEach((c) => draw(live.get(c), 0))); return { scan, refresh: () => seen.forEach((c) => draw(live.get(c), 1)) }; }

  let last = performance.now(), slow = 0, n = 0;
  (function loop(ms) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)); if (seen.size && dt > 0.028) slow++; else if (slow > 0) slow -= 0.5;
    n++; if (slow > 40 && n % 2) return;                 // on a weak GPU the pictures run at half the frame rate
    last = ms; seen.forEach((c) => draw(live.get(c), dt));
  })(last);
  return { scan, refresh() {} };
}
