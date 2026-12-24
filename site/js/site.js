import { drawLive, drawStill, ready, seek, warm } from './film.js';

const STORE = 'https://chromewebstore.google.com/detail/bot-video-downloader-%E2%80%94-hl/nibkammgffehkmeicmoacioimoddidpa';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (still) root.classList.add('still');

/* the bar steps aside while reading down and returns on the way up */
let y0 = scrollY;
addEventListener('scroll', () => { const d = scrollY - y0; if (Math.abs(d) > 6 || scrollY < 90) { root.classList.toggle('down', d > 0 && scrollY > 90); y0 = scrollY; } }, { passive: true });

/* the menu on small screens */
const menu = $('#menu'), nav = $('#nav');
const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.bar')) setMenu(false); });

let bot = null, art = null;      // the 3D layers, once they run; every page works without them
let recording = true;

/* ---- what each page needs, started again after every page change ---- */
function mount() {
  $$('[data-store]').forEach((a) => {
    a.href = STORE; a.target = '_blank'; a.rel = 'noopener';
    if (a.matches('.btn') && !a.dataset.ready) { a.dataset.ready = 1; a.addEventListener('pointerenter', () => bot?.act('cheer')); }
  });
  $$('[data-ladder]').forEach((el) => { el.innerHTML = RUNGS.map(([q, mb]) => `<p><b>${q}</b><span>${mb} MB</span></p>`).join(''); });
  if ($('#langs')) $('#langs').textContent = LANGS.join('   ');
  if ($('#film')) startDemo();
  if ($('#rec')) startRecorder();
  if ($('#ask')) startSearch();
}

const RUNGS = [['1080p', 214], ['720p', 118], ['540p', 71], ['360p', 38]], FILM = 'Into the nebula';
const LANGS = ['English', 'Español', '日本語', 'Deutsch', 'हिन्दी', 'Français', '한국어', 'Português', 'العربية', 'Italiano', '中文', 'Українська', 'Türkçe', 'ไทย', 'Polski', 'Ελληνικά', 'Tiếng Việt', 'Русский', 'বাংলা', 'Nederlands', 'עברית', 'Svenska', 'தமிழ்', 'Čeština', 'አማርኛ', 'Suomi', 'فارسی', 'Kiswahili', 'ಕನ್ನಡ', 'Magyar'];

