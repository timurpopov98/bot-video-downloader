/* Puts every page in src/pages into src/layout.html, in English at the root and
   in Russian under /ru/. Run: node build.mjs

   The Russian pages are the same pages with other words in them. A guide has its
   own text in src/ru/guide-*.html; every other page, and the layout, has a list
   of pairs in src/ru/*.txt, an English line that starts with "= " and the
   Russian one under it. An English line that changed stops the build, so the two
   can't drift apart unnoticed. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
/* Where the site lives. Change it here if the address changes, then build again. */
const HOME = 'https://botvideodownloader.pages.dev/', NAME = 'Bot Video Downloader';
const GUIDES = ['m3u8', 'live-stream', 'voice-overs', 'mp3', 'quality', 'subtitles', 'not-found', 'stopped', 'is-it-safe'].map((g) => `guide-${g}`);
const here = new URL('.', import.meta.url), read = (p) => readFileSync(new URL(p, here), 'utf8'), layout = read('src/layout.html');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const open = (p) => { const [, meta, body] = read(p).match(/^<!-- (\{.*?\}) -->\n([\s\S]*)$/); return { ...JSON.parse(meta), body: body.trimEnd() }; };
const pages = readdirSync(new URL('src/pages', here)).map((f) => f.replace('.html', ''));
const en = Object.fromEntries(pages.map((slug) => [slug, open(`src/pages/${slug}.html`)]));
const ru = {};
for (const slug of pages) {
  if (slug.startsWith('guide-')) ru[slug] = { ...en[slug], ...open(`src/ru/${slug}.html`) };
  else if (existsSync(new URL(`src/ru/${slug}.txt`, here))) { const p = pairs(`src/ru/${slug}.txt`); ru[slug] = { ...p.meta, body: p.apply(en[slug].body) }; }
}

/* ---- the Russian words ---- */
function pairs(file) {
  const [head, ...lines] = read(file).split('\n').filter((l) => l.trim()), list = [], meta = head.startsWith('{') ? JSON.parse(head) : (lines.unshift(head), {});
  for (let i = 0; i < lines.length; i += 2) { if (!lines[i].startsWith('= ') || !lines[i + 1] || lines[i + 1].startsWith('= ')) throw new Error(`${file}: no pair at "${lines[i]}"`); list.push([lines[i].slice(2), lines[i + 1]]); }
  const apply = (html) => {
    const lost = [];
    for (const [from, to] of list) {
      let n = 0;
      const edge = from.startsWith('<') ? '()' : '([>"]\\s*)';
      html = html.replace(new RegExp(`${edge}${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s*[<"])`, 'g'), (_, a) => { n++; return a + to; });
      if (!n) lost.push(from);
    }
    if (lost.length) throw new Error(`${file}: the English page no longer says\n  ${lost.join('\n  ')}`);
    return html;
  };
  return { meta, apply };
}
const words = pairs('src/ru/layout.txt');

/* ---- the parts guides share ---- */
const card = (set, slug) => { const g = set[slug]; return `<a class="gcard" href="${slug}.html" data-art-card><canvas class="art" data-art="icon" data-icon="${g.icon}" data-tone="${g.tone}" aria-hidden="true"></canvas><h3>${g.title}</h3><p>${g.card}</p></a>`; };
const cards = (set, slugs) => slugs.map((s) => card(set, s)).join('\n      ');
const article = (set, slug, lang) => { const g = set[slug]; return `<section class="top small ${g.top}" data-art-card>
  <div class="wrap">
    <div class="copy"><a class="back" href="guides.html">All guides</a><h1>${g.title}</h1></div>
    <canvas class="art" data-art="icon" data-icon="${g.icon}" data-tone="${g.topTone}" aria-hidden="true"></canvas>
  </div>
</section>
<section class="prose shell">
  <div class="wrap">
    <div class="text">
${g.body}
    </div>
    <aside><div class="perch" data-perch="read-${slug.slice(6)}" data-turn="-0.5"></div></aside>
  </div>
</section>
<section class="guides pale">
  <div class="wrap">
    <div class="head"><h2>${lang === 'ru' ? 'Читайте дальше' : 'Read next'}</h2></div>
    <div class="cards two">
      ${cards(set, g.next)}
    </div>
  </div>
</section>`; };

