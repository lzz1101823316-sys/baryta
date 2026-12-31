# Baryta

Minimalist, privacy-first, 100% client-side web darkroom for previewing `.cube` 3D LUTs and extracting color palettes in WebGL2.

[![CI](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml/badge.svg)](https://github.com/lzz1101823316-sys/baryta/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](./LICENSE)

Baryta keeps every photograph and LUT on the local machine. There is no account, no upload pipeline, and no analytics.

## Features

- Neutral-gray darkroom shell sized to the viewport, with no page scroll
- Local-only workflow: `100% Local · Zero Upload`
- Single and Grid view modes for upcoming LUT comparison
- `.cube` LUT rail with drop-zone guidance
- Palette strip with one-click design-token copy
- Strict TypeScript engine boundary, ready for the WebGL2 renderer

The current release is the foundation shell. `.cube` parsing and the WebGL2 preview canvas land in the next change.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `1` | Switch to Single view |
| `2` | Switch to Grid view |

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
- WebGL2 renderer (upcoming)
- Vitest for unit tests
- Playwright for end-to-end smoke coverage
- GitHub Actions CI on every pull request and push to `main`

## Roadmap

1. Foundation shell, quality gates, and engineering constitution
2. `.cube` parser and WebGL2 LUT preview (`RGBA16F`, linear filtering, half-texel sampling)
3. Contact-sheet grid backed by a single shared offscreen renderer
4. Client-side palette extraction and token export

## License

[MIT](./LICENSE)
