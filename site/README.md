# Bot Video Downloader: website

The current site. The finished pages are static files and need no server code.

```
src/layout.html       header, footer and everything around a page
src/pages/*.html      the content of each page (edit these)
src/ru/               the Russian words: guides in full, other pages as pairs of lines
build.mjs             puts pages into the layout, in both languages: node build.mjs
*.html, ru/*.html                the finished pages (generated, don't edit by hand)
sitemap.xml, robots.txt, 404.html  also generated; the address is HOME in build.mjs
css/site.css          all styling
js/words.js           the words the scripts show, in Russian
js/site.js            menu, demo, search, moving between pages
js/scene.js           the bot's flight, the service tiles, the video pieces
js/art.js             the moving 3D pictures inside the cards
js/kit.js             tools shared by those pictures
js/shapes.js          turns icons into solid 3D shapes
js/icons.js           Font Awesome Free icons (CC BY 4.0) as paths
js/bot.js             the mascot, modelled in code (no 3D model file)
js/film.js            the film used in the demo: one shared video and its stills
js/vendor/            three.js r170 and its SVGLoader (MIT, see LICENSE)
assets/icon.png       the extension's own icon, from its store page
assets/bot.webp       picture of the mascot, shown when WebGL is unavailable
```

## Run

```bash
python3 -m http.server 8080 --directory site
```

Opening `index.html` straight from disk won't work: browsers block modules on `file://`.

## How the mascot finds its place

The page contains empty `.perch` boxes, and the mascot flies to the one most in
view. To move it, move or resize the box in `index.html` or `site.css`. When no
box is on screen it waits at the right edge. `data-turn` is the angle it faces.

With "reduce motion" switched on, it stays still in its boxes.

## Two languages

English is at the root, Russian under `/ru/`. Change the English page first and run
the build: it stops and names every line whose Russian pair no longer matches.
The privacy policy exists in English only.

## Copy

Every claim comes from the Chrome Web Store listing and the privacy policy.
Keep it that way: the extension does not work on YouTube or with DRM. File
names, sizes and times shown in the demo and cards are samples.

Don't copy text from other downloaders' sites. They can suggest a topic, but the
wording here is always our own.

## Service icons

The tiles that circle the mascot are listed in `SERVICES` in `js/scene.js`.
Keep only services the extension has been tested with. YouTube isn't one.