/* ---- the playable demo: a browser page with the extension's own window ---- */
const LADDER = [['1080p', 214, 5.94], ['720p', 118, 3.28], ['540p', 71, 1.97], ['360p', 38, 1.06], ['240p', 19, 0.53], ['144p', 9, 0.25]], LENGTH = 288;
const LINES = [[4, 9, 'The light left long before we did.'], [12, 17, 'Every spark here was once a star.'], [21, 27, 'Keep going. It only looks like the end.']];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function startDemo() {
  const popup = $('#popup'), film = $('#film'), g = film.getContext('2d'), scrub = $('#scrub'), player = $('#player');
  const film2 = $('#film2'), g2 = film2.getContext('2d'), stage = $('[data-stage]');
  let playing = false, found = false, clock = 0, saved = 0, job = 0, before = 'empty';
  const paint = () => drawLive(g, 1280, 720);
  ready.then(() => { if (!clock) drawStill(g, 1280, 720); drawStill(g2, 960, 540); $$('[data-still]').forEach((c) => drawStill(c.getContext('2d'), c.width, c.height, +c.dataset.still)); });
  $('#rungs').insertAdjacentHTML('beforeend', LADDER.map(([q, mb, rate], i) => `<label><input class="vh" type="radio" name="q" value="${i}" ${i ? '' : 'checked'}><b>${q}</b>${i ? '' : '<small>SOURCE</small>'}<span>${mb} MB</span><i><b style="width:${rate / LADDER[0][2] * 100}%"></b></i><em>${rate.toFixed(2)} Mbps · 24 fps · h264</em></label>`).join(''));
  const pick = () => LADDER[+$('input[name=q]:checked').value];

  /* the window's screens */
  function screen(name) {
    const old = popup.dataset.screen; if (!['downloads', 'settings'].includes(old)) before = old;
    popup.dataset.screen = name; $('.w-body').scrollTop = 0;
    $('#w-back').hidden = !['downloads', 'settings', 'found'].includes(name) || (name === 'found' && !found);
    $('#w-where').textContent = name === 'settings' ? 'SETTINGS' : ''; foot();
  }
  function foot() {
    const name = popup.dataset.screen, [q, mb] = pick(), [left, right] = { empty: ['Nothing yet', ''], found: [`${q} · h264 + with sound`, `≈ ${Math.round(mb * 1.02)} MB`], running: ['Downloading', ''], downloads: ['Downloads', ''], settings: ['Settings', ''] }[name];
    $('#w-left').textContent = left; $('#w-right').textContent = right; $('#save').textContent = `Download ${q}`;
  }
  $('#rungs').addEventListener('change', foot);
  const home = () => job ? 'running' : found ? 'found' : 'empty';
  $('#w-back').addEventListener('click', () => screen(popup.dataset.screen === 'found' ? 'found' : before === 'empty' ? home() : before === 'running' && !job ? 'found' : before));
  $('#w-down').addEventListener('click', () => screen(popup.dataset.screen === 'downloads' ? home() : 'downloads'));
  $('#w-gear').addEventListener('click', () => screen(popup.dataset.screen === 'settings' ? home() : 'settings'));
  function open(on) { popup.hidden = !on; $('#ext').setAttribute('aria-expanded', on); $('#ext').classList.remove('nudge'); }
  $('#ext').addEventListener('click', () => open(popup.hidden));

  /* the player */
  function play(on) {
    playing = on; player.classList.toggle('playing', on); player.classList.add('started'); $('#toggle').setAttribute('aria-label', on ? 'Pause' : 'Play');
    if (!on || found) return;
    found = true; $('#badge').hidden = false; $('#ext').classList.add('nudge');
    bot?.say('Found one!'); bot?.act('cheer');
    setTimeout(() => { if (film.isConnected && popup.dataset.screen === 'empty') { screen('found'); if (innerWidth <= 900 && !popup.hidden) popup.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } $('#ext')?.classList.remove('nudge'); }, still ? 0 : 650);
  }
  $('#play').addEventListener('click', () => { play(true); $('#toggle').focus({ preventScroll: true }); });
  $('#toggle').addEventListener('click', () => play(!playing));
  film.addEventListener('click', () => play(!playing));
  const show = () => { const v = clock % LENGTH; scrub.value = v; scrub.style.setProperty('--at', `${v / LENGTH * 100}%`); $('#clock').textContent = `${mmss(v)} / ${mmss(LENGTH)}`; const l = LINES.find(([a, b]) => v % 32 >= a && v % 32 < b); $('#line').textContent = l ? l[2] : ''; };
  scrub.addEventListener('input', () => { clock = +scrub.value; show(); if (!still) seek(clock, (draw) => draw(g, 1280, 720)); });

  /* a download, from the button to the shelf */
  function stop() { job++; job = 0; $('#w-line').style.transform = ''; popup.classList.remove('busy'); }
  $('#cancel').addEventListener('click', () => { stop(); screen('found'); bot?.act('no'); });
  $('#save').addEventListener('click', () => {
    if (job) return; const mine = job = performance.now() || 1, [q, mb] = pick(), took = still ? 1 : 3800, wide = innerWidth > 900;
    popup.classList.add('busy'); $('#r-name').textContent = `${FILM} ${q}`; screen('running');
    bot?.visit(popup, { fx: wide ? 0.98 : 0.86, fy: wide ? 0.98 : 1, h: wide ? 190 : 120, turn: -0.5, seconds: 2.6 });
    setTimeout(() => film.isConnected && job === mine && bot?.visit($('.shelf'), { fx: wide ? 0.72 : 0.84, fy: 0.3, h: wide ? 170 : 110, turn: -0.3, seconds: 2.6 }), 2600);
    (function tick(now) {
      if (!film.isConnected || job !== mine) return;
      const p = Math.min(1, Math.max(0, (now - mine) / took)), done = mb * p;
      $('#r-bar').style.transform = $('#w-line').style.transform = `scaleX(${p})`;
      $('#r-left').textContent = `${Math.round(p * 100)}%  ${Math.round(done)} of ${mb} MB`; $('#r-speed').textContent = `${(mb / 3.8 * (0.9 + 0.1 * Math.sin(now / 260))).toFixed(1)} MB/s`; $('#w-right').textContent = popup.dataset.screen === 'running' ? `${Math.round(done)} MB` : '';
      if (p < 1) return requestAnimationFrame(tick);
      stop(); saved++; const name = saved > 1 ? `${FILM} (${saved - 1})` : FILM, shelf = $('#shelf'), list = $('#w-list');
      shelf.querySelector('.empty')?.remove(); shelf.insertAdjacentHTML('afterbegin', `<li><canvas width="240" height="135"></canvas><p><b>${name}.mp4</b><span>${q}, ${mb} MB</span></p></li>`);
      list.insertAdjacentHTML('afterbegin', `<div class="w-card w-done"><i><canvas width="240" height="135"></canvas></i><b>${name}</b><p><em>Saved</em>cdn.example.com · ${q} · ${mb} MB · just now</p><div aria-hidden="true"><u>Show file</u><u>Try again</u><u>Report a problem</u><u>Remove</u></div></div>`);
      [shelf, list].forEach((el) => { el.querySelector('canvas').getContext('2d').drawImage(film, 0, 0, 240, 135); while (el.children.length > 3) el.lastElementChild.remove(); });
      $('#w-none').hidden = true; $('#w-earlier').hidden = false; before = 'found'; screen('downloads'); $('#w-left').textContent = 'Saved';
      bot?.act('cheer'); bot?.say('Delivered!');
    })(mine);
  });
  screen('empty'); show();

  let last = performance.now(), odd = 0;
  (function roll(ms) {
    if (!film.isConnected) return;
    requestAnimationFrame(roll);
    if (odd++ % 2) return;                              // a film needs no more than 30 frames a second
    const dt = Math.min(0.08, Math.max(0, (ms - last) / 1000)), seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }; last = ms;
    if (!still && stage.dataset.step === '2' && seen(film2)) drawLive(g2, 960, 540); else if (!still && seen(film)) warm();
    if (!playing) return;
    clock += dt; show(); if (!still && seen(film)) paint();
  })(last);
}

