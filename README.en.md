# html-video-motoru (HTML video engine)

A small engine that turns HTML/CSS templates into vertical (1080x1920) **mp4** videos. Headless Chrome plays the page
frame by frame like a time machine; ffmpeg stitches the frames. No external services: you write a template like a web page.

## How it works

1. A scenario (`senaryolar/*.json`) names the template and the texts.
2. The engine opens the template in Chrome and exposes the scenario as `window.SENARYO`.
3. For every frame it calls `window.T(t)` (t = seconds); the page draws itself for that moment. Same `t` = same frame, no randomness.
4. Frames are piped into ffmpeg and become an mp4. An optional music file is mixed in (automatic fade in/out).

## Install

```bash
npm install
```

Requires Node.js 18+ and Chrome/Chromium. If the Chrome path is not found, set `CHROME_PATH`.

## Usage

```bash
node motor.js senaryolar/ornek-baslik.json            # cikti/ornek-baslik.mp4 + cover png
node motor.js senaryolar/ornek-liste.json --kareler   # no video: 6 preview frames (fast check)
```

The engine runs at low process priority so it does not choke your machine; on a busy computer rendering can be slow.
Check with `--kareler` first, then render the full video.

## Templates

| Template | For | Scenario fields |
|---|---|---|
| `baslik-kartlari` (title cards) | Big title + subtitle scenes, sliding transitions, progress bar | `sahneler[{baslik, alt, sure}]`, `renkler` |
| `liste-karti` (list cards) | Numbered cards, progress segments, word-by-word captions | `baslik`, `giris`, `maddeler[{baslik, alt}]`, `kapanis`, `kartSuresi`, `renkler` |

Write `*word*` in a title to highlight it with the accent color (`baslik-kartlari`).

Common fields: `sablon` (template), `ad` (name), `genislik`/`yukseklik` (width/height), `fps`, `muzik` (audio path relative to
the scenario file), `muzikSes` (volume 0-1).

## Writing your own template

`sablonlar/<name>.html` must define:

```js
window.SURE  = 8;            // total duration in seconds
window.KAPAK = 1;            // time of the cover frame
window.T = function (t) {    // put the page in its state at second t (synchronous, no randomness)
  // read window.SENARYO, set styles from t
};
```

Avoid CSS animations/transitions; compute everything from `t` inside `T(t)` so frames stay consistent. Use `vw`/`vh` units to
allow other resolutions.

## License and content

Code is MIT. This repo ships **no fonts, images or music**: templates use system fonts. If you add your own assets you are
responsible for their licenses; use royalty-free or openly licensed music.

Copyright M250 Development. See [LICENSE](LICENSE).
