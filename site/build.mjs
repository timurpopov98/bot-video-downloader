/* Puts every page in src/pages into src/layout.html. Run: node build.mjs */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
/* Where the site lives. Change it here if the address changes, then build again. */
const HOME = 'https://botvideodownloader.pages.dev/';
const here = new URL('.', import.meta.url), read = (p) => readFileSync(new URL(p, here), 'utf8'), layout = read('src/layout.html');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const slugs = [];
for (const file of readdirSync(new URL('src/pages', here))) {
  const [, meta, body] = read('src/pages/' + file).match(/^<!-- (\{.*?\}) -->\n([\s\S]*)$/), slug = file.replace('.html', ''), data = { ...JSON.parse(meta), slug, home: HOME, url: HOME + (slug === 'index' ? '' : slug) }; slugs.push(data.url);
  let html = layout.replace('{{body}}', () => body.trimEnd()).replace(/\{\{(\w+)\}\}/g, (_, k) => attr(data[k]));
  const tab = slug.startsWith('guide-') ? 'guides' : slug;
  html = html.replace(/<nav id="nav"[\s\S]*?<\/nav>/, (nav) => nav.replace(`href="${tab}.html"`, `href="${tab}.html" aria-current="page"`));
  writeFileSync(new URL(file, here), html);
}
writeFileSync(new URL('sitemap.xml', here), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${slugs.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', here), `User-agent: *\nAllow: /\n\nSitemap: ${HOME}sitemap.xml\n`);
/* The page for a wrong address, which may be any number of folders deep. */
writeFileSync(new URL('404.html', here), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Bot Video Downloader</title><base href="${HOME}"><link rel="icon" href="assets/icon-48.png"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;background:#ff6b1a;color:#1d1220;font:500 18px/1.5 system-ui,sans-serif}img{width:220px;height:auto}h1{margin:0;font-size:34px;line-height:1.15}p{margin:0}a{margin-top:8px;padding:14px 24px;border-radius:99px;background:#1d1220;color:#fff;font-weight:700;text-decoration:none}</style></head><body><img src="assets/empty-search.webp" alt=""><h1>He looked everywhere</h1><p>There’s no page at this address.</p><a href="./">Go to the home page</a></body></html>\n`);
