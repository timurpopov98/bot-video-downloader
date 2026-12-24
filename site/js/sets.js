/* Three small sets with the mascot in them. Each one plays a short story in a loop:
   the till that charges nothing, the sign-up form that meets a shredder,
   and the installer box that isn't needed. */
import * as THREE from './vendor/three.module.min.js';
import { icon, slab, solid } from './shapes.js';
import { drawFilm } from './film.js';
import { M, PI, actor, at, ball, clamp, ease, group, mix, plastic, pop, print, seg, show, words } from './kit.js';

const cyl = (r, h, mat, n = 48, r2 = r) => solid(new THREE.CylinderGeometry(r, r2, h, n), mat);
const box = (w, h, d, r, mat) => slab(w, h, d, r, mat);
const hump = (p, a, b) => Math.sin(clamp((p - a) / (b - a)) * PI);
const gold = new THREE.MeshPhysicalMaterial({ color: 0xffbe3d, roughness: 0.26, metalness: 0.15, emissive: 0xff9a1a, emissiveIntensity: 0.22, clearcoat: 0.6 });
const steel = new THREE.MeshPhysicalMaterial({ color: 0xcfc8d6, roughness: 0.28, metalness: 0.7 });
const S = { wood: plastic(0xd97a45), woodDark: plastic(0xb85c2d), cream: plastic(0xfff3e2), card: plastic(0xd9a066, { clearcoat: 0, roughness: 0.8 }), cardIn: plastic(0xb57f48, { clearcoat: 0, roughness: 0.9 }), mint: plastic(0x3fbf7f), deep: plastic(0x3a1a58), slate: plastic(0x3b3142) };
const lamp = (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9 });

/* a round stage seen slightly from above */
function floor(top, side) {
  const g = group(at(cyl(1.86, 0.14, top, 96), 0, -0.07), at(cyl(1.86, 0.1, side, 96, 1.7), 0, -0.19));
  const ring = solid(new THREE.TorusGeometry(1.86, 0.03, 12, 96), side); ring.rotation.x = PI / 2; g.add(at(ring, 0, -0.03)); return g;
}
const stage = (...kids) => { const set = group(...kids), root = group(set); set.rotation.set(0.3, -0.16, 0); set.position.y = -0.9; return root; };
const coin = () => { const c = group(cyl(0.19, 0.055, gold, 40)), rim = solid(new THREE.TorusGeometry(0.175, 0.022, 10, 40), gold); rim.rotation.x = PI / 2; const star = icon('play', 0.17, M.orange, 0.09); star.rotation.x = -PI / 2; c.add(rim, at(star, 0.012, 0)); return c; };
const paper = (w, h, draw, res) => { const f = print(w, h, draw, res); f.material.side = THREE.DoubleSide; f.castShadow = true; return f; };
const text = (g, s, x, y, size, color, { weight = 600, align = 'left', font = 'Onest, system-ui, sans-serif' } = {}) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

