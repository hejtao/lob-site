# Lob

Landing page for Lob. Speak with the voice input already on your iPhone, and Lob types the text into the AI app currently focused on your Mac.

Install both the iPhone and Mac apps to use it.

## Environment

- Node.js 22.12 or later
- Yarn 4. The project uses `nodeLinker: node-modules`, so dependencies are installed in `node_modules`

## Local development

```bash
corepack enable
yarn install
yarn dev
```

The dev server runs at [http://localhost:4321](http://localhost:4321).

## Scripts

| Command | What it does |
| --- | --- |
| `yarn dev` | Start the dev server |
| `yarn build` | Build the static site into `dist/` |
| `yarn preview` | Preview the build |

## Pages

The homepage has four sections:

- Hero: product intro and main image
- About: product description
- Features: six feature descriptions
- Download: iOS QR code, Mac download button, and copyright

About, Features, and Download in the header jump to `#about`, `#features`, and `#download`.

## Hero media

`src/assets/lob.mp4` and `src/assets/lob-960.mp4` are committed in their web-ready form: H.264, yuv420p, no audio, fast-start (`moov` before `mdat`). Desktop uses High profile; the phone clip uses Main for broader mobile decode. Do not commit the master recording: it is 7078×4320 HEVC with an AAC track, far too heavy for the page, and Chrome, Firefox and Edge cannot play it.

An inline script picks `lob-960.mp4` on phones (≤767px) and `lob.mp4` on wider screens before the module runs, so phones do not download the desktop file then swap. On phones it also sets `preload="auto"` and starts muted playback immediately, instead of waiting for the deferred module — the hero is above the fold. The homepage preloads `lob-poster-960.webp` under `max-width: 767px`. A real `<img>` cover (responsive `srcset` so phones skip the 2560 poster) stays over the white video background until the `playing` event (iOS often drops the native `poster` as soon as load/play starts). Playback pauses when the tab is hidden, when the hero scrolls away, or when the visitor asked for reduced motion.

The player draws the clip at exactly its frame size and paints two-pixel white hairlines on the right and bottom edges (`.hero-frame::after`). Chromium occasionally paints the trailing edge of a playing video layer black for a frame — mostly while scrolling or at some zoom levels — and Safari paints the layer's edge black while scrolling; those land on outermost pixels the recording leaves white, so the hairlines hide them. Left and top stay unmasked in Chromium (index finger and MacBook bezel sit there); Safari alone gets 1px hairlines on those edges for the same bug. Nothing is cropped or shifted: the clip maps one-to-one onto the frame.

The master has a 1px black line along its top and bottom edge. Cropping `7078:4316:0:2` drops the line (and one extra row, to keep the even height that yuv420p needs). Adjust the crop if a future recording is framed differently:

```bash
ffmpeg -i master.mp4 \
  -vf "crop=7078:4316:0:2,scale=2560:1560:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf 20 -profile:v high -level 5.1 \
  -g 60 -keyint_min 30 -sc_threshold 0 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart -an -map_metadata -1 \
  src/assets/lob.mp4
```

The phone clip is the same footage at 960×586 (~400KB):

```bash
ffmpeg -i master.mp4 \
  -vf "crop=7078:4316:0:2,scale=960:586:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset slow -crf 28 -profile:v main -level 3.1 \
  -g 48 -keyint_min 24 -sc_threshold 0 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart -an -map_metadata -1 \
  src/assets/lob-960.mp4
```

Then regenerate both posters from the first frame so they match the clip:

```bash
ffmpeg -ss 0.1 -i master.mp4 -frames:v 1 \
  -vf "crop=7078:4316:0:2,scale=2560:1560:flags=lanczos" \
  -c:v libwebp -quality 80 -y src/assets/lob-poster.webp

ffmpeg -ss 0.1 -i master.mp4 -frames:v 1 \
  -vf "crop=7078:4316:0:2,scale=960:586:flags=lanczos" \
  -c:v libwebp -quality 70 -y src/assets/lob-poster-960.webp
```

`-an` keeps the clip silent: the hero is muted anyway, and a stray audio track only makes autoplay less reliable. `-movflags +faststart` lets the browser start decoding before the whole file has arrived. Keep the poster and video dimensions in sync; the `<video>` element uses the desktop poster's width and height to reserve space and avoid layout shift.

## Download URLs

iOS and Mac download URLs live in `src/components/download.astro`. The QR code is generated at build time from the iOS URL.

The iOS URL is still a placeholder: `https://apps.apple.com`. Replace it with the real App Store link, then rebuild.

The Mac installer is `public/downloads/Lob-1.0.3-macOS-universal.zip`, and the download button points to that file.

## Deploy

The site is published at [https://hejtao.github.io/lob-site/](https://hejtao.github.io/lob-site/). Pushing to `main` triggers GitHub Actions to build and publish automatically.

Mac installer updates: Lob repo `docs/agents/macos-packaging.md` (**publish** branch).
