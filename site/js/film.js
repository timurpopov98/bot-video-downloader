/* The little film used across the site: a paper crane over hills at dusk.
   Drawn, not licensed, so there is no real video or trademark on the page. */
export function drawFilm(g, w, h, t) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#5b2a86'); sky.addColorStop(0.45, '#e2476b'); sky.addColorStop(0.8, '#ffab4a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff0c2'; g.beginPath(); g.arc(w * 0.68, h * 0.56, h * 0.17, 0, 7); g.fill();
  const hill = (base, amp, len, speed, color) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += Math.max(2, w / 80)) g.lineTo(x, h * base + Math.sin(x / w * len + t * speed) * h * amp + Math.sin(x / w * len * 2.3 + t * speed * 1.4) * h * amp * 0.4);
    g.lineTo(w, h); g.fill();
  };
  hill(0.7, 0.05, 5, 0.12, '#a5305f'); hill(0.8, 0.055, 7, 0.24, '#5f1d50'); hill(0.91, 0.04, 9, 0.42, '#26102f');
  const x = w * (0.36 + Math.sin(t * 0.5) * 0.09), y = h * (0.36 + Math.sin(t * 0.9) * 0.05), s = h * 0.22, flap = Math.sin(t * 5) * 0.55;
  const tri = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y + b * s)); g.fill(); };
  tri('#d9cfe0', [-0.15, 0.05], [0.35, 0.05], [0.05, -0.75 - flap * 0.7]);
  tri('#ffffff', [-1.15, -0.32], [0, 0.32], [0.25, 0]); tri('#efe6f2', [0, 0.32], [0.62, 0.02], [-0.2, 0]);
  tri('#ffffff', [0.3, 0.1], [0.85, -0.5], [0.62, 0.04]); tri('#e8dcec', [0.85, -0.5], [1.12, -0.34], [0.8, -0.38]);
  tri('#ffffff', [-0.3, 0.08], [0.28, 0.08], [-0.3, -0.92 - flap * 0.8]);
}
