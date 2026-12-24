/* The film used across the site: a flight through a nebula.
   A short loop in assets/nebula.mp4, with three stills for the moments when it
   isn't running. Every place that shows the film draws from the one video here,
   so it is downloaded and decoded once. */
const file = (name) => new URL(`../assets/${name}`, import.meta.url).href, START = 2;    // the main still is the frame at 2 s
const stills = [0, 1, 2].map((i) => { const im = new Image(); im.src = file(`nebula-${i}.webp`); return im; });
const loaded = (im) => im.complete && im.naturalWidth > 0;

/* resolves once the stills can be drawn, and also when they can't be loaded */
export const ready = Promise.all(stills.map((im) => im.decode().catch(() => {})));

export function drawStill(g, w, h, i = 0) {
  if (loaded(stills[i])) g.drawImage(stills[i], 0, 0, w, h); else { g.fillStyle = '#0b0a18'; g.fillRect(0, 0, w, h); }
}

let video = null, asked = 0, rest = 0;
/* fetch the clip ahead of the first press of play */
export function warm() {
  if (video) return;
  video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: `${file('nebula.mp4')}#t=${START}`, tabIndex: -1 });
  video.setAttribute('aria-hidden', 'true'); video.className = 'reel'; document.body.append(video);   // in the page, because Safari stops drawing a detached video
}

/* The moving picture. The clip runs while somebody keeps asking for frames and
   stops by itself when the last one leaves the screen. */
export function drawLive(g, w, h) {
  warm(); asked = performance.now();
  if (video.paused) video.play().catch(() => {});
  if (!rest) rest = setInterval(() => { if (performance.now() - asked > 500) { video.pause(); clearInterval(rest); rest = 0; } }, 250);
  if (video.readyState > 1) g.drawImage(video, 0, 0, w, h); else drawStill(g, w, h);
}

/* jump to a moment; `then` gets a painter once the frame is there */
export function seek(seconds, then) {
  warm(); if (!video.duration) return;
  video.onseeked = () => then((g, w, h) => g.drawImage(video, 0, 0, w, h));
  video.currentTime = (START + seconds) % video.duration;
}
