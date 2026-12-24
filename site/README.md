# Bot Video Downloader: website

The current site. Static files, no build step.

```
index.html            markup and copy
css/site.css          all styling
js/site.js            demo, live-recording card, header; loads the 3D layer
js/scene.js           the 3D layer: flight, dragging, video pieces
js/bot.js             the mascot, modelled in code (no 3D model file)
js/film.js            the small paper-crane film used in the demo
js/vendor/            three.js r170 (MIT, see LICENSE)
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

## Copy

Every claim comes from the Chrome Web Store listing and the privacy policy.
Keep it that way: the extension does not work on YouTube or with DRM. File
names, sizes and times shown in the demo and cards are samples.
