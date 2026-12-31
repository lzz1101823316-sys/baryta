# Baryta Engineering Constitution

Baryta is a minimalist, privacy-first, 100% client-side web darkroom for previewing `.cube` 3D LUTs and extracting color palettes in WebGL2. These invariants are non-negotiable.

## Privacy

- Baryta is **100% local and privacy-first**.
- Photographs, LUTs, palettes, and tokens never leave the browser.
- No backend uploads, no analytics, no telemetry, no third-party tracking pixels, and no remote font or asset CDNs that would leak usage.
- Sample assets, if shipped, live in `public/` and are served from the same origin.

## Architecture

- `src/engine/` is pure TypeScript with **zero React imports**. Parsers, color math, palette extraction, and WebGL helpers belong here.
- `src/components/` owns React view code only.
- `src/store/` owns client state. `src/hooks/` owns React bindings.
- `public/samples/luts/` holds optional local sample `.cube` files.
- `tests/e2e/` holds Playwright coverage.

## WebGL2 invariants

These rules apply as soon as the renderer lands, and they stay in force afterwards:

- 3D LUT textures use `gl.RGBA16F` + `gl.FLOAT` + `gl.LINEAR`.
- Sampling uses the half-texel offset `(N - 1) / N` + `0.5 / N`.
- `UNPACK_FLIP_Y_WEBGL` is isolated to 2D photo uploads. LUT uploads must not inherit a flipped unpack state.
- `ContactSheetGrid` uses a **single shared offscreen `LutWebGLRenderer`**. Do not allocate one WebGL context per tile.

## Darkroom visual and typography spec

- Every gray is strictly achromatic: `R = G = B`.
- Ban Tailwind `slate` and `zinc` everywhere. Use the CSS variables in `src/index.css`.
- Canonical tokens:
  - `--bg-canvas: #141414`
  - `--bg-panel: #1c1c1c`
  - `--bg-elevated: #262626`
  - `--bg-active: #333333`
  - `--border-subtle: #2a2a2a`
  - `--border-strong: #3d3d3d`
  - `--text-primary: #e6e6e6`
  - `--text-secondary: #8c8c8c`
  - `--text-muted: #595959`
  - `--accent-amber: #d98a3c`
  - `--status-error: #c95a5a`
- `--accent-amber` occupies **strictly less than 1%** of the screen and is reserved for star/focus indicators. No blue accents.
- `--status-error` is the only error color; keep it low-saturation and muted.
- Numeric readouts use `.font-mono-num` (`"JetBrains Mono"` with `font-variant-numeric: tabular-nums`).
- The shell is `100vw × 100vh` with zero page scroll: toolbar `44px`, LUT rail `220px`, canvas breathing room `>= 32px`, palette strip `52px`.

## Software factory red lines

- One focused PR per feature or bug. Do not mix unrelated work.
- No merge without passing CI (`typecheck`, `lint`, `test`, `build`, `test:e2e`) and Playwright visual verification.
- Human approval is required for auth, payment, or any external action that leaves the local machine.
- Do not add network calls that transmit user images, LUTs, or palettes.

## Quality gates

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

All five must pass before a change is considered ready for review.
