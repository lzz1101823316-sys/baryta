# Baryta

Minimalist, privacy-first, 100% client-side web darkroom for previewing `.cube` 3D LUTs and extracting color palettes in WebGL2.

[![CI](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml/badge.svg)](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](./LICENSE)

Baryta keeps every photograph and LUT on the local machine. There is no account, no upload pipeline, and no analytics.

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

Opening the app loads a local sample photograph and three bundled `.cube` LUTs. Photographs, LUTs, palettes, and exports never leave the machine.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `1` | Switch to Single view |
| `2` | Switch to Grid view |
| `G` | Toggle Single / Contact Sheet |
| `←` / `→` or `↑` / `↓` | Switch LUTs |
| `Tab` | Toggle Zen mode |
| `Space` (hold) | Peek original |
| `\` | Toggle Before/After split |
| `[` / `]` | Intensity −/+ 10% (`Shift` for 1%) |
| `E` | Open the export modal |

## Quick Start

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/lzz1101823316-sys/baryta.git
cd baryta
npm install
npm run dev
```

Then open the local URL printed by Vite.

Useful scripts:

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

## Tech Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript (strict)
- [Tailwind CSS v4](https://tailwindcss.com/) via `@tailwindcss/vite`
- [exifr](https://github.com/MikeKovarik/exifr) for local EXIF parsing
- WebGL2 renderer for 3D LUT preview
- Vitest for unit tests
- Playwright for end-to-end smoke coverage
- GitHub Actions CI on every pull request and push to `main`

## Roadmap

1. Foundation shell, quality gates, and engineering constitution
2. `.cube` parser and WebGL2 LUT preview (`RGBA16F`, linear filtering, half-texel sampling)
3. Split compare, local import, and starred LUT interaction
4. Contact-sheet grid backed by a single shared offscreen renderer
5. Client-side palette extraction, EXIF readout, and gallery-card export

## License

[MIT](./LICENSE)
