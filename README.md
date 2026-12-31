# Baryta

Minimalist, privacy-first, 100% client-side web darkroom for previewing `.cube` 3D LUTs and extracting color palettes in WebGL2.

[![CI](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml/badge.svg)](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](./LICENSE)

![Baryta darkroom preview](./docs/baryta-darkroom-preview.png)

Baryta keeps every photograph and LUT on the local machine. There is no account, no upload pipeline, and no analytics.

## Privacy

Baryta is **100% local**. Photographs, `.cube` LUTs, extracted palettes, EXIF readouts, and exported files never leave the browser.

- No backend uploads
- No analytics, telemetry, or tracking pixels
- No remote font or asset CDNs
- Sample photograph and LUTs are served from the same origin

The production hosts send a Content-Security-Policy that allows same-origin assets plus local `blob:` / `data:` images, and blocks outbound network calls.

## Features

- Neutral-gray darkroom shell sized to the viewport, with no page scroll
- Local-only workflow: `100% Local · Zero Upload`
- Single Split view and a 2×2 / 3×3 Contact Sheet grid for blind LUT comparison
- Built-in sample photograph with immediate graded preview
- `.cube` 3D LUT parser, sample LUT selector, starred LUTs, and local batch `.cube` import
- Whole-window photograph drag-and-drop plus Open Photo / Replace Photo
- Before/After split compare with intensity capsule and darkroom keyboard shortcuts
- WebGL2 preview canvas with intensity control (`RGBA16F`, linear filtering, half-texel sampling)
- Contact Sheet tiles graded by one shared offscreen renderer, then copied into 2D canvases
- Five-swatch palette extracted locally from the graded photograph, with click-to-copy hex values
- Client-side EXIF readout for camera, lens, exposure, and capture date
- Full-resolution graded photo export and a framed gallery card, both downloaded in the browser
- Palette strip with one-click palette and design-token copy
- Strict TypeScript engine boundary for parsing, sampling, rendering, palette extraction, and export
- Structural invariant lint and CI gates

Opening the app loads a local sample photograph and three bundled `.cube` LUTs.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` (hold) | Peek original |
| `\` | Toggle Before/After split |
| `[` / `]` | Intensity −/+ 10% (`Shift` for 1%) |
| `↑` / `↓` | Switch LUTs |
| `←` / `→` | Switch LUTs |
| `Tab` | Toggle Zen mode |
| `G` | Toggle Single / Contact Sheet |
| `E` | Open the export modal |
| `1` | Switch to Single view |
| `2` | Switch to Grid view |

Shortcuts are ignored while typing in a field or while `Ctrl`, `Meta`, or `Alt` is held.

## Quick Start

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/lzz1101823316-sys/baryta.git
cd baryta
npm install
npm run dev
```

Then open the local URL printed by Vite.

Production build:

```bash
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`.

Quality gates:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

Playwright needs Chromium once per machine:

```bash
npx playwright install chromium
```

## Deploy

Baryta is a static Vite app. Build with `npm run build` and publish `dist/`.

### Cloudflare Pages

[![Deploy to Cloudflare Pages](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lzz1101823316-sys/baryta)

1. Connect this repository in the Cloudflare Pages dashboard.
2. Set the build command to `npm run build`.
3. Set the output directory to `dist`.
4. Cloudflare Pages reads `public/_headers` from the build output and applies the privacy/security headers, including immutable caching for hashed `/assets/*`.

### Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/lzz1101823316-sys/baryta)

1. Import this repository in Vercel.
2. Keep the Vite framework preset, or set the build command to `npm run build` and the output directory to `dist`.
3. `vercel.json` applies the same security headers and immutable `/assets/*` caching.

Tagging `v*` also builds the static site in GitHub Actions and uploads `dist/` as a workflow artifact. That job runs only on the main repository and does not require deploy secrets, so forks and pull requests stay unaffected.

## Tech Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript (strict)
- [Tailwind CSS v4](https://tailwindcss.com/) via `@tailwindcss/vite`
- [exifr](https://github.com/MikeKovarik/exifr) for local EXIF parsing
- WebGL2 renderer for 3D LUT preview
- Vitest for unit tests
- Playwright for end-to-end smoke coverage
- GitHub Actions CI on every pull request and push to `main`

## Release notes

See [CHANGELOG.md](./CHANGELOG.md). Current version: **0.1.0**.

## License

[MIT](./LICENSE)
