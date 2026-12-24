import { drawFilm } from './film.js';

const STORE = 'https://chromewebstore.google.com/detail/bot-video-downloader-%E2%80%94-hl/nibkammgffehkmeicmoacioimoddidpa';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (still) root.classList.add('still');

$$('[data-store]').forEach((a) => { a.href = STORE; a.target = '_blank'; a.rel = 'noopener'; });

/* the bar steps aside while reading down and returns on the way up */
let y0 = scrollY;
addEventListener('scroll', () => { const d = scrollY - y0; if (Math.abs(d) > 6 || scrollY < 90) { root.classList.toggle('down', d > 0 && scrollY > 90); y0 = scrollY; } }, { passive: true });

/* ---- demo ---- */
const RUNGS = [['1080p', 214], ['720p', 118], ['540p', 71], ['360p', 38]], FILM = 'Paper crane at dusk';
const popup = $('#popup'), hint = $('#hint'), film = $('#film'), g = film.getContext('2d');
let playing = false, clock = 2.6, saved = 0, busy = false;
drawFilm(g, 960, 540, clock);
const g2 = $('#film2').getContext('2d'), stage = $('[data-stage]'); let clock2 = 2.6;
drawFilm(g2, 960, 540, clock2);
$('#rungs').insertAdjacentHTML('beforeend', RUNGS.map(([q, mb], i) => `<label><input type="radio" name="q" value="${i}" ${i ? '' : 'checked'}><b>${q}</b><span>${mb} MB</span></label>`).join(''));
$('#ladder').innerHTML = RUNGS.map(([q, mb]) => `<p style="--w:${Math.round(mb / 2.14)}%"><b>${q}</b><i></i><span>${mb} MB</span></p>`).join('');

let bot = null; // the 3D layer, once it is running; the page works without it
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
  setTimeout(() => bot?.visit($('.shelf'), { fx: wide ? 0.72 : 0.84, fy: 0.3, h: wide ? 170 : 110, turn: -0.3, seconds: 2.2 }), 1500);
  (function tick(now) {
    const p = Math.min(1, (now - start) / took);
    bar.firstElementChild.style.transform = `scaleX(${p})`;
    hint.textContent = p < 1 ? `Saving ${q}, ${Math.round(mb * p)} of ${mb} MB` : 'Saved';
    if (p < 1) return requestAnimationFrame(tick);
    const shelf = $('#shelf'); shelf.querySelector('.empty')?.remove(); saved++;
    const name = saved > 1 ? `${FILM} (${saved - 1})` : FILM;
    shelf.insertAdjacentHTML('afterbegin', `<li><b>${name}.mp4</b><span>${q}, ${mb} MB</span></li>` + (subs ? `<li><b>${name}.srt</b><span>Subtitles</span></li>` : ''));
    while (shelf.children.length > 4) shelf.lastElementChild.remove();
    popup.dataset.state = 'found'; $('#save').hidden = false; $('#save').textContent = 'Download again'; bar.hidden = true; busy = false;
    bot?.act('cheer'); bot?.say('Delivered!');
  })(start);
});

/* ---- live recording ---- */
const rec = $('#rec'); let seconds = 4127, recording = true;
const showRec = () => { rec.querySelector('span').textContent = [seconds / 3600, seconds / 60 % 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };
showRec(); setInterval(() => { if (recording) { seconds++; showRec(); } }, 1000);
rec.addEventListener('click', () => { recording = !recording; if (recording) seconds = 0; showRec(); rec.setAttribute('aria-pressed', recording); rec.querySelector('em').textContent = recording ? 'Stop' : 'Saved. Record again'; if (!recording) bot?.act('cheer'); });

$('#langs').textContent = ['English', 'Español', '日本語', 'Deutsch', 'हिन्दी', 'Français', '한국어', 'Português', 'العربية', 'Italiano', '中文', 'Українська', 'Türkçe', 'ไทย', 'Polski', 'Ελληνικά', 'Tiếng Việt', 'Русский', 'বাংলা', 'Nederlands', 'עברית', 'Svenska', 'தமிழ்', 'Čeština', 'አማርኛ', 'Suomi', 'فارسی', 'Kiswahili', 'ಕನ್ನಡ', 'Magyar'].join('   ');

/* ---- film playback ---- */
let last = 0, filmSeen = true;
new IntersectionObserver(([e]) => { filmSeen = e.isIntersecting; }).observe(film);
function roll(ms) {
  requestAnimationFrame(roll);
  const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
  if (still) return;
  if (stage.dataset.step === '2') { clock2 += dt; drawFilm(g2, 960, 540, clock2); }
  if (!playing || !filmSeen) return;
  clock += dt; drawFilm(g, 960, 540, clock); $('#scrub').style.transform = `scaleX(${(clock - 2.6) / 30 % 1})`;
}
requestAnimationFrame(roll);

/* ---- the bot ---- */
import('./scene.js').then(({ startScene }) => {
  bot = startScene({ canvas: $('#scene'), bubble: $('#bubble'), still });
  root.classList.add('has-bot');
  $$('.btn[data-store]').forEach((b) => b.addEventListener('pointerenter', () => bot.act('cheer')));
}).catch((err) => { root.classList.add('no-bot'); console.error('The 3D bot could not start:', err); });
