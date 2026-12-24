/* The little film used across the site: a paper crane over a mountain lake at dusk.
   Drawn, not licensed, so there is no real video or trademark on the page.
   Slow parts (clouds, mountains, trees) are painted once per size and slide past;
   the crane is a small folded model, turned and lit for every frame. */
const TAU = Math.PI * 2, sets = new Map();
const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;

/* ---- scenery, painted once ---- */
function strip(w, h, paint) { const c = canvas(w * 2, h), g = c.getContext('2d'); paint(g, c.width, c.height); g.globalCompositeOperation = 'source-over'; return c; }
function mountains(w, h, seed, { rise, lit, shade, haze, snow }) {
  return strip(w, h, (g, W, H) => {
    const r = rand(seed), n = 15, tops = Array.from({ length: n }, (_, i) => ({ x: (i + 0.15 + r() * 0.7) / n * W, y: H * (1 - rise * (0.5 + r() * 0.5)), w: W / n * (0.95 + r() * 0.75) }));
    tops.sort((a, b) => a.y - b.y);
    tops.forEach((m, k) => [-W, 0, W].forEach((dx) => {
      const rr = rand(seed * 31 + k + 1), x = m.x + dx, tall = H - m.y, side = (s) => { const p = []; for (let i = 0; i <= 9; i++) { const q = i / 9; p.push([x + s * m.w * q * (0.85 + q * 0.15) + (i && i < 9 ? (rr() - 0.5) * m.w * 0.11 : 0), m.y + tall * Math.pow(q, 0.92) + (i ? (rr() - 0.5) * tall * 0.03 : 0)]); } return p; };
      const L = side(-1), R = side(1), spine = L.map((_, i) => [x + (i ? (rr() - 0.42) * m.w * 0.28 * (i / 9 + 0.35) : 0), m.y + tall * i / 9]);
      const fill = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.fill(); };
      fill([...L, ...[...spine].reverse()], shade); fill([...R, ...[...spine].reverse()], lit);
      for (let i = 1; i < 8; i++) {                       // ribs catch and lose the light
        const [sx, sy] = spine[i], [rx, ry] = R[i], [lx, ly] = L[i], q = 0.3 + rr() * 0.4;
        g.globalAlpha = 0.32; fill([[sx, sy], [sx + (rx - sx) * q, ry - tall * 0.02], [sx + (rx - sx) * q * 0.55, sy + tall * (0.12 + rr() * 0.12)]], shade);
        g.globalAlpha = 0.2; fill([[sx, sy], [sx + (lx - sx) * q, ly], [sx + (lx - sx) * q * 0.4, sy + tall * (0.1 + rr() * 0.14)]], lit); g.globalAlpha = 1;
      }
      if (snow) {
        const cap = (edge, s) => { const p = [[x, m.y]]; for (let i = 0; i <= 5; i++) { const q = i / 5, y = m.y + tall * (0.12 + (i % 2 ? 0.1 : 0) + rr() * 0.05) * (0.8 + q * 0.5); p.push([x + s * m.w * 0.24 * q * (edge ? 1 : 0.95), y - tall * 0.1 * (q > 0.9 ? 0.15 : 0)]); } p.splice(1, 1, [spine[1][0], m.y + tall * 0.2]); return p; };
        fill(cap(1, -1), snow[1]); fill(cap(1, 1), snow[0]);
      }
    }));
    const mist = g.createLinearGradient(0, H * (1 - rise * 0.75), 0, H); mist.addColorStop(0, haze + '00'); mist.addColorStop(1, haze + 'f2');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = mist; g.fillRect(0, 0, W, H);
  });
}
function clouds(w, h, seed, count, { top, base, glow, flat }) {
  return strip(w, h, (g, W, H) => {
    const r = rand(seed);
    for (let c = 0; c < count; c++) {
      const cx = (c + 0.2 + r() * 0.6) / count * W, cy = H * (0.25 + r() * 0.5), size = H * (0.1 + r() * 0.12), puffs = Array.from({ length: 34 }, () => { const a = (r() - 0.5) * 2, k = 1 - a * a; return [a * size * 4.4, -k * r() * size * 1.25, size * (0.28 + k * 0.62) * (0.7 + r() * 0.4)]; });
      [-W, 0, W].forEach((dx) => {
        g.save(); g.translate(cx + dx, cy); g.scale(1, flat);
        puffs.forEach(([x, y, s]) => { const v = g.createRadialGradient(x + s * 0.25, y + s * 0.35, s * 0.1, x, y, s); v.addColorStop(0, glow); v.addColorStop(0.45, base); v.addColorStop(1, top.replace(/[\d.]+\)$/, '0)')); g.fillStyle = v; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); });
        g.restore();
      });
    }
  });
}
function forest(w, h, seed, count, tall, color, rimColor) {
  return strip(w, h, (g, W, H) => {
    const r = rand(seed), hill = (x) => H * (0.86 - 0.07 * Math.sin(x / W * TAU * 2 + seed) - 0.04 * Math.sin(x / W * TAU * 5));
    g.fillStyle = color; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, hill(x)); g.lineTo(W, H); g.fill();
    for (let i = 0; i < count; i++) {
      const x0 = (i + r()) / count * W, k = 0.45 + r() * 0.55, t = H * tall * k * (0.75 + 0.35 * Math.sin(x0 / W * TAU * 3 + seed)), tiers = 7, ww = t * (0.17 + r() * 0.05), jag = Array.from({ length: tiers * 2 }, () => 0.8 + r() * 0.35);
      [-W, 0, W].forEach((dx) => {
        const x = x0 + dx, y = hill(x0) + 4; if (x < -ww * 2 || x > W + ww * 2) return;
        g.fillStyle = color; g.fillRect(x - t * 0.012, y - t * 0.2, t * 0.024, t * 0.22);
        for (let n = 0; n < tiers; n++) {
          const q = n / tiers, by = y - t * 0.07 - t * 0.9 * q, half = ww * (1 - q) * 1.04 + t * 0.012, th = t * 0.24 * (1 - q * 0.35);
          g.fillStyle = color; g.beginPath(); g.moveTo(x, by - th); g.quadraticCurveTo(x - half * 0.35, by - th * 0.3, x - half * jag[n * 2], by); g.lineTo(x - half * 0.45, by - th * 0.1); g.lineTo(x, by + th * 0.05); g.lineTo(x + half * 0.45, by - th * 0.1); g.lineTo(x + half * jag[n * 2 + 1], by); g.quadraticCurveTo(x + half * 0.35, by - th * 0.3, x, by - th); g.fill();
          if (rimColor) { g.strokeStyle = rimColor; g.lineWidth = Math.max(0.6, t * 0.008); g.beginPath(); g.moveTo(x + half * 0.05, by - th * 0.96); g.quadraticCurveTo(x + half * 0.35, by - th * 0.3, x + half * jag[n * 2 + 1], by); g.stroke(); }
        }
      });
    }
  });
}
function scenery(w, h) {
  const id = `${Math.round(w)}x${Math.round(h)}`; if (sets.has(id)) return sets.get(id);
  const r = rand(77), out = canvas(w, h);
  const s = {
    out, g: out.getContext('2d'), stars: Array.from({ length: 90 }, () => [r() * w, r() * r() * h * 0.42, 0.4 + r() * 1.1, r() * TAU]),
    high: clouds(w, h * 0.34, 5, 6, { top: 'rgba(120,58,142,.34)', base: 'rgba(214,92,132,.4)', glow: 'rgba(255,178,128,.55)', flat: 0.34 }),
    low: clouds(w, h * 0.3, 23, 7, { top: 'rgba(176,64,122,.5)', base: 'rgba(246,124,112,.52)', glow: 'rgba(255,214,150,.75)', flat: 0.5 }),
    far: mountains(w, h * 0.4, 11, { rise: 0.92, lit: '#c65f86', shade: '#7c3d80', haze: '#ff9c78', snow: ['#ffd9bd', '#b678a8'] }),
    mid: mountains(w, h * 0.27, 29, { rise: 0.86, lit: '#8f3b72', shade: '#55235f', haze: '#e96a7c' }),
    trees: forest(w, h * 0.17, 7, 120, 0.74, '#3b1748', 'rgba(255,150,110,.34)'),
    near: forest(w, h * 0.62, 3, 17, 0.8, '#160a20', 'rgba(255,128,84,.4)'),
    sparks: Array.from({ length: 26 }, () => [r(), r(), 0.4 + r(), r() * TAU]),
  };
  if (sets.size > 5) sets.delete(sets.keys().next().value);
  sets.set(id, s); return s;
}
const slide = (g, img, w, y, x) => { const W = img.width; x = -(((x % W) + W) % W); g.drawImage(img, x, y); if (x + W < w) g.drawImage(img, x + W, y); };

