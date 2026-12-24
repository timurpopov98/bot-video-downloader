/* Puts every page in src/pages into src/layout.html. Run: node build.mjs */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), read = (p) => readFileSync(new URL(p, here), 'utf8'), layout = read('src/layout.html');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
for (const file of readdirSync(new URL('src/pages', here))) {
  const [, meta, body] = read('src/pages/' + file).match(/^<!-- (\{.*?\}) -->\n([\s\S]*)$/), slug = file.replace('.html', ''), data = { ...JSON.parse(meta), slug };
  let html = layout.replace('{{body}}', () => body.trimEnd()).replace(/\{\{(\w+)\}\}/g, (_, k) => attr(data[k]));
  const tab = slug.startsWith('guide-') ? 'guides' : slug;
  html = html.replace(/<nav id="nav"[\s\S]*?<\/nav>/, (nav) => nav.replace(`href="${tab}.html"`, `href="${tab}.html" aria-current="page"`));
  writeFileSync(new URL(file, here), html);
}
