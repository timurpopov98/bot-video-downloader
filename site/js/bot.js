/* The mascot, modelled in code. No model file: every part is a small piece of
   geometry on a joint, so it can wave, blink, look at things and shake its head.
   Units: the body's neck is the origin, y is up, the whole bot is about 1.6 tall. */
import * as THREE from './vendor/three.module.min.js';

export const BOT_HEIGHT = 1.62;
const BOT_MIDDLE = 0.05;

const SHELL = 0xf1eef3, DARK = 0x231c29, ORANGE = 0xf2702a, GLOW = '#ffc77d';

/* A rounded box / ball hybrid: n = 2 is an ellipsoid, larger n is squarer. */
export function superball(rx, ry, rz, n = 2.4, seg = 48) {
  const geo = new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7)));
  const p = geo.attributes.position, nor = geo.attributes.normal, v = new THREE.Vector3();
  const pow = (a, e) => Math.pow(Math.abs(a), e);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(Math.pow(pow(v.x / rx, n) + pow(v.y / ry, n) + pow(v.z / rz, n), -1 / n));
    p.setXYZ(i, v.x, v.y, v.z);
    v.set(Math.sign(v.x) * pow(v.x / rx, n - 1) / rx, Math.sign(v.y) * pow(v.y / ry, n - 1) / ry, Math.sign(v.z) * pow(v.z / rz, n - 1) / rz).normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

const spline = (pts, count) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(count);