export const SETS = {
  /* a coin goes in, the till says 0.00, and the coin comes straight back */
  till() {
    const me = actor(1.16, [[0.15, 'point'], [2.75, 'cheer'], [5.4, 'wave']]);
    const desk = group(at(box(2.1, 0.62, 1.15, 0.05, S.wood), 0, 0.31), at(box(2.24, 0.1, 1.29, 0.05, S.cream), 0, 0.67));
    [-0.66, 0, 0.66].forEach((x) => desk.add(at(box(0.56, 0.4, 0.05, 0.05, S.woodDark), x, 0.29, 0.575)));
    const till = new THREE.Group(); at(till, -0.1, 0.72); desk.add(till);
    till.add(at(box(1.56, 0.3, 0.86, 0.06, M.white), 0, 0.15), at(box(1.56, 0.24, 0.5, 0.06, M.white), 0, 0.4, -0.18));
    const pad = at(group(box(0.72, 0.42, 0.07, 0.05, S.slate)), -0.22, 0.4, 0.2); pad.rotation.x = -0.95; till.add(pad);
    const keys = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const k = at(box(0.13, 0.09, 0.07, 0.025, c === 3 ? (r ? M.amber : M.rose) : M.white), -0.24 + c * 0.16, 0.12 - r * 0.12, 0.06); pad.add(k); keys.push(k); }
    const face = print(0.98, 0.34, (g, w, h, on = 0, blink = 0) => { g.fillStyle = '#1a0f22'; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.16); g.fill(); text(g, on ? 'TOTAL' : 'HELLO', w * 0.07, h * 0.5, h * 0.24, '#b98ad8', { font: MONO }); if (!blink) text(g, on ? '$0.00' : '$ -.--', w * 0.93, h * 0.53, h * 0.52, on ? '#ffc77d' : '#8d6a45', { align: 'right', font: MONO, weight: 700 }); }, 380);
    face.material.emissive = new THREE.Color(0xffffff); face.material.emissiveMap = face.material.map; face.material.emissiveIntensity = 0.7;
    const screen = group(box(1.1, 0.46, 0.12, 0.07, S.slate), at(face, 0, 0, 0.064)); at(screen, -0.28, 0.86, -0.22); screen.rotation.x = -0.14;
    till.add(at(cyl(0.05, 0.24, steel, 24), -0.28, 0.6, -0.24), screen);
    const drawer = at(group(at(box(1.16, 0.2, 0.06, 0.03, M.white), 0, 0, 0), at(box(1.06, 0.03, 0.7, 0.01, S.slate), 0, -0.07, -0.36), at(box(0.3, 0.045, 0.06, 0.02, steel), 0, 0, 0.05)), 0, 0.14, 0.42); till.add(drawer);
    [-0.36, -0.12, 0.12, 0.36].forEach((x, i) => { drawer.add(at(box(0.02, 0.13, 0.62, 0.005, M.white), x + 0.12, 0, -0.34)); for (let n = 0; n < 3; n++) { const c = at(cyl(0.085, 0.022, i % 2 ? steel : gold, 28), x, -0.04 + n * 0.024, -0.2 - (i % 3) * 0.05); drawer.add(c); } });
    const bill = paper(0.56, 0.94, (g, w, h) => {
      g.fillStyle = '#fffdf8'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 0); for (let i = 0; i <= 12; i++) g.lineTo(w * i / 12, i % 2 ? 0 : h * 0.025); g.lineTo(w, h); g.fill();
      text(g, 'BOT', w / 2, h * 0.12, h * 0.085, '#1d1220', { align: 'center', weight: 700, font: 'Unbounded, sans-serif' });
      ['Every quality', 'Live streams', 'Subtitles', 'Updates'].forEach((s, i) => { text(g, s, w * 0.08, h * (0.27 + i * 0.09), h * 0.05, '#5d5263'); text(g, '0.00', w * 0.92, h * (0.27 + i * 0.09), h * 0.05, '#5d5263', { align: 'right', font: MONO }); });
      g.strokeStyle = '#b8adbf'; g.lineWidth = 4; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(w * 0.08, h * 0.64); g.lineTo(w * 0.92, h * 0.64); g.stroke(); g.setLineDash([]);
      text(g, 'Total', w * 0.08, h * 0.74, h * 0.078, '#1d1220', { weight: 700 }); text(g, '0.00', w * 0.92, h * 0.74, h * 0.078, '#e8551a', { align: 'right', weight: 700, font: MONO });
    }, 460);
    const slot = at(box(0.64, 0.05, 0.1, 0.02, S.slate), 0.5, 0.53, 0.0); till.add(slot, bill);
    const penny = coin(), sign = at(group(cyl(0.025, 2.1, steel, 12), at(box(0.8, 0.42, 0.07, 0.1, M.orange), 0, 1.1), at(print(0.7, 0.36, words('FREE', '#fff', 800)), 0, 1.1, 0.039)), 1.12, 1.05, -0.85);
    const pile = group(...[[0, 0], [0.02, 1], [-0.02, 2], [0.01, 3], [0.36, 0], [0.34, 1]].map(([x, n]) => at(cyl(0.15, 0.05, gold, 36), x, 0.03 + n * 0.054)));
    at(desk, -0.5, 0, 0.1); desk.rotation.y = 0.2;
    const root = stage(floor(S.cream, M.orange), desk, at(me.root, 1.12, 0.92, 0.4), penny, sign, at(pile, 0.5, 0, 1.36));
    let shown = '';
    return {
      root, wall: null, need: [3.92, 3.5], pose: 2.6,
      frame(t, api) {
        const p = t % 8, into = clamp((p - 0.5) / 0.8), back = clamp((p - 2.5) / 0.9), hit = hump(p, 1.28, 1.6), open = seg(p, 2.3, 2.6) * (1 - seg(p, 5, 5.5));
        /* bot -> till -> bot */
        const hand = [0.5, 0.78, 0.95], mouth = [-0.5, 1.52, 0.55], from = back > 0 ? [-0.42, 0.98, 1.1] : hand, to = back > 0 ? hand : mouth, q = back > 0 ? back : into, e = back > 0 ? ease(q) : q;
        penny.visible = (p < 1.3 && p > 0.1) || (p > 2.5 && p < 7.6);
        at(penny, mix(from[0], to[0], e), mix(from[1], to[1], e) + Math.sin(q * PI) * (back > 0 ? 0.95 : 0.6) + (q === 0 || q === 1 ? Math.sin(t * 3) * 0.03 : 0), mix(from[2], to[2], e));
        penny.rotation.set(PI / 2 + (q > 0 && q < 1 ? q * PI * 4 : 0), 0, Math.sin(t * 2) * 0.25); penny.scale.setScalar(clamp(Math.min(p * 6, (7.6 - p) * 6), 0.01, 1));
        till.scale.set(1 + hit * 0.05, 1 - hit * 0.09, 1); screen.rotation.z = hit * 0.06; drawer.position.z = 0.42 + open * 0.52;
        keys.forEach((k, i) => { k.position.z = 0.06 - (p > 1.3 && p < 2.4 && Math.floor(p * 11) % 12 === (i * 5) % 12 ? 0.035 : 0); });
        const on = p > 1.35 && p < 7.4 ? 1 : 0, blink = on && p < 2.2 && Math.floor(p * 8) % 2 ? 1 : 0, key = `${on}${blink}`; if (key !== shown) { shown = key; face.redraw(on, blink); }
        const up = Math.floor(clamp((p - 1.6) / 1.3) * 14) / 14, tear = seg(p, 5.9, 7.3);       // printed in small steps, then torn off
        bill.visible = up > 0 && tear < 1; at(bill, 0.5 + tear * 0.5, 0.06 + up * 0.86 + Math.sin(tear * PI) * 0.7 - tear * 0.5, 0.0 + tear * 0.7); bill.rotation.set(-0.12 - tear * 1.1, 0, Math.sin(tear * 9) * 0.35 + Math.sin(t * 2.2) * 0.02 * up); bill.scale.setScalar(1 - tear * 0.55);
        sign.rotation.z = Math.sin(t * 1.3) * 0.03;
        me.root.position.y = 0.92 + Math.sin(t * 1.7) * 0.05; me.frame(t, api, { x: p < 5.4 ? -0.75 : 0, y: p < 1.5 ? 0.1 : 0.2, yaw: p < 5.2 ? -0.5 : -0.15 });
      },
    };
  },

  /* sign-up forms go in at the top and come out as noodles */
  shredder() {
    const me = actor(1.18, [[0.5, 'point'], [2.7, 'cheer'], [4.6, 'no'], [6.7, 'cheer']]);
    const W = 1.15, body = group(box(W + 0.3, 0.86, 0.62, 0.12, M.white), at(box(W + 0.32, 0.12, 0.64, 0.05, M.orange), 0, 0.33), at(box(W, 0.05, 0.12, 0.02, M.ink), 0, 0.425, 0));
    const led = lamp(0x3fe08a), light = at(cyl(0.045, 0.03, led, 24), 0.5, -0.02, 0.32); light.rotation.x = PI / 2;
    const knob = at(cyl(0.1, 0.07, S.slate, 32), -0.5, -0.02, 0.33); knob.rotation.x = PI / 2; const mark = at(box(0.025, 0.1, 0.02, 0.008, M.amber), -0.5, 0.0, 0.375);
    const label = at(print(0.62, 0.2, words('SHREDDER', '#8b7f92', 700)), 0, -0.02, 0.316), vents = [0, 1, 2, 3].map((i) => at(box(0.5, 0.025, 0.02, 0.008, S.slate), 0, -0.2 - i * 0.055, 0.31));
    body.add(light, knob, mark, label, ...vents);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, roughness: 0.1, clearcoat: 1, depthWrite: false }), bin = slab(W + 0.2, 0.68, 0.54, 0.08, glass); bin.castShadow = false; bin.renderOrder = 3;
    const legs = [-1, 1].flatMap((x) => [-1, 1].map((z) => at(cyl(0.05, 0.1, S.slate, 20), x * 0.58, 0.05, z * 0.2))), sides = [-1, 1].map((x) => at(box(0.07, 0.72, 0.5, 0.02, M.white), x * 0.7, 0.45, 0));
    const machine = group(at(body, 0, 1.24), at(bin, 0, 0.46), ...legs, ...sides, at(box(W + 0.36, 0.06, 0.58, 0.03, M.white), 0, 0.1));
    const form = (draw) => { const f = paper(0.92, 0.84, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w, h, w * 0.05); g.fill(); g.strokeStyle = '#e3dbe8'; g.lineWidth = 5; g.stroke(); draw(g, w, h); }, 420); return f; };
    const field = (g, w, h, y, s, value) => { g.fillStyle = '#f0ebf3'; g.beginPath(); g.roundRect(w * 0.09, h * y, w * 0.82, h * 0.14, h * 0.035); g.fill(); text(g, s, w * 0.13, h * (y + 0.073), h * 0.056, value ? '#1d1220' : '#8b7f92'); };
    const button = (g, w, h, s) => { g.fillStyle = '#ff6b1a'; g.beginPath(); g.roundRect(w * 0.09, h * 0.76, w * 0.82, h * 0.16, h * 0.08); g.fill(); text(g, s, w / 2, h * 0.843, h * 0.07, '#fff', { align: 'center', weight: 700 }); };
    const forms = [
      form((g, w, h) => { text(g, 'Create an account', w * 0.09, h * 0.14, h * 0.088, '#1d1220', { weight: 700 }); field(g, w, h, 0.24, 'Email'); field(g, w, h, 0.41, 'Password'); field(g, w, h, 0.58, 'Phone number'); button(g, w, h, 'Sign up'); }),
      form((g, w, h) => { text(g, 'Who are you?', w * 0.09, h * 0.14, h * 0.088, '#1d1220', { weight: 700 }); g.fillStyle = '#dcc9ec'; g.beginPath(); g.arc(w * 0.24, h * 0.42, h * 0.15, 0, 7); g.fill(); g.fillStyle = '#6a2f9e'; g.beginPath(); g.arc(w * 0.24, h * 0.38, h * 0.055, 0, 7); g.ellipse(w * 0.24, h * 0.51, h * 0.1, h * 0.055, 0, Math.PI, 0); g.fill(); [0.32, 0.42, 0.52].forEach((y, i) => { g.fillStyle = '#e9e2ee'; g.beginPath(); g.roundRect(w * 0.46, h * (y - 0.03), w * (0.44 - i * 0.09), h * 0.055, 9); g.fill(); }); button(g, w, h, 'Continue'); }),
    ];
    const stripMat = [M.white, plastic(0xf0ebf3), plastic(0xffb27f), plastic(0xe4d6ef)], N = 13, strips = Array.from({ length: N }, (_, i) => { const s = solid(new THREE.PlaneGeometry(0.052, 1, 1, 10).translate(0, -0.5, 0), stripMat[i % 4].clone()); s.material.side = THREE.DoubleSide; s.receiveShadow = false; return s; });
    const heap = new THREE.Group(); let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) { const c = solid(new THREE.TorusGeometry(0.07 + rnd() * 0.09, 0.013, 5, 18, PI * (0.7 + rnd())), stripMat[i % 4]); at(c, (rnd() - 0.5) * 1.02, 0.16 + rnd() * rnd() * 0.24, (rnd() - 0.5) * 0.34); c.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); heap.add(c); }
    const crumbs = Array.from({ length: 10 }, (_, i) => box(0.06, 0.06, 0.012, 0.01, stripMat[i % 4]));
    machine.add(heap, ...strips, ...forms, ...crumbs); at(machine, -0.62, 0, 0.05); machine.rotation.y = 0.26;
    const plant = at(group(cyl(0.19, 0.26, M.orange, 40, 0.14), ...[-0.9, -0.35, 0.2, 0.75].map((a, i) => { const l = solid(new THREE.SphereGeometry(0.13, 20, 16), S.mint); l.scale.set(0.42, 1.5, 0.22); l.rotation.set(0.2, i, a); return at(l, Math.sin(-a) * 0.14, 0.27 + Math.cos(a) * 0.09); })), -1.42, 0.13, 0.82);
    const root = stage(floor(M.white, S.deep), machine, plant, at(me.root, 1.02, 0.98, 0.42));
    return {
      root, wall: null, need: [3.92, 3.5], pose: 1.75,
      frame(t, api) {
        const p = t % 8, turn = p < 4 ? 0 : 1, q = p % 4, drop = seg(q, 0.1, 0.8), feed = clamp((q - 1.15) / 1.35), busy = feed > 0 && feed < 1, shake = busy && !api.still ? Math.sin(t * 60) * 0.008 : 0;
        forms.forEach((f, i) => { f.visible = i === turn && feed < 1; at(f, shake * 1.4, mix(3.4, 2.13, drop) + Math.sin(clamp((q - 0.8) / 0.35) * PI) * 0.05 - feed * 0.86, 0); f.rotation.set(0, (1 - drop) * 1.1, (1 - drop) * 0.35); f.scale.setScalar(Math.max(0.01, Math.min(1, q * 5))); });
        body.position.set(shake, 1.24 + shake * 0.6, 0); led.color.set(busy ? 0xff5a2a : 0x3fe08a); led.emissive.copy(led.color); mark.rotation.z = busy ? -0.8 : 0;
        const fall = clamp((q - 2.5) / 0.5);
        strips.forEach((s, i) => { const len = clamp(feed * 1.1 - (i % 3) * 0.05) * 0.5; s.visible = len > 0.01 && fall < 1; at(s, (i - (N - 1) / 2) * 0.07, 0.8 - fall * fall * 0.42, 0.06 + (i % 3 - 1) * 0.05); s.scale.set(1, len * (1 - fall * 0.6), 1); s.rotation.set(Math.sin(t * 9 + i) * 0.1, Math.sin(i * 2.1) * 0.5, Math.sin(t * 7 + i * 1.7) * 0.07); });
        heap.position.y = Math.sin(clamp((q - 2.75) / 0.4) * PI) * 0.05; heap.scale.y = 1 + 0.12 * Math.sin(clamp((q - 2.7) / 1.2) * PI);
        crumbs.forEach((c, i) => { const v = (q - 1.3 - i * 0.12) / 0.8; c.visible = v > 0 && v < 1; at(c, Math.sin(i * 2.3) * (0.15 + v * 0.6), 1.7 + Math.sin(v * PI) * 0.5 - v * 0.25, 0.1 + v * 0.45); c.rotation.set(t * 8 + i, t * 6, i); });
        plant.rotation.z = shake * 2; me.root.position.y = 0.98 + Math.sin(t * 1.7) * 0.05;
        me.frame(t, api, { x: q > 2.9 ? 0 : -0.8, y: q < 0.9 ? -0.35 : 0.15, yaw: q > 2.9 ? -0.2 : -0.5 });
      },
    };
  },

  /* an installer box turns up and is sent away: one small piece in the browser does it all */
  laptop() {
    const me = actor(1.16, [[1.0, 'no'], [2.15, 'flip'], [3.3, 'wave'], [6.3, 'cheer']]);
    const base = group(box(1.78, 0.09, 1.14, 0.05, steel), at(box(1.62, 0.02, 0.56, 0.03, S.slate), 0, 0.045, -0.16), at(box(0.5, 0.012, 0.3, 0.03, plastic(0xb9b1c1)), 0, 0.046, 0.33));
    const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.105, 0.03, 0.095), M.ink, 13 * 4 + 1), m4 = new THREE.Matrix4(); let n = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) cap.setMatrixAt(n++, m4.makeTranslation(-0.72 + c * 0.12, 0.065, -0.35 + r * 0.115)); cap.setMatrixAt(n, m4.makeScale(5, 1, 1).setPosition(0, 0.065, 0.11)); cap.castShadow = true; base.add(cap);
    let clock = 2.6, seen = -1; const view = document.createElement('canvas'); view.width = 480; view.height = 270;
    const face = print(1.66, 1.02, (g, w, h, on = 0, prog = 0) => {
      const u = h / 100; g.fillStyle = '#eef1f8'; g.beginPath(); g.roundRect(0, 0, w, h, 3 * u); g.fill(); g.fillStyle = '#cfdcf5'; g.beginPath(); g.roundRect(0, 0, w, 9 * u, [3 * u, 3 * u, 0, 0]); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4 * u, 2 * u, 44 * u, 7.2 * u, [2 * u, 2 * u, 0, 0]); g.fill(); text(g, 'Paper crane at dusk', 11 * u, 5.8 * u, 3.4 * u, '#33283a'); g.fillStyle = '#ff6b1a'; g.beginPath(); g.arc(7.6 * u, 5.7 * u, 1.6 * u, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(0, 9 * u, w, 11 * u); g.fillStyle = '#e6eaf3'; g.beginPath(); g.roundRect(18 * u, 11 * u, w - 46 * u, 7 * u, 3.5 * u); g.fill(); text(g, 'example.com/crane', 22 * u, 14.7 * u, 3.4 * u, '#6b6274');
      g.fillStyle = on ? '#ff6b1a' : '#d8dce6'; g.beginPath(); g.roundRect(w - 23 * u, 10.2 * u, 8.6 * u, 8.6 * u, 2.4 * u); g.fill(); g.fillStyle = '#b9b3c2'; g.beginPath(); g.arc(w - 7 * u, 14.5 * u, 3.2 * u, 0, 7); g.fill();
      const fx = 7 * u, fy = 25 * u, fw = w - 14 * u, fh = 62 * u; g.save(); g.beginPath(); g.roundRect(fx, fy, fw, fh, 3 * u); g.clip(); drawFilm(view.getContext('2d'), 480, 270, clock); g.drawImage(view, 0, 20, 480, 230, fx, fy, fw, fh); if (!on) { g.fillStyle = 'rgba(20,8,30,.5)'; g.fillRect(fx, fy, fw, fh); } g.restore();
      g.fillStyle = '#dcd5e2'; g.beginPath(); g.roundRect(7 * u, 91.5 * u, fw, 3.6 * u, 1.8 * u); g.fill(); if (prog > 0.02) { g.fillStyle = prog >= 1 ? '#3fbf7f' : '#ff9e1b'; g.beginPath(); g.roundRect(7 * u, 91.5 * u, fw * prog, 3.6 * u, 1.8 * u); g.fill(); }
    }, 330);
    face.material.emissive = new THREE.Color(0xffffff); face.material.emissiveMap = face.material.map; face.material.emissiveIntensity = 0.55;
    const lid = at(group(at(box(1.78, 1.14, 0.06, 0.06, steel), 0, 0.57, -0.03), at(box(1.74, 1.1, 0.02, 0.05, M.ink), 0, 0.57, 0.004), at(face, 0, 0.57, 0.016)), 0, 0.04, -0.56); lid.rotation.x = -0.24;
    const laptop = at(group(at(base, 0, 0.05), lid), -0.62, 0, 0.2); laptop.rotation.y = 0.34;
    const piece = icon('puzzle-piece', 0.46, M.orange, 0.13), done = icon('file-video', 0.56, M.orange, 0.13);
    /* the parcel nobody ordered */
    const flap = (w, d, x, z, rx, rz) => { const f = at(new THREE.Group(), x, 0.31, z); f.add(at(box(w, d, 0.025, 0.01, S.card), 0, d / 2)); f.rotation.set(rx, 0, rz); return f; };
    const parcel = group(box(0.78, 0.62, 0.66, 0.02, S.card), at(box(0.7, 0.02, 0.58, 0.01, S.cardIn), 0, 0.3), flap(0.74, 0.3, 0, 0.32, 1.05, 0), flap(0.74, 0.3, 0, -0.32, -0.75, 0), flap(0.6, 0.26, 0.38, 0, 0, -0.95), flap(0.6, 0.26, -0.38, 0, 0, 0.95));
    parcel.children.slice(4).forEach((f) => { f.children[0].rotation.y = PI / 2; });
    const disc = at(cyl(0.25, 0.02, new THREE.MeshPhysicalMaterial({ color: 0xe9d8ff, roughness: 0.12, metalness: 0.5, iridescence: 1, iridescenceIOR: 1.8 }), 56), 0.04, 0.42, 0); disc.rotation.set(1.2, 0, 0.3); const hub = at(cyl(0.05, 0.03, M.ink, 24), 0.04, 0.42, 0.0); hub.rotation.copy(disc.rotation);
    parcel.add(disc, hub, at(print(0.64, 0.34, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill(); text(g, 'COMPANION APP', w / 2, h * 0.32, h * 0.2, '#1d1220', { align: 'center', weight: 700 }); text(g, 'setup, 1 of 14', w / 2, h * 0.68, h * 0.18, '#8b7f92', { align: 'center' }); }, 420), 0, -0.02, 0.334));
    const dust = Array.from({ length: 7 }, () => ball(0.07, M.white)), mug = at(group(cyl(0.13, 0.27, M.rose, 40), at(cyl(0.11, 0.02, S.woodDark, 32), 0, 0.13)), -1.4, 0.14, 0.95), ear = solid(new THREE.TorusGeometry(0.075, 0.022, 12, 28), M.rose); mug.add(at(ear, -0.15, 0));
    const root = stage(floor(M.white, M.orange), laptop, at(me.root, 0.92, 1.12, -0.25), parcel, piece, done, mug, ...dust);
    const chest = [0.92, 0.86, 0.16], port = [-0.12, 1.32, -0.02];
    return {
      root, wall: null, need: [3.92, 3.5], pose: 5.2,
      frame(t, api) {
        const p = t % 8, come = seg(p, 0.05, 0.9), go = clamp((p - 2.4) / 0.95), fly = clamp((p - 3.7) / 0.85), on = p > 4.55 && p < 7.7, prog = clamp((p - 4.8) / 1.3), out = clamp((p - 6.15) / 0.8);
        parcel.visible = go < 1 && p > 0.05; at(parcel, mix(3.2, 1.05, come) + go * 2.4, 0.33 + Math.abs(Math.sin(come * PI * 3)) * 0.12 * (1 - come) + Math.sin(go * PI * 0.62) * 1.7, 1.08 + go * 0.4); parcel.rotation.set(-go * 5, -0.35, -go * 3.4 + Math.sin(come * 9) * 0.05 * (1 - come)); parcel.scale.setScalar(1 - go * 0.45);
        dust.forEach((d, i) => { const v = (p - 2.4 - i * 0.02) / 0.6; d.visible = v > 0 && v < 1; at(d, 1.0 + Math.cos(i * 0.9) * v * 0.7, 0.06 + v * 0.16, 1.05 + Math.sin(i * 0.9) * v * 0.6); d.scale.setScalar(Math.max(0.01, (1 - v) * 1.1)); });
        piece.visible = p > 3.35 && p < 4.6; at(piece, mix(chest[0], port[0], ease(fly)), mix(chest[1], port[1], ease(fly)) + Math.sin(fly * PI) * 0.75, mix(chest[2] + 0.35, port[2], ease(fly))); piece.rotation.set(0, fly * PI * 2 + 0.2, Math.sin(t * 5) * 0.12 * (1 - fly)); piece.scale.setScalar(Math.max(0.01, pop(p, 3.35, 9) * mix(1, 0.32, ease(fly))));
        const click = hump(p, 4.5, 4.8); lid.rotation.x = -0.24 - click * 0.07;
        done.visible = out > 0 && p < 7.8; at(done, mix(-0.6, -0.3, ease(out)), mix(0.75, 0.52, ease(out)) + Math.sin(out * PI) * 0.7, mix(0, 1.35, ease(out))); done.rotation.set(-0.1, out * PI * 2 + Math.sin(t * 2) * 0.1, 0); done.scale.setScalar(Math.max(0.01, Math.min(1, out * 4, (7.8 - p) * 5)));
        if (on && !api.still) clock += api.dt; const step = on || p < 0.2 ? Math.floor(t * 15) : -2; if (step !== seen) { seen = step; face.redraw(on ? 1 : 0, on ? prog : 0); }
        me.root.position.set(0.92, 1.12 + Math.sin(t * 1.7) * 0.05, -0.25); me.frame(t, api, { x: p < 2.6 ? 0.25 : p < 3.4 ? 0.8 : -0.7, y: p < 2.6 ? 0.5 : 0.2, yaw: p < 3.4 ? 0.05 : -0.4 });
      },
    };
  },
};
