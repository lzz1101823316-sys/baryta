# Baryta

Minimalist, privacy-first, 100% client-side web darkroom for `.cube` 3D LUTs and local palette extraction.

## Judgment calls

- `--accent-amber` stays reserved for star/focus indicators and occupies strictly less than 1% of the screen.
- `--status-error` is the only error color; keep it low-saturation and muted.
- One focused change per PR. Do not mix unrelated work.
- Human approval is required before auth, payment, or any action that leaves the local machine.
- Playwright visual verification still belongs on UI changes even when unit checks pass.

## Rule-to-enforcement

| Invariant | Enforcement |
| --- | --- |
| `src/engine/` has zero React imports | ESLint `baryta/no-react-in-engine`; `tests/unit/engine-purity.test.ts` |
| UI grays are achromatic; no Tailwind `slate`/`zinc`/`gray` or blue-tinted palettes | ESLint `baryta/achromatic-ui`; `scripts/check-invariants.mjs` via `npm run lint`; `tests/unit/tokens.test.ts`; `tests/unit/invariants.test.ts` |
| Canonical darkroom tokens and layout metrics | `tests/unit/tokens.test.ts`; `tests/unit/layout.test.ts`; `tests/e2e/smoke.spec.ts` |
| WebGL2 contexts are created only by `LutWebGLRenderer` | ESLint `baryta/webgl-context-owner`; `scripts/check-invariants.mjs`; `tests/unit/contactSheet.test.ts`; `tests/e2e/contact-sheet.spec.ts` |
| `UNPACK_FLIP_Y_WEBGL` is scoped to 2D photo uploads | ESLint `baryta/unpack-flip-y-owner`; `withUnpackFlipY` in `src/engine/webglRenderer.ts`; `tests/unit/webgl-invariants.test.ts` |
| 3D LUT upload uses `RGBA16F` + `FLOAT` + `LINEAR` and half-texel sampling | `tests/unit/webgl-invariants.test.ts`; `tests/unit/lutSample.test.ts` |
| Contact sheet paints through one shared offscreen renderer | `tests/unit/contactSheet.test.ts`; `tests/e2e/contact-sheet.spec.ts` |
| Global shortcuts ignore typing targets and `meta`/`ctrl`/`alt` | `subscribeGuardedKeyDown` in `src/hooks/shortcutGuards.ts`; ESLint `baryta/guarded-window-keydown`; `tests/unit/shortcutGuards.test.ts`; `tests/e2e/shortcuts-privacy.spec.ts` |
| Photographs, LUTs, palettes, and exports never leave the machine | ESLint `baryta/no-remote-url`; `scripts/check-invariants.mjs`; `tests/e2e/shortcuts-privacy.spec.ts`; `tests/e2e/interaction.spec.ts`; `tests/e2e/palette-export.spec.ts` |
| Quality gates | `npm run typecheck`, `lint`, `test`, `build`, `test:e2e` locally and in CI |