export function createBot() {
  const shell = new THREE.MeshPhysicalMaterial({ color: SHELL, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.48 });
  const orange = new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.5 });
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  };

  const root = new THREE.Group();       // place, scale and bank this one
  const rig = new THREE.Group();        // turns
  rig.position.y = -BOT_MIDDLE; root.add(rig);

  /* ---- body ---- */
  const profile = spline([[0.2, 0.02], [0.255, -0.03], [0.302, -0.14], [0.332, -0.29], [0.31, -0.41], [0.235, -0.51], [0.12, -0.575], [0.001, -0.595]], 48);
  const body = mesh(new THREE.LatheGeometry(profile, 64), shell, rig); body.scale.z = 0.93;
  mesh(new THREE.CylinderGeometry(0.205, 0.235, 0.07, 48), dark, rig, 0, 0.012, 0).scale.z = 0.93;
  const radiusAt = (y) => {
    for (let i = 1; i < profile.length; i++) if (profile[i].y <= y) {
      const a = profile[i - 1], b = profile[i]; return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1));
    }
    return 0;
  };
  { // bib, download arrow and play mark: one decal wrapped around the chest
    const top = 0.0, bottom = -0.4, half = 1.15, c = document.createElement('canvas');
    c.width = 1024; c.height = 560;
    const g = c.getContext('2d'), k = 1390;               // pixels per unit
    const X = (x) => 512 + x * k, Y = (y) => (top - y) * c.height / (top - bottom);
    g.fillStyle = '#231c29'; g.beginPath();
    g.moveTo(X(-0.36), -10); g.lineTo(X(-0.36), Y(-0.022)); g.bezierCurveTo(X(-0.17), Y(-0.03), X(-0.17), Y(-0.095), X(-0.1), Y(-0.1));
    g.lineTo(X(0.1), Y(-0.1)); g.bezierCurveTo(X(0.17), Y(-0.095), X(0.17), Y(-0.03), X(0.36), Y(-0.022)); g.lineTo(X(0.36), -10); g.fill();
    g.strokeStyle = '#e8601c'; g.lineWidth = 17; g.lineCap = g.lineJoin = 'round';
    const cy = Y(-0.19);
    g.beginPath(); g.moveTo(512, cy - 52); g.lineTo(512, cy + 14); g.moveTo(482, cy - 14); g.lineTo(512, cy + 16); g.lineTo(542, cy - 14); g.stroke();
    g.beginPath(); g.moveTo(462, cy + 30); g.lineTo(462, cy + 44); g.quadraticCurveTo(462, cy + 56, 476, cy + 56); g.lineTo(548, cy + 56); g.quadraticCurveTo(562, cy + 56, 562, cy + 44); g.lineTo(562, cy + 30); g.stroke();
    g.fillStyle = g.strokeStyle = '#77717d'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(X(0.19) - 24, cy - 32); g.lineTo(X(0.19) + 30, cy); g.lineTo(X(0.19) - 24, cy + 32); g.closePath(); g.fill(); g.stroke();
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(1, 1, 40, 24), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * 2 * half, y = top + (p.getY(i) - 0.5) * (top - bottom), r = radiusAt(y) + 0.003;
      p.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r * 0.93);
    }
    geo.computeVertexNormals();
    mesh(geo, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), rig);
  }

  /* ---- head ---- */
  const head = new THREE.Group(); head.position.y = 0.03; rig.add(head);
  const skull = new THREE.Group(); skull.position.y = 0.3; head.add(skull);
  mesh(superball(0.418, 0.335, 0.375, 2.35, 64), shell, skull);
  const V = { rx: 0.364, ry: 0.28, rz: 0.235, n: 2.7, z: 0.155 };
  mesh(superball(V.rx * 1.018, V.ry * 1.022, V.rz * 0.985, V.n, 64), dark, skull, 0, 0, V.z);
  mesh(superball(V.rx, V.ry, V.rz, V.n, 64), new THREE.MeshPhysicalMaterial({ color: 0x0b080d, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 }), skull, 0, 0, V.z);

  const faceCanvas = document.createElement('canvas'); faceCanvas.width = 640; faceCanvas.height = 460;
  const f = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  {
    const w = 0.6, h = 0.431, geo = new THREE.PlaneGeometry(w, h, 30, 22), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, V.z + 0.004 + V.rz * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / V.rx), V.n) - Math.pow(Math.abs(y / V.ry), V.n)), 1 / V.n));
    }
    mesh(geo, new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, toneMapped: false, depthWrite: false }), skull).renderOrder = 2;
  }
  let drawn = '';
  /* mood: calm | happy | wow | no | dizzy; open 0..1; gx, gy -1..1 */
  function drawFace(mood, open, gx, gy) {
    gx = Math.round(gx * 28) / 28; gy = Math.round(gy * 20) / 20; // redraw only when it would show
    const id = `${mood}|${open.toFixed(1)}|${gx}|${gy}`;
    if (id === drawn) return; drawn = id;
    f.clearRect(0, 0, 640, 460); f.save(); f.translate(320 + gx * 34, 224 + gy * 24);
    f.fillStyle = f.strokeStyle = GLOW; f.shadowColor = '#ff4d0d'; f.shadowBlur = 38; f.lineCap = f.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = s * 168;
      f.beginPath();
      if (mood === 'happy') { f.lineWidth = 30; f.arc(x, 26, 52, Math.PI * 1.08, Math.PI * 1.92); f.stroke(); }
      else if (mood === 'dizzy') { f.lineWidth = 24; f.moveTo(x - 36, -36); f.lineTo(x + 36, 36); f.moveTo(x + 36, -36); f.lineTo(x - 36, 36); f.stroke(); }
      else {
        const w = mood === 'wow' ? 112 : 102, h = Math.max(14, (mood === 'wow' ? 176 : mood === 'no' ? 84 : 148) * open);
        f.roundRect(x - w / 2, -h / 2, w, h, Math.min(48, h / 2)); f.fill();
        if (mood === 'no') { f.shadowBlur = 0; f.globalCompositeOperation = 'destination-out'; f.beginPath(); f.moveTo(x - 80, -s * -34 - 74); f.lineTo(x + 80, -s * 34 - 74); f.lineTo(x + 80, -120); f.lineTo(x - 80, -120); f.fill(); f.globalCompositeOperation = 'source-over'; f.shadowBlur = 38; }
      }
    }
    f.lineWidth = 17; f.beginPath();
    if (mood === 'wow') f.ellipse(0, 92, 17, 22, 0, 0, 7);
    else if (mood === 'no') { f.moveTo(-28, 88); f.lineTo(28, 88); }
    else if (mood === 'dizzy') { f.moveTo(-40, 88); f.quadraticCurveTo(-20, 66, 0, 88); f.quadraticCurveTo(20, 110, 40, 88); }
    else if (mood === 'happy') f.arc(0, 58, 48, Math.PI * 0.12, Math.PI * 0.88);
    else f.arc(0, 52, 38, Math.PI * 0.16, Math.PI * 0.84);
    f.stroke(); f.restore(); faceTex.needsUpdate = true;
  }

  const earShape = (s) => {
    const h = new THREE.Shape(); h.moveTo(-0.135 * s, 0);
    h.bezierCurveTo(-0.15 * s, 0.13 * s, -0.1 * s, 0.265 * s, -0.035 * s, 0.285 * s);
    h.bezierCurveTo(0.03 * s, 0.3 * s, 0.13 * s, 0.14 * s, 0.155 * s, 0); h.closePath(); return h;
  };
  const extrude = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 24 });
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group(); ear.position.set(s * 0.272, 0.185, -0.03); ear.rotation.set(-0.1, s * -0.22, s * -0.3); ear.scale.x = s === 1 ? -1 : 1; skull.add(ear);
    mesh(extrude(earShape(0.86), 0.05, 0.042), shell, ear, 0, 0, -0.03);
    mesh(extrude(earShape(0.72), 0.012, 0.012), new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.55, side: THREE.DoubleSide }), ear, 0.001, 0.012, 0.053);
    return ear;
  });

  const antenna = new THREE.Group(); antenna.position.set(0, 0.318, 0); skull.add(antenna);
  mesh(superball(0.05, 0.036, 0.05, 2, 24), dark, antenna, 0, 0.004, 0);
  mesh(new THREE.CylinderGeometry(0.0085, 0.0105, 0.13, 12), dark, antenna, 0, 0.08, 0);
  const tip = mesh(new THREE.SphereGeometry(0.036, 24, 18), new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.4, emissive: 0xff6a1a, emissiveIntensity: 0.25 }), antenna, 0, 0.165, 0);

  /* ---- limbs ---- */
  const sleeve = new THREE.LatheGeometry(spline([[0.001, -0.035], [0.05, -0.045], [0.074, -0.09], [0.088, -0.17], [0.092, -0.225], [0.08, -0.25], [0.001, -0.25]], 30), 36);
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group(); arm.position.set(s * 0.292, -0.125, 0); rig.add(arm);
    mesh(new THREE.SphereGeometry(0.068, 24, 18), dark, arm);
    mesh(sleeve, shell, arm);
    mesh(new THREE.TorusGeometry(0.0895, 0.009, 10, 40), shell, arm, 0, -0.205, 0).rotation.x = Math.PI / 2;
    const stripe = mesh(new THREE.TorusGeometry(0.0835, 0.0055, 8, 30, 1.5), orange, arm, 0, -0.145, 0); stripe.rotation.set(Math.PI / 2, 0, s > 0 ? -0.75 : Math.PI - 0.75);
    const hand = new THREE.Group(); hand.position.y = -0.275; arm.add(hand);
    mesh(new THREE.SphereGeometry(0.066, 24, 18), dark, hand);
    for (let i = 0; i < 4; i++) {
      const a = i === 3 ? s * -1.25 : (i - 1) * 0.5;
      const finger = mesh(new THREE.CapsuleGeometry(0.0165, 0.034, 6, 12), dark, hand, Math.sin(a) * 0.076, -Math.cos(a) * 0.076, 0.012); finger.rotation.z = a;
    }
    return { arm, hand, side: s, angle: s > 0 ? 1.75 : 0.8, lift: 0 };
  });
  const legs = [-1, 1].map((s) => {
    const leg = new THREE.Group(); leg.position.set(s * 0.175, -0.475, 0); leg.rotation.z = s * 0.2; rig.add(leg);
    mesh(superball(0.085, 0.07, 0.085, 2.1, 28), dark, leg, 0, -0.02, 0);
    mesh(superball(0.1, 0.092, 0.108, 2.4, 32), shell, leg, 0, -0.105, 0.004);
    mesh(superball(0.09, 0.03, 0.097, 2.4, 28), dark, leg, 0, -0.178, 0.006);
    mesh(superball(0.083, 0.05, 0.095, 2.3, 28), shell, leg, 0, -0.2, 0.01);
    return leg;
  });

  /* ---- rocket ---- */
  const flameMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, power: { value: 0.4 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0.,position.y,0.,1.); c.x += position.x * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 u; uniform float t, power;
      void main(){
        float d = 1. - u.y, x = (u.x - .5) * 2.;
        x += sin(d * 9. - t * 17.) * .1 * d + sin(d * 21. - t * 29.) * .05 * d;
        float w = mix(.8, .14, pow(d, .8)) * smoothstep(-.12, .1, d);
        float edge = 1. - smoothstep(w * .35, w, abs(x)), a = min(1., edge * pow(1. - d, .8) * 1.25);
        float core = 1. - smoothstep(0., w * .55, abs(x) + d * .32);
        vec3 c = mix(vec3(1.,.42,.08), vec3(1.,.72,.25), edge); c = mix(c, vec3(1.,.97,.82), core);
        gl_FragColor = vec4(c, a * (.75 + power * .25));
        #include <colorspace_fragment>
      }`,
  });
  const flame = mesh(new THREE.PlaneGeometry(0.34, 1, 1, 1).translate(0, -0.5, 0), flameMat, rig, 0, -0.55, 0);

  /* ---- behaviour ---- */
  const state = { mood: 'calm', until: 0, blinkAt: 2, open: 1, gx: 0, gy: 0, act: null, actStart: 0, base: 'calm' };
  const ACTS = { wave: 2.1, flip: 1.0, cheer: 1.5, no: 1.7, dizzy: 2.4, point: 1.4 };
  const bump = (x) => Math.sin(Math.min(1, Math.max(0, x)) * Math.PI);
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  function play(name, now) {
    state.act = name; state.actStart = now;
    state.mood = { wave: 'happy', flip: 'wow', cheer: 'happy', no: 'no', dizzy: 'dizzy', point: 'happy' }[name];
    state.until = now + ACTS[name];
  }

  /* look: {x, y} from -1 to 1, where the bot should look; speed 0..1; yaw in radians */
  function update(now, dt, { look, speed, yaw, still }) {
    const p = state.act ? (now - state.actStart) / ACTS[state.act] : 0;
    if (state.act && p >= 1) state.act = null;
    if (now > state.until) state.mood = state.base;
    const act = state.act, env = act ? ease(p * 5) * ease((1 - p) * 5) : 0;

    // blink now and then, sometimes twice
    if (!still && now > state.blinkAt) state.blinkAt = now + (Math.random() < 0.2 ? 0.28 : 2 + Math.random() * 3.6);
    const since = state.blinkAt - now, open = !still && since < 0.14 ? Math.abs(since - 0.07) / 0.07 : 1;
    const k = 1 - Math.exp(-dt * 9);
    state.gx += (look.x - state.gx) * k; state.gy += (look.y - state.gy) * k;
    drawFace(state.mood, open, state.gx, state.gy);

    const live = still ? 0 : 1, s1 = Math.sin(now * 1.3) * live, s2 = Math.sin(now * 2.1 + 1) * live;
    rig.rotation.y = yaw + state.gx * 0.2 + (act === 'flip' ? ease(p) * Math.PI * 2 : 0) + (act === 'dizzy' ? Math.sin(now * 5) * 0.3 * env : 0);
    rig.rotation.x = state.gy * 0.06 + speed * 0.16;
    head.rotation.y = state.gx * 0.34 + (act === 'no' ? Math.sin(p * Math.PI * 7) * 0.5 * env : 0);
    head.rotation.x = state.gy * 0.2 + s1 * 0.02 - (act === 'cheer' ? 0.16 * env : 0);
    head.rotation.z = s2 * 0.028 + (act === 'wave' ? 0.13 * env : 0) + (act === 'dizzy' ? Math.sin(now * 6) * 0.16 * env : 0);
    ears.forEach((e, i) => { const w = i ? 1 : -1; e.rotation.z = w * (-0.3 + s1 * 0.015 - speed * 0.14 - (act === 'cheer' ? bump(p * 3 % 1) * 0.12 : 0)); });
    antenna.rotation.z = Math.sin(now * 3.1) * 0.05 * live + (act ? Math.sin(now * 19) * 0.14 * env : 0);
    tip.material.emissiveIntensity = 0.25 + (act ? 0.9 * env : 0.12 * (s2 + 1));

    for (const a of arms) {
      let angle = a.side > 0 ? 1.72 + s1 * 0.07 : 0.78 - s2 * 0.06, swing = 0;
      if (act === 'wave' && a.side > 0) { angle += (2.45 - angle) * env; swing = Math.sin(now * 13) * 0.3 * env; }
      if (act === 'cheer') { angle += (2.55 - angle) * env; swing = Math.sin(now * 16) * 0.12 * env; }
      if (act === 'no') angle += ((a.side > 0 ? 0.5 : 0.5) - angle) * env;
      if (act === 'point' && a.side < 0) angle += (1.35 - angle) * env;
      if (act === 'flip' || act === 'dizzy') angle += (1.9 - angle) * env;
      angle -= speed * 0.75 * (act ? 0 : 1);
      a.arm.rotation.z = a.side * (angle + swing); a.arm.rotation.x = -0.12; a.hand.rotation.z = a.side * swing * 0.8;
    }
    legs.forEach((l, i) => { l.rotation.x = 0.1 + speed * 0.7 + (i ? s1 : -s1) * 0.09; });
    flameMat.uniforms.t.value = now; flameMat.uniforms.power.value = speed;
    flame.scale.set(1 + speed * 0.2, (0.34 + speed * 0.42) * (1 + Math.sin(now * 37) * 0.05 * live), 1);
  }
  drawFace('calm', 1, 0, 0);
  return { root, update, play, state };
}

/* Soft studio reflections, built from a few glowing panels. */
export function studioEnvironment(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.background = new THREE.Color(0x6d6672);
  const panel = (w, h, x, y, z, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(3.4, 2.4, -3.2, 3.2, 3.4, 5); panel(5, 1.2, 1.5, 4.6, 1, 3); panel(1.4, 4, 5, 0.5, 1.5, 1.6); panel(8, 8, 0, -5, 0, 0.35);
  const env = pm.fromScene(s, 0.035).texture; pm.dispose(); return env;
}
