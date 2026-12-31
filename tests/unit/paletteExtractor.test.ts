import { describe, expect, it } from 'vitest'
import chroma from 'chroma-js'
import {
  PALETTE_INK_DARK,
  PALETTE_INK_LIGHT,
  PALETTE_SWATCH_COUNT,
  contrastSafeInk,
  extractPaletteFromRgba,
  isPaletteHex,
  rgbToHex,
  serializePaletteCssVariables,
  sortPalettePerceptually,
} from '../../src/engine/paletteExtractor'

function fillRect(
  data: Uint8ClampedArray,
  width: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  g: number,
  b: number,
): void {
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const offset = (y * width + x) * 4
      data[offset] = r
      data[offset + 1] = g
      data[offset + 2] = b
      data[offset + 3] = 255
    }
  }
}

describe('paletteExtractor', () => {
  it('formats RGB triples as uppercase #RRGGBB hex', () => {
    expect(rgbToHex(18, 52, 86)).toBe('#123456')
    expect(isPaletteHex('#A1B2C3')).toBe(true)
    expect(isPaletteHex('#abc')).toBe(false)
  })

  it('extracts five dominant swatches with coverage share and order', () => {
    const width = 40
    const height = 20
    const data = new Uint8ClampedArray(width * height * 4)
    fillRect(data, width, 0, 0, 16, 20, 220, 32, 32)
    fillRect(data, width, 16, 0, 26, 20, 32, 180, 64)
    fillRect(data, width, 26, 0, 32, 20, 32, 64, 210)
    fillRect(data, width, 32, 0, 37, 20, 230, 210, 40)
    fillRect(data, width, 37, 0, 40, 20, 18, 18, 18)

    const swatches = extractPaletteFromRgba(data, width, height)
    expect(swatches).toHaveLength(PALETTE_SWATCH_COUNT)

    const shareSum = swatches.reduce((sum, swatch) => sum + swatch.share, 0)
    expect(shareSum).toBeGreaterThan(0.98)
    expect(shareSum).toBeLessThan(1.02)

    for (const [index, swatch] of swatches.entries()) {
      expect(isPaletteHex(swatch.hex)).toBe(true)
      expect(swatch.order).toBe(index)
      expect(swatch.rgb.r).toBeGreaterThanOrEqual(0)
      expect(swatch.rgb.g).toBeLessThanOrEqual(255)
      expect(swatch.hex).toBe(rgbToHex(swatch.rgb.r, swatch.rgb.g, swatch.rgb.b))
    }

    const lightness = swatches.map((swatch) => chroma(swatch.hex).oklch()[0] ?? 0)
    for (let index = 1; index < lightness.length; index += 1) {
      expect(lightness[index] ?? 0).toBeGreaterThanOrEqual(lightness[index - 1] ?? 0)
    }
    const hexes = new Set(swatches.map((swatch) => swatch.hex))
    expect(hexes.size).toBeGreaterThanOrEqual(4)
  })

  it('pads a flat image to five valid swatches', () => {
    const width = 8
    const height = 8
    const data = new Uint8ClampedArray(width * height * 4)
    fillRect(data, width, 0, 0, width, height, 90, 90, 90)

    const swatches = extractPaletteFromRgba(data, width, height)
    expect(swatches).toHaveLength(5)
    expect(swatches.every((swatch) => isPaletteHex(swatch.hex))).toBe(true)
    expect(swatches[0]?.hex).toBe('#5A5A5A')
  })

  it('serializes palette CSS variables for clipboard copy', () => {
    const swatches = extractPaletteFromRgba(
      Uint8ClampedArray.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255]),
      2,
      2,
    )
    const serialized = serializePaletteCssVariables(swatches)
    expect(serialized).toContain('--palette-1:')
    expect(serialized.split('\n')).toHaveLength(5)
  })

  it('sorts swatches by OKLCH lightness and picks WCAG contrast-safe ink', () => {
    const unsorted = extractPaletteFromRgba(
      Uint8ClampedArray.from([
        240, 240, 240, 255, 18, 18, 18, 255, 180, 40, 40, 255, 40, 90, 180, 255,
      ]),
      2,
      2,
    )
    const sorted = sortPalettePerceptually(unsorted)
    const lightness = sorted.map((swatch) => chroma(swatch.hex).oklch()[0] ?? 0)
    expect(lightness).toEqual([...lightness].sort((left, right) => left - right))

    expect(contrastSafeInk('#141414')).toBe(PALETTE_INK_LIGHT)
    expect(contrastSafeInk('#E6E6E6')).toBe(PALETTE_INK_DARK)
    expect(chroma.contrast('#141414', contrastSafeInk('#141414'))).toBeGreaterThanOrEqual(4.5)
    expect(chroma.contrast('#E6E6E6', contrastSafeInk('#E6E6E6'))).toBeGreaterThanOrEqual(4.5)
  })
})