/* ---- the crane: folded paper in 3D ---- */
function crane(g, cx, cy, size, t, { yaw, light = [0.66, -0.2, 0.52], dim = 0 }) {
  const flap = Math.sin(t * 4.4), late = Math.sin(t * 4.4 - 0.7), bank = Math.sin(t * 0.8) * 0.16, pitch = 0.3 + Math.sin(t * 0.9) * 0.06;
  const a = 0.36 + flap * 0.52, b = 0.3 + late * 0.72, wing = (s) => {
    const ez = s * (0.06 + Math.cos(a) * 0.7), ey = 0.12 + Math.sin(a) * 0.7, tz = ez + s * Math.cos(b) * 0.74, ty = ey + Math.sin(b) * 0.74;
    const f = [0.36, 0.02, s * 0.07], m = [0.02, 0.17, s * 0.05], k = [-0.34, 0.02, s * 0.07], ef = [0.27, ey - 0.015, ez], em = [-0.02, ey + 0.05, ez], ek = [-0.3, ey - 0.015, ez], tip = [-0.2, ty, tz];
    return [[f, m, em, ef], [m, k, ek, em], [ef, em, tip], [em, ek, tip]];
  };
  const faces = [
    ...wing(-1), ...wing(1),
    [[0.38, 0.0, 0], [0, 0.16, 0.12], [0, -0.24, 0]], [[-0.38, 0.0, 0], [0, 0.16, 0.12], [0, -0.24, 0]], [[0.38, 0.0, 0], [0, 0.16, -0.12], [0, -0.24, 0]], [[-0.38, 0.0, 0], [0, 0.16, -0.12], [0, -0.24, 0]],
    [[0.16, -0.12, 0], [0.3, 0.06, 0.07], [0.98, 0.66, 0]], [[0.16, -0.12, 0], [0.3, 0.06, -0.07], [0.98, 0.66, 0]], [[0.98, 0.66, 0], [0.86, 0.5, 0.035], [1.3, 0.47, 0]], [[0.98, 0.66, 0], [0.86, 0.5, -0.035], [1.3, 0.47, 0]],
    [[-0.16, -0.12, 0], [-0.3, 0.06, 0.07], [-1.22, 0.62, 0]], [[-0.16, -0.12, 0], [-0.3, 0.06, -0.07], [-1.22, 0.62, 0]],
  ];
  const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch), cB = Math.cos(bank), sB = Math.sin(bank);
  const turn = ([x, y, z]) => { [y, z] = [y * cB - z * sB, y * sB + z * cB]; [x, z] = [x * cY + z * sY, -x * sY + z * cY]; return [x, y * cP - z * sP, y * sP + z * cP]; };
  faces.map((f) => { const p = f.map(turn); return { p, z: p.reduce((s, v) => s + v[2], 0) / p.length }; }).sort((m, n) => m.z - n.z).forEach(({ p }) => {
    const [o, u, v] = p, e = [u[0] - o[0], u[1] - o[1], u[2] - o[2]], d = [v[0] - o[0], v[1] - o[1], v[2] - o[2]];
    let n = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]]; const len = Math.hypot(...n) || 1, flip = n[2] < 0 ? -1 : 1; n = n.map((q) => q / len * flip);
    const sun = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2]), up = Math.max(0, n[1]);
    const k = Math.min(1, 0.12 + sun * 1.02 + up * 0.16), pts = p.map(([x, y]) => [cx + x * size, cy - y * size]);
    const low = [118, 86, 158], high = [255, 246, 232], tone = (q) => rgb(rgb3(low, high, q), [96, 42, 92], dim);
    const far = pts[pts.length - 1], w = g.createLinearGradient(pts[0][0], pts[0][1], far[0], far[1]); w.addColorStop(0, tone(Math.max(0, k - 0.13))); w.addColorStop(1, tone(Math.min(1, k + 0.09)));
    g.fillStyle = w; g.strokeStyle = tone(Math.min(1, k + 0.22)); g.lineWidth = Math.max(0.5, size * 0.008); g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); g.stroke();
    if (size > 60 && pts.length === 4) {                 // creases left from folding
      g.strokeStyle = `rgba(110,70,140,${0.22 * (1 - dim)})`; g.lineWidth = size * 0.005; g.beginPath(); g.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); g.lineTo((pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2); g.stroke();
    }
  });
}
const rgb3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export function drawFilm(target, w, h, t) {
  const s = scenery(w, h), g = s.g, lake = h * 0.76, sx = w * 0.69, sy = h * (0.5 + Math.sin(t * 0.05) * 0.012), k = h / 540;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const sky = g.createLinearGradient(0, 0, 0, lake);
  [[0, '#23124f'], [0.22, '#4d2181'], [0.45, '#a5307f'], [0.64, '#ea5570'], [0.82, '#ff9458'], [1, '#ffd08a']].forEach(([p, c]) => sky.addColorStop(p, c));
  g.fillStyle = sky; g.fillRect(0, 0, w, lake + 1);
  g.fillStyle = '#fff'; s.stars.forEach(([x, y, r, p]) => { g.globalAlpha = (0.35 + 0.35 * Math.sin(t * 1.6 + p)) * (1 - y / (h * 0.45)); g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.fill(); }); g.globalAlpha = 1;

  slide(g, s.high, w, h * 0.05, t * 5 * k);
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.62); halo.addColorStop(0, 'rgba(255,214,140,.62)'); halo.addColorStop(0.22, 'rgba(255,150,80,.32)'); halo.addColorStop(1, 'rgba(255,90,80,0)'); g.fillStyle = halo; g.fillRect(0, 0, w, lake);
  g.save(); g.translate(sx, sy); g.rotate(t * 0.02);     // slow rays
  const beam = g.createLinearGradient(0, 0, w * 0.5, 0); beam.addColorStop(0, '#ffd89a'); beam.addColorStop(1, '#ffb07000');
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.globalAlpha = 0.05 + 0.03 * Math.sin(t * 0.7 + i * 2); g.fillStyle = beam; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.62, -h * 0.05); g.lineTo(w * 0.62, h * 0.05); g.fill(); } g.restore();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const disc = g.createRadialGradient(sx - h * 0.03, sy - h * 0.05, 0, sx, sy, h * 0.15); disc.addColorStop(0, '#fffdf0'); disc.addColorStop(0.6, '#fff0bd'); disc.addColorStop(1, '#ffcf7c');
  g.fillStyle = disc; g.beginPath(); g.arc(sx, sy, h * 0.145, 0, TAU); g.fill();
  slide(g, s.low, w, h * 0.32, t * 9 * k);
  slide(g, s.far, w, lake - s.far.height + 1, t * 7 * k + w * 0.3);
  slide(g, s.mid, w, lake - s.mid.height + 1, t * 14 * k);
  slide(g, s.trees, w, lake - s.trees.height + h * 0.012, t * 24 * k);

  g.strokeStyle = 'rgba(52,20,66,.85)'; g.lineCap = 'round';                                      // birds, far away
  for (let i = 0; i < 9; i++) { const row = Math.ceil(i / 2), bx = ((t * 16 * k + w * 0.2) % (w * 1.4)) - w * 0.2 - row * 19 * k, by = h * 0.24 + (i % 2 ? 1 : -1) * row * 8 * k + Math.sin(t + i) * 2 * k, f = Math.sin(t * 6 + i * 0.9) * 4 * k; g.lineWidth = 1.7 * k; g.beginPath(); g.moveTo(bx - 7 * k, by - f); g.quadraticCurveTo(bx - 2 * k, by - 2 * k, bx, by); g.quadraticCurveTo(bx + 2 * k, by - 2 * k, bx + 7 * k, by - f); g.stroke(); }

  /* the lake: the same view upside down, darker, broken up by ripples */
  const deep = h - lake, rows = Math.max(10, Math.round(26 * Math.min(1, k * 1.4)));
  for (let i = 0; i < rows; i++) {
    const q = i / rows, y = lake + deep * q, rh = deep / rows + 1, src = lake - deep * 1.9 * q - rh * 1.9;
    g.drawImage(s.out, 0, Math.max(0, src), w, rh * 1.9, Math.sin(t * 1.7 + i * 0.9) * (1 + q * 9) * k - 5 * k, y, w + 10 * k, rh);
  }
  const water = g.createLinearGradient(0, lake, 0, h); water.addColorStop(0, 'rgba(92,30,98,.25)'); water.addColorStop(1, 'rgba(24,10,44,.82)'); g.fillStyle = water; g.fillRect(0, lake, w, deep);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) { const q = (i + 0.5) / 34, y = lake + deep * q * q + 2 * k, half = (8 + q * 86) * k * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.9 + i * 2.4))); g.fillStyle = `rgba(255,${190 - q * 60},${120 - q * 40},${0.5 - q * 0.3})`; g.beginPath(); g.ellipse(sx + Math.sin(t * 1.2 + i * 1.7) * (4 + q * 24) * k, y, half, (0.8 + q * 1.9) * k, 0, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  const mist = g.createLinearGradient(0, lake - h * 0.05, 0, lake + h * 0.05); mist.addColorStop(0, 'rgba(255,170,130,0)'); mist.addColorStop(0.5, 'rgba(255,186,150,.42)'); mist.addColorStop(1, 'rgba(255,170,130,0)'); g.fillStyle = mist; g.fillRect(0, lake - h * 0.05, w, h * 0.1);

  crane(g, w * (0.16 + 0.02 * Math.sin(t * 0.4)), h * (0.33 + 0.02 * Math.sin(t * 0.8)), h * 0.058, t * 1.1 + 2, { yaw: 0.5, dim: 0.42 });
  crane(g, w * (0.9 + 0.015 * Math.sin(t * 0.5 + 1)), h * (0.24 + 0.02 * Math.sin(t * 0.7 + 2)), h * 0.042, t * 1.2, { yaw: 0.45, dim: 0.55 });
  const x = w * (0.41 + Math.sin(t * 0.5) * 0.06), y = h * (0.41 + Math.sin(t * 0.9) * 0.035);
  g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const p = (t * 0.55 + i * 0.37) % 1, ly = y + (i - 2) * h * 0.075, lx = x - h * (0.2 + p * 0.5); g.strokeStyle = `rgba(255,236,220,${Math.sin(p * Math.PI) * 0.4})`; g.lineWidth = 1.7 * k; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx - h * 0.08, ly - 6 * k * Math.sin(i), lx - h * 0.16, ly); g.stroke(); }
  crane(g, x, y, h * 0.235, t, { yaw: 0.42 + Math.sin(t * 0.35) * 0.22 });

  slide(g, s.near, w, h - s.near.height + h * 0.09, t * 46 * k + w * 0.62);
  g.globalCompositeOperation = 'lighter';                // fireflies
  s.sparks.forEach(([a, b, r, p]) => { const fx = ((a * w * 1.1 - t * 20 * k * r) % (w * 1.1) + w * 1.1) % (w * 1.1), fy = h * (0.6 + b * 0.38) + Math.sin(t * 0.9 + p) * 12 * k, v = Math.max(0, Math.sin(t * 1.5 * r + p)), z = 7 * r * k, glow = g.createRadialGradient(fx, fy, 0, fx, fy, z); glow.addColorStop(0, `rgba(255,226,150,${0.95 * v})`); glow.addColorStop(0.3, `rgba(255,170,80,${0.4 * v})`); glow.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = glow; g.fillRect(fx - z, fy - z, z * 2, z * 2); });
  g.globalCompositeOperation = 'source-over';
  const edge = g.createRadialGradient(w / 2, h * 0.48, h * 0.45, w / 2, h * 0.5, w * 0.68); edge.addColorStop(0, 'rgba(18,6,30,0)'); edge.addColorStop(1, 'rgba(18,6,30,.5)'); g.fillStyle = edge; g.fillRect(0, 0, w, h);
  target.drawImage(s.out, 0, 0, w, h);
}
