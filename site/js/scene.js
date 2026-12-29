/* The 3D layer: one transparent canvas over the page, holding the bot and the
   video pieces. The page lays out invisible .perch boxes; the bot flies to
   whichever one is most in view, so CSS decides where it has room. */
import * as THREE from './vendor/three.module.min.js';
import { createBot, studioEnvironment, superball, BOT_HEIGHT } from './bot.js';
import { drawStill, ready } from './film.js';
import { icon, slab } from './shapes.js';
import { t as words } from './words.js';

/* the app tiles that circle the bot: icon, tile colour, icon colour */
const SERVICES = [['vimeo-v', 0x17b1e7], ['twitch', 0x8b3dff], ['reddit-alien', 0xffffff, 0xff4500], ['tiktok', 0x111014], ['instagram', 0xe5337b], ['x-twitter', 0xffffff, 0x111014], ['facebook-f', 0x0866ff], ['dailymotion', 0x12284c]];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function startScene({ canvas, still, bubble }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer); scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight(0xffffff, 1.55); key.position.set(-2.5, 3.5, 5);
  const rim = new THREE.DirectionalLight(0xffa066, 1.5); rim.position.set(3, 1, -3);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0xd8c8d8, 0.55));

  const FOV = 18, DIST = 12, camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60); // a long lens keeps the edges undistorted
  camera.position.z = DIST;
  const viewH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let vw = 1, vh = 1, unit = 1;                                       // unit: world size of one CSS pixel
  const place = (obj, x, y, z = 0) => { const f = (DIST - z) / DIST; obj.position.set((x - vw / 2) * unit * f, (vh / 2 - y) * unit * f, z); };
  function resize() {
    vw = document.documentElement.clientWidth; vh = window.innerHeight; unit = viewH / vh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, vw < 700 ? 1.75 : 2));
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener('resize', resize);

  const bot = createBot(); scene.add(bot.root);

  /* ---- video pieces ---- */
  const COLS = 32, ROWS = 18, N = COLS * ROWS;
  const tileGeo = superball(0.5, 0.5, 0.16, 7, 12), tileMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const frameTiles = new THREE.InstancedMesh(tileGeo, tileMat, N);
  frameTiles.frustumCulled = false; scene.add(frameTiles);
  const gloss = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const apps = SERVICES.map(([name, tile, ink = 0xffffff], i) => {
    const g = new THREE.Group(), glyph = icon(name, 0.56, gloss(ink), 0.12, 0.5); glyph.position.z = 0.14;
    g.add(slab(1, 1, 0.24, 0.27, gloss(tile)), glyph); g.userData = { x: 0, y: 0, s: 0, ring: i % 2, a: i / SERVICES.length * Math.PI * 2, fresh: true }; scene.add(g); return g;
  });
  const col = new THREE.Color(0x1d1220); for (let i = 0; i < N; i++) frameTiles.setColorAt(i, col);
  ready.then(() => {
    const c = document.createElement('canvas'); c.width = COLS * 8; c.height = ROWS * 8;
    const g = c.getContext('2d', { willReadFrequently: true }); drawStill(g, c.width, c.height);
    for (let i = 0; i < N; i++) {
      const d = g.getImageData((i % COLS) * 8 + 4, Math.floor(i / COLS) * 8 + 4, 1, 1).data;
      frameTiles.setColorAt(i, col.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace));
    }
    frameTiles.instanceColor.needsUpdate = true;
  });
  const dummy = new THREE.Object3D();
  let lines, stage, frameBox, perches;
  function rebind() {   // after a page change
    lines = document.querySelector('.lines'); stage = document.querySelector('[data-stage]'); frameBox = document.querySelector('[data-frame]');
    perches = [...document.querySelectorAll('[data-perch]')];
  }
  rebind();
  /* two tilted orbits around the bot, wherever it goes in the first and last scenes */
  function updateApps(now, dt) {
    const out = ['hero', 'end', 'held'].includes(cur.id);
    for (const g of apps) {
      const u = g.userData, a = u.a + now * (still ? 0 : u.ring ? -0.2 : 0.26), far = Math.sin(a), rx = Math.min(cur.h * (u.ring ? 0.49 : 0.45), vw * 0.41);
      let x = cur.x + Math.cos(a) * rx, y = cur.y + cur.h * (0.02 + far * (u.ring ? 0.3 : 0.2) + Math.cos(a) * (u.ring ? 0.2 : -0.16) + Math.sin(now * 1.3 + u.a * 3) * (still ? 0 : 0.015));
      x = Math.min(x, vw - cur.h * 0.07);
      const away = Math.hypot(x - pointer.px, y - pointer.py), reach = cur.h * 0.2;       // tiles shy away from the cursor
      if (pointer.seen && !still && away < reach) { const push = (reach - away) / (away || 1) * 0.8; x += (x - pointer.px) * push; y += (y - pointer.py) * push; }
      const k = still || u.fresh ? 1 : 1 - Math.exp(-dt * (4.5 + u.ring * 2)); u.fresh = false;
      u.x += (x - u.x) * k; u.y += (y - u.y) * k; u.s += ((out ? 1 : 0) - u.s) * (still ? 1 : 1 - Math.exp(-dt * 5));
      g.visible = u.s > 0.01; if (!g.visible) continue;
      place(g, u.x, u.y, far * 1.5); g.scale.setScalar(cur.h * (vw < 700 ? 0.135 : 0.118) * unit * u.s);
      g.rotation.set(Math.sin(now * 0.9 + u.a) * 0.22, Math.sin(now * 0.7 + u.a * 2) * 0.5 + (u.x - cur.x) / (rx * 4), Math.sin(now * 0.8 + u.a * 5) * 0.16);
    }
  }

  function updateTiles(now) {
    if (!stage) { frameTiles.visible = false; return; }
    const s = stage.getBoundingClientRect(), f = frameBox.getBoundingClientRect();
    frameTiles.visible = s.top < vh && s.bottom > 0;
    if (!frameTiles.visible) return;
    const p = still ? 1 : clamp(-s.top / Math.max(1, s.height - vh), 0, 1), build = clamp((p - 0.12) / 0.62, 0, 1), seal = ease((p - 0.78) / 0.12);
    stage.style.setProperty('--p', p.toFixed(4));
    stage.dataset.step = build < 0.12 ? 0 : seal < 0.5 ? 1 : 2;
    const l = lines.getBoundingClientRect(), out = still ? 0 : ease((p - 0.9) / 0.06); // the finished frame gives way to the playing film
    tileMat.transparent = out > 0; tileMat.opacity = 1 - out; frameTiles.visible = !still && out < 1;
    const cell = f.width / COLS, enter = still ? 1 : ease((vh - s.top) / vh);
    for (let i = 0; i < N; i++) {
      const cx = i % COLS, cy = Math.floor(i / COLS), order = (cx * ROWS + cy) / N;
      const t = ease((build * 1.35 - order) / 0.35), a = rand(i, 1) * 6.283 + now * (0.06 + rand(i, 2) * 0.1), r = 0.25 + rand(i, 3) * 0.75;
      const sx = f.left + f.width / 2 + Math.cos(a) * r * Math.max(f.width, vw * 0.8) * 0.62, sy = f.top + f.height / 2 + Math.sin(a) * r * vh * 0.52;
      const z = mix(-1.1 - rand(i, 4) * 2.4, 0, t) + Math.sin(t * Math.PI) * 0.9;     // loose pieces stay behind the bot
      const px = mix(sx, f.left + (cx + 0.5) * cell, t), py = mix(sy, f.top + (cy + 0.5) * cell, t);
      const off = Math.max(l.left - px, px - l.right, l.top - py, py - l.bottom), clear = t > 0.98 ? 1 : clamp((off - 6) / 46, 0, 1); // and off the words
      place(dummy, px, py, z);
      dummy.scale.setScalar(cell * unit * enter * clear * mix(0.6 + rand(i, 5) * 0.7, mix(0.88, 1.02, seal), t));
      const q = 1 - t; dummy.rotation.set((now * 0.5 + i) * q, (now * 0.4 + i * 1.7) * q, i * q);
      dummy.updateMatrix(); frameTiles.setMatrixAt(i, dummy.matrix);
    }
    frameTiles.instanceMatrix.needsUpdate = true;
  }

  /* ---- flight ---- */
  const pointer = { x: 0, y: 0, px: 0, py: 0, seen: false };
  addEventListener('pointermove', (e) => { pointer.x = e.clientX / vw * 2 - 1; pointer.y = e.clientY / vh * 2 - 1; pointer.px = e.clientX; pointer.py = e.clientY; pointer.seen = e.pointerType === 'mouse'; }, { passive: true });

  let errand = null; // { el, until, dx, dy, h }: a temporary place to be, used by the demo
  function target() {
    if (held) return { id: 'held', x: held.x, y: held.y, h: held.h, turn: 0 };
    if (errand) {
      const r = errand.el.getBoundingClientRect();
      return { id: 'errand', x: r.left + r.width * errand.fx, y: r.top + r.height * errand.fy, h: errand.h, turn: errand.turn || 0 };
    }
    let best = null, score = -1;
    for (const el of perches) {
      const r = el.getBoundingClientRect(); if (!r.height) continue;
      const seen = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh);
      const v = seen * 2 - Math.abs(r.top + r.height / 2 - vh / 2) / vh + (el.dataset.perch === cur.id ? 0.12 : 0);
      if (seen > 0.35 && v > score) { score = v; best = { id: el.dataset.perch, x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.min(r.height, r.width * 1.24), turn: +el.dataset.turn || 0 }; }
    }
    // nothing free on screen: tuck in at the edge and peek out
    return best || { id: 'peek', x: vw < 700 ? vw + 8 : vw - 4, y: vh * 0.74, h: vw < 700 ? 96 : 150, turn: -0.55 };
  }
  let held = null; // set while someone is carrying the bot
  const cur = { id: '', x: 0, y: 0, h: 100, vx: 0, vy: 0, vh: 0, yaw: 0, bank: 0, speed: 0 };
  { const t = target(); Object.assign(cur, { x: still ? t.x : vw * 0.62, y: still ? t.y : vh * 1.25, h: t.h, yaw: t.turn }); }

  const now = () => performance.now() / 1000;
  let pokes = 0, lastPoke = 0, bubbleUntil = 0, idleAt = now() + 5;
  function say(text, seconds = 2.2) { bubble.textContent = words(text); bubble.classList.add('on'); bubbleUntil = now() + seconds; }
  const act = (name) => bot.play(name, now());
  const over = (x, y) => Math.hypot((x - cur.x) / 0.8, y - cur.y) < cur.h * 0.44;
  const interactive = 'a, button, input, summary, label, [role=button]';
  addEventListener('pointerdown', (e) => {
    if (still || e.pointerType !== 'mouse' || e.button || e.target.closest(interactive) || !over(e.clientX, e.clientY)) return;
    e.preventDefault(); held = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, h: cur.h, moved: false };
  });
  addEventListener('pointermove', (e) => {
    if (!held) return;
    held.x = e.clientX; held.y = e.clientY;
    if (!held.moved && Math.hypot(held.x - held.x0, held.y - held.y0) > 8) { held.moved = true; document.documentElement.classList.add('held'); bot.state.mood = 'wow'; bot.state.until = Infinity; }
  }, { passive: true });
  let dropped = 0;
  const letGo = () => {
    if (!held) return;
    if (held.moved) { dropped = now(); bot.state.until = 0; say('Wheee!'); act('flip'); }
    held = null; document.documentElement.classList.remove('held');
  };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('blur', letGo);
  addEventListener('click', (e) => {
    if (now() - dropped < 0.2) return;
    if (e.target.closest(interactive) || !over(e.clientX, e.clientY)) return;
    const t = now(); pokes = t - lastPoke < 3 ? pokes + 1 : 1; lastPoke = t; idleAt = t + 6;
    if (pokes >= 5) { act('dizzy'); say('Whoa. Everything is spinning.'); pokes = 0; }
    else { act(pokes % 2 ? 'flip' : 'cheer'); say(['Hey! That tickles.', 'Again!', 'Wheee!', 'Careful now…'][pokes - 1]); }
    cur.vy -= 420;
  });
  addEventListener('pointermove', (e) => { document.documentElement.classList.toggle('on-bot', over(e.clientX, e.clientY) && !e.target.closest?.(interactive)); }, { passive: true });

  let slow = 0, frames = 0;
  let last = performance.now(), scrollY0 = window.scrollY, elapsed = 0, visited = '';
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min((ms - last) / 1000, 0.05); last = ms; elapsed += dt;
    if (frames < 150 && ++frames > 30 && dt > 0.026) slow++;                       // a weak GPU gets a smaller picture, not a slower one
    if (frames === 150 && slow > 60) { frames++; renderer.setPixelRatio(1); renderer.setSize(vw, vh, false); }
    const time = now(), to = target();
    if (errand && time > errand.until) errand = null;

    // travel with the page while parked, then spring towards the target
    const dy = window.scrollY - scrollY0; scrollY0 = window.scrollY;
    const parked = to.id === cur.id && to.id !== 'peek' && !held;
    if (to.id !== cur.id) { cur.id = to.id; arrive(to.id); }
    if (still) { cur.x = to.x; cur.y = to.y; cur.h = to.h; cur.yaw = to.turn; }
    else {
      if (parked) cur.y -= dy * 0.9;
      const wander = to.id === 'peek' || to.id === 'errand' || held ? 0 : to.h * 0.05;
      const tx = to.x + Math.sin(time * 0.61) * wander, ty = to.y + Math.sin(time * 0.93 + 1) * wander * 0.8;
      const K = held ? 190 : 30, C = held ? 22 : 10, steps = 3;
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        cur.vx += ((tx - cur.x) * K - cur.vx * C) * h; cur.vy += ((ty - cur.y) * K - cur.vy * C) * h; cur.vh += ((to.h - cur.h) * 34 - cur.vh * 11.6) * h;
        cur.x += cur.vx * h; cur.y += cur.vy * h; cur.h += cur.vh * h;
      }
      const sp = clamp((Math.hypot(cur.vx, cur.vy) - 60) / 1300, 0, 1);
      cur.speed += (sp - cur.speed) * Math.min(1, dt * 7);
      const heading = clamp(cur.vx / 700, -1, 1) * 0.95;
      cur.yaw += (mix(to.turn, heading, Math.min(1, cur.speed * 2.2)) - cur.yaw) * Math.min(1, dt * 6);
      cur.bank += (clamp(-cur.vx / 2400, -0.42, 0.42) - cur.bank) * Math.min(1, dt * 7);
    }

    if (!still && time > idleAt) { idleAt = time + 6 + Math.random() * 6; if (!bot.state.act && cur.speed < 0.1 && cur.id !== 'peek') act(['wave', 'cheer', 'flip', 'wave'][Math.floor(Math.random() * 4)]); }
    const look = pointer.seen && !still
      ? { x: clamp((pointer.px - cur.x) / (vw * 0.42), -1, 1), y: clamp((pointer.py - cur.y + cur.h * 0.2) / (vh * 0.5), -1, 1) }
      : { x: still ? 0 : Math.sin(time * 0.5) * 0.35, y: still ? 0 : Math.sin(time * 0.37) * 0.2 };

    place(bot.root, cur.x, cur.y); bot.root.scale.setScalar(cur.h * unit / BOT_HEIGHT); bot.root.rotation.z = cur.bank + (still ? 0 : Math.sin(time * 1.1) * 0.03);
    bot.update(time, dt, { look, speed: cur.speed, yaw: cur.yaw, still });
    updateTiles(elapsed); updateApps(elapsed, dt);

    if (time > bubbleUntil) bubble.classList.remove('on');
    const bw = bubble.offsetWidth;
    bubble.style.transform = `translate(${clamp(cur.x - bw / 2, 12, vw - bw - 12)}px, ${Math.max(10, cur.y - cur.h * 0.56 - 44)}px)`;
    renderer.render(scene, camera);
  }

  /* what it does on reaching a section for the first time */
  function arrive(id) {
    if (still || visited.includes(`|${id}|`)) return;
    visited += `|${id}|`;
    const first = { hero: ['wave', 1500], demo: ['point', 1100], features: ['cheer', 1100], limits: ['no', 1000], end: ['wave', 1100] }[id] || (id.startsWith('top-') ? ['wave', 900] : id.startsWith('read-') ? ['point', 1200] : null);
    if (first) { idleAt = now() + 7; setTimeout(() => { if (cur.id !== id) return; act(first[0]); if (id === 'hero') say(pointer.seen || matchMedia('(hover: hover)').matches ? 'Hi! You can pick me up.' : 'Hi! Tap me.', 3.4); }, first[1]); }
  }
  requestAnimationFrame(frame);

  return {
    act, say,
    rebind() { rebind(); errand = null; scrollY0 = window.scrollY; if (!still) { cur.vy -= 260; act('flip'); } },
    /* fly to a point on an element (fx, fy are fractions of its box) for a while */
    visit(el, { fx = 0.5, fy = 0.5, h = 160, turn = 0, seconds = 1.5 }) { if (!still) errand = { el, fx, fy, h, turn, until: now() + seconds }; },
    release() { errand = null; },
  };
}