/* ---- live recording ---- */
function startRecorder() {
  const rec = $('#rec'); let seconds = 4127; recording = true;
  const show = () => { rec.querySelector('span').textContent = [seconds / 3600, seconds / 60 % 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };
  show(); const timer = setInterval(() => { if (!rec.isConnected) return clearInterval(timer); if (recording) { seconds++; show(); } }, 1000);
  rec.addEventListener('click', () => {
    recording = !recording; if (recording) seconds = 0; show();
    rec.setAttribute('aria-pressed', recording); rec.querySelector('em').textContent = recording ? 'Stop' : 'Saved. Record again';
    if (!recording) bot?.act('cheer'); art?.refresh();
  });
}

/* ---- question search ---- */
function startSearch() {
  const all = $$('.asks details'), text = all.map((d) => d.textContent.toLowerCase());
  $('#ask').addEventListener('input', (e) => {
    const terms = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    all.forEach((d, i) => { d.hidden = !terms.every((t) => text[i].includes(t)); if (!d.hidden) n++; });
    $$('.qgroup').forEach((q) => { q.hidden = !q.querySelector('details:not([hidden])'); }); $('#none').hidden = n > 0;
  });
}

/* ---- moving between pages ----
   Every page is a real file and opens on its own. With JavaScript, only <main>
   is swapped, so the bot stays in the air and flies over to the next page. */
const framed = self !== top;                                       // inside a viewer's frame only the #hash may change
const slugOf = (path) => (path.split('/').pop().replace(/\.html$/, '') || 'index');
const isPage = (slug) => /^(index|features|how-it-works|guides|faq|guide-[a-z0-9-]+)$/.test(slug);
let current = $('#main').dataset.page, trip = 0; const store = new Map();
const load = (slug) => { if (!store.has(slug)) store.set(slug, fetch(`${slug}.html`).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { store.delete(slug); throw e; })); return store.get(slug); };
const jump = (id) => { const el = id && document.getElementById(id); if (el) { if (el.matches('details')) el.open = true; el.scrollIntoView({ behavior: 'instant' }); } else scrollTo({ top: 0, behavior: 'instant' }); };