/* ---- one page ---- */
function page(set, slug, lang) {
  const g = set[slug], guide = slug.startsWith('guide-'), tail = slug === 'index' ? '' : slug, full = guide ? `${g.title} | ${NAME}` : g.title, both = slug in ru;
  const body = (guide ? article(set, slug, lang) : g.body).replace(/\{\{cards( [^}]*)?\}\}/g, (_, list) => cards(set, list ? list.trim().split(' ') : GUIDES));
  const twins = both ? [['en', HOME + tail], ['ru', `${HOME}ru/${tail}`], ['x-default', HOME + tail]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}">`).join('\n') : '';
  const data = { title: full, description: g.description, about: g.about || g.description, slug, home: HOME, url: (lang === 'ru' ? `${HOME}ru/` : HOME) + tail, locale: lang === 'ru' ? 'ru_RU' : 'en_US',
    other: lang === 'ru' ? `../${slug}.html` : both ? `ru/${slug}.html` : 'ru/index.html' };
  let html = layout.replace('{{body}}', () => body).replace('{{twins}}\n', twins && `${twins}\n`).replace(/\{\{(\w+)\}\}/g, (_, k) => attr(data[k]));
  const tab = guide ? 'guides' : slug;
  html = html.replace(/<nav id="nav"[\s\S]*?<\/nav>/, (nav) => nav.replace(`href="${tab}.html"`, `href="${tab}.html" aria-current="page"`));
  if (lang === 'ru') html = words.apply(html.replace('<html lang="en">', '<html lang="ru">').replace('lang="ru" hreflang="ru" aria', 'lang="en" hreflang="en" aria')).replace(/(src|href)="(assets|css|js)\//g, '$1="../$2/').replace(/href="privacy\.html/g, 'href="../privacy.html');
  return html;
}
mkdirSync(new URL('ru', here), { recursive: true });
for (const slug of pages) { writeFileSync(new URL(`${slug}.html`, here), page(en, slug, 'en')); if (ru[slug]) writeFileSync(new URL(`ru/${slug}.html`, here), page(ru, slug, 'ru')); }

const place = (slug, dir) => HOME + dir + (slug === 'index' ? '' : slug);
const link = (slug, dir) => `<url><loc>${place(slug, dir)}</loc>${ru[slug] ? `<xhtml:link rel="alternate" hreflang="en" href="${place(slug, '')}"/><xhtml:link rel="alternate" hreflang="ru" href="${place(slug, 'ru/')}"/>` : ''}</url>`;
writeFileSync(new URL('sitemap.xml', here), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...pages.map((s) => link(s, '')), ...Object.keys(ru).map((s) => link(s, 'ru/'))].join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', here), `User-agent: *\nAllow: /\n\nSitemap: ${HOME}sitemap.xml\n`);
/* The page for a wrong address, which may be any number of folders deep. */
writeFileSync(new URL('404.html', here), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Bot Video Downloader</title><base href="${HOME}"><link rel="icon" href="assets/icon-48.png"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;background:#ff6b1a;color:#1d1220;font:500 18px/1.5 system-ui,sans-serif}img{width:220px;height:auto}h1{margin:0;font-size:34px;line-height:1.15}p{margin:0}a{margin-top:8px;padding:14px 24px;border-radius:99px;background:#1d1220;color:#fff;font-weight:700;text-decoration:none}</style></head><body><img src="assets/empty-search.webp" alt=""><h1>He looked everywhere</h1><p>There’s no page at this address.</p><a href="./">Go to the home page</a></body></html>\n`);
