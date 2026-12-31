# Changelog

All notable changes to Baryta are documented in this file.

## [0.1.0] - 2026-12-31

First public release of the local WebGL2 darkroom.

### Added

- WebGL2 3D LUT engine with `.cube` parsing, `RGBA16F` textures, linear filtering, and half-texel sampling
- Before/After Split Compare with intensity control and original peek
- 2×2 / 3×3 Contact Sheet Grid graded by a single shared offscreen renderer
- Five-color palette extractor with click-to-copy hex values
- Local EXIF reader for camera, lens, exposure, and capture date
- Lossless photograph export and framed gallery-card export, both downloaded in the browser
- Zero-upload privacy: photographs, LUTs, palettes, and exports stay on the machine
- Structural invariant lint and CI gates for engine purity, achromatic UI, WebGL ownership, shortcut guards, and outbound network isolation
- Production security headers for Cloudflare Pages and Vercel, plus a tag-triggered static build artifact
