import { drawFilm } from './film.js';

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

const RUNGS = [['1080p', 214], ['720p', 118], ['540p', 71], ['360p', 38]], FILM = 'Paper crane at dusk';
const LANGS = ['English', 'Español', '日本語', 'Deutsch', 'हिन्दी', 'Français', '한국어', 'Português', 'العربية', 'Italiano', '中文', 'Українська', 'Türkçe', 'ไทย', 'Polski', 'Ελληνικά', 'Tiếng Việt', 'Русский', 'বাংলা', 'Nederlands', 'עברית', 'Svenska', 'தமிழ்', 'Čeština', 'አማርኛ', 'Suomi', 'فارسی', 'Kiswahili', 'ಕನ್ನಡ', 'Magyar'];

/* ---- the playable demo and the finished film ---- */
function startDemo() {
  const popup = $('#popup'), hint = $('#hint'), film = $('#film'), g = film.getContext('2d');
  const g2 = $('#film2').getContext('2d'), stage = $('[data-stage]');
  let playing = false, clock = 2.6, clock2 = 2.6, saved = 0, busy = false;
  drawFilm(g, 960, 540, clock); drawFilm(g2, 960, 540, clock2);
  $('#rungs').insertAdjacentHTML('beforeend', RUNGS.map(([q, mb], i) => `<label><input type="radio" name="q" value="${i}" ${i ? '' : 'checked'}><b>${q}</b><span>${mb} MB</span></label>`).join(''));
  function setState(state, text) { popup.dataset.state = state; hint.textContent = text; }
  function openPopup() {
    if (!playing) { setState('idle', 'Press play first, so the page shows what it has.'); bot?.act('no'); return; }
    $('#ext').setAttribute('aria-expanded', 'true');
    setState('found', 'Found on this page');
  }
  $('#play').addEventListener('click', () => {
    playing = true; $('.player').classList.add('playing'); $('#badge').hidden = false;
    setState('idle', 'Found one. Open the extension.'); $('#ext').classList.add('nudge');
    bot?.say('Found one!'); bot?.act('cheer');
    if (still) openPopup();
  });
  $('#ext').addEventListener('click', () => { $('#ext').classList.remove('nudge'); openPopup(); });
  $('#save').addEventListener('click', () => {
    if (busy) return; busy = true;
    const [q, mb] = RUNGS[+$('input[name=q]:checked').value], subs = $('#subs').checked, bar = $('#meter');
    const took = still ? 1 : 2300, start = performance.now();
    $('#save').hidden = true; bar.hidden = false; setState('saving', `Saving ${q}`);
    const wide = innerWidth > 900;
    bot?.visit(popup, { fx: wide ? 0.98 : 0.86, fy: wide ? 0.98 : 1, h: wide ? 190 : 120, turn: -0.5, seconds: 1.5 });
    setTimeout(() => film.isConnected && bot?.visit($('.shelf'), { fx: wide ? 0.72 : 0.84, fy: 0.3, h: wide ? 170 : 110, turn: -0.3, seconds: 2.2 }), 1500);
    (function tick(now) {
      const p = Math.min(1, (now - start) / took);
      bar.firstElementChild.style.transform = `scaleX(${p})`;
      hint.textContent = p < 1 ? `Saving ${q}, ${Math.round(mb * p)} of ${mb} MB` : 'Saved';
      if (!film.isConnected) return;
      if (p < 1) return requestAnimationFrame(tick);
      const shelf = $('#shelf'); shelf.querySelector('.empty')?.remove(); saved++;
      const name = saved > 1 ? `${FILM} (${saved - 1})` : FILM;
      shelf.insertAdjacentHTML('afterbegin', `<li><b>${name}.mp4</b><span>${q}, ${mb} MB</span></li>` + (subs ? `<li><b>${name}.srt</b><span>Subtitles</span></li>` : ''));
      while (shelf.children.length > 4) shelf.lastElementChild.remove();
      popup.dataset.state = 'found'; $('#save').hidden = false; $('#save').textContent = 'Download again'; bar.hidden = true; busy = false;
      bot?.act('cheer'); bot?.say('Delivered!');
    })(start);
  });

  let last = performance.now();
  (function roll(ms) {
    if (!film.isConnected) return;
    requestAnimationFrame(roll);
    const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)), box = film.getBoundingClientRect(); last = ms;
    if (still) return;
    if (stage.dataset.step === '2') { clock2 += dt; drawFilm(g2, 960, 540, clock2); }
    if (!playing || box.bottom < 0 || box.top > innerHeight) return;
    clock += dt; drawFilm(g, 960, 540, clock); $('#scrub').style.transform = `scaleX(${(clock - 2.6) / 30 % 1})`;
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
