import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { scanRepo, scanSource } from '../../scripts/check-invariants.mjs'

describe('encoded visual and privacy invariants', () => {
  it('accepts the current application source, styles, and favicon', () => {
    expect(scanRepo()).toEqual([])
  })

  it('rejects Tailwind slate, zinc, and blue-tinted palettes', () => {
    expect(scanSource(join(process.cwd(), 'src/example.tsx'), 'className="bg-slate-900 text-zinc-400"')).toEqual(
      expect.arrayContaining([
        expect.stringContaining('banned Tailwind slate/zinc/gray or blue-tinted palette'),
      ]),
    )
    expect(scanSource(join(process.cwd(), 'src/example.tsx'), 'className="text-blue-500"')).toEqual(
      expect.arrayContaining([
        expect.stringContaining('banned Tailwind slate/zinc/gray or blue-tinted palette'),
      ]),
    )
  })

  it('rejects blue-tinted and other chromatic UI colors', () => {
    expect(scanSource(join(process.cwd(), 'src/index.css'), 'color: #1e293b;')).toEqual(
      expect.arrayContaining([expect.stringContaining('chromatic or blue-tinted color #1e293b')]),
    )
    expect(scanSource(join(process.cwd(), 'src/index.css'), 'color: rgb(30, 41, 59);')).toEqual(
      expect.arrayContaining([expect.stringContaining('chromatic or blue-tinted color rgb(30, 41, 59)')]),
    )
  })

  it('rejects remote URLs and stray WebGL ownership', () => {
    expect(
      scanSource(join(process.cwd(), 'src/main.tsx'), 'const cdn = "https://fonts.example/font.css"'),
    ).toEqual(expect.arrayContaining([expect.stringContaining('remote URL found')]))

    const fixtureDir = mkdtempSync(join(tmpdir(), 'baryta-invariant-'))
    const strayContext = join(fixtureDir, 'stray.ts')
    writeFileSync(strayContext, "canvas.getContext('webgl2')\n")
    expect(scanSource(strayContext, "canvas.getContext('webgl2')")).toEqual(
      expect.arrayContaining([expect.stringContaining('WebGL context created outside LutWebGLRenderer')]),
    )
    expect(scanSource(strayContext, 'gl.UNPACK_FLIP_Y_WEBGL')).toEqual(
      expect.arrayContaining([expect.stringContaining('UNPACK_FLIP_Y_WEBGL used outside')]),
    )
  })
})