async function go(slug, id, y) {
  setMenu(false); if (slug === current) return jump(id);
  const mine = ++trip, old = $('#main'); old.classList.add('leaving');
  let page;
  try { [page] = await Promise.all([load(slug), new Promise((r) => setTimeout(r, still ? 0 : 190))]); } catch { if (mine === trip) location.href = `${slug}.html`; return; }
  if (mine !== trip) return;
  const doc = new DOMParser().parseFromString(page, 'text/html'), next = document.importNode(doc.querySelector('#main'), true);
  next.classList.add('arriving'); old.replaceWith(next); current = slug; document.title = doc.title; nav.innerHTML = doc.querySelector('#nav').innerHTML;
  document.querySelector('meta[name=description]').content = doc.querySelector('meta[name=description]').content;
  if (y === undefined) jump(id); else scrollTo({ top: y, behavior: 'instant' });
  root.classList.remove('down'); mount(); bot?.rebind(); art?.scan();
  const title = next.querySelector('h1'); title.tabIndex = -1; title.focus({ preventScroll: true });
  setTimeout(() => next.classList.remove('arriving'), 600);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const [, path, id] = a.getAttribute('href').match(/^([\w-]+\.html)(?:#(.*))?$/) || []; if (!path) return;
  const slug = slugOf(path); if (!isPage(slug)) return;
  e.preventDefault();
  if (framed) { if (slug !== current) { skip = true; location.hash = slug === 'index' ? 'home' : slug; } }
  else { history.replaceState({ y: scrollY }, ''); if (slug !== current || id) history.pushState({}, '', path + (id ? '#' + id : '')); }
  go(slug, id);
});
let skip = false;
addEventListener('hashchange', () => { if (!framed) return; if (skip) { skip = false; return; } const h = location.hash.slice(1), slug = h === 'home' || !h ? 'index' : h; if (isPage(slug)) go(slug); });
addEventListener('popstate', (e) => { if (!framed) go(slugOf(location.pathname), location.hash.slice(1), e.state?.y); });
document.addEventListener('pointerover', (e) => { const p = e.target.closest?.('a[href$=".html"]')?.getAttribute('href'); if (p && /^[\w-]+\.html$/.test(p) && isPage(slugOf(p))) load(slugOf(p)).catch(() => {}); }, { passive: true });

mount();
if (framed && isPage(location.hash.slice(1))) go(location.hash.slice(1));
else if (location.hash) { const d = document.getElementById(location.hash.slice(1)); if (d?.matches('details')) d.open = true; }

/* ---- the bot and the moving pictures ---- */
import('./scene.js').then(({ startScene }) => {
  bot = startScene({ canvas: $('#scene'), bubble: $('#bubble'), still }); root.classList.add('has-bot');
}).catch((err) => { root.classList.add('no-bot'); console.error('The 3D bot could not start:', err); });
import('./art.js').then(({ startArt }) => startArt({ still, flags: { live: () => recording } })).then((a) => { art = a; })
  .catch((err) => { root.classList.add('no-art'); console.error('The 3D pictures could not start:', err); });
