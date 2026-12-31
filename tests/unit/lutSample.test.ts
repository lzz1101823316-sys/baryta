import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCubeFile } from '../../src/engine/cubeParser'
import { createIdentityCubeLut, sampleCubeLut } from '../../src/engine/lutSample'

function cubeFromTransform(
  size: number,
  transform: (r: number, g: number, b: number) => [number, number, number],
): string {
  const rows = [`LUT_3D_SIZE ${size}`]
  const denom = size - 1
  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        const [or, og, ob] = transform(r / denom, g / denom, b / denom)
        rows.push(`${or} ${og} ${ob}`)
      }
    }
  }
  return rows.join('\n')
}

function expectRgbClose(
  actual: [number, number, number],
  expected: [number, number, number],
  digits = 5,
): void {
  expect(actual[0]).toBeCloseTo(expected[0], digits)
  expect(actual[1]).toBeCloseTo(expected[1], digits)
  expect(actual[2]).toBeCloseTo(expected[2], digits)
}

describe('LUT color mapping', () => {
  it('leaves RGB unchanged through an identity LUT', () => {
    const lut = parseCubeFile(cubeFromTransform(9, (r, g, b) => [r, g, b]), 'identity')
    const samples: Array<[number, number, number]> = [
      [0, 0, 0],
      [1, 1, 1],
      [0.2, 0.4, 0.6],
      [0.75, 0.1, 0.33],
      [0.5, 0.5, 0.5],
    ]

    for (const sample of samples) {
      expectRgbClose(sampleCubeLut(lut, sample[0], sample[1], sample[2]), sample)
    }
  })

  it('applies a channel-swap LUT without reversing the R/B axes', () => {
    const lut = parseCubeFile(
      cubeFromTransform(5, (r, g, b) => [b, g, r]),
      'swap-rb',
    )

    expectRgbClose(sampleCubeLut(lut, 0.2, 0.4, 0.8), [0.8, 0.4, 0.2])
    expectRgbClose(sampleCubeLut(lut, 0, 0.5, 1), [1, 0.5, 0])
    expectRgbClose(sampleCubeLut(lut, 1, 0, 0), [0, 0, 1])
  })

  it('applies a known tint LUT to exact expected RGB values', () => {
    const lut = parseCubeFile(
      cubeFromTransform(5, (r, g, b) => [r * 0.5, g, Math.min(1, b + 0.25)]),
      'tint',
    )

    expectRgbClose(sampleCubeLut(lut, 0.4, 0.2, 0.1), [0.2, 0.2, 0.35])
    expectRgbClose(sampleCubeLut(lut, 1, 0, 0), [0.5, 0, 0.25])
  })

  it('honors DOMAIN_MIN/MAX before sampling', () => {
    const lut = parseCubeFile(
      [
        'LUT_3D_SIZE 2',
        'DOMAIN_MIN 0.0 0.0 0.0',
        'DOMAIN_MAX 2.0 2.0 2.0',
        '0 0 0',
        '1 0 0',
        '0 1 0',
        '1 1 0',
        '0 0 1',
        '1 0 1',
        '0 1 1',
        '1 1 1',
      ].join('\n'),
    )

    expectRgbClose(sampleCubeLut(lut, 1, 1, 1), [0.5, 0.5, 0.5])
  })

  it('creates a packed 2x2x2 identity LUT for renderer bootstrap', () => {
    const lut = createIdentityCubeLut(2)
    expect(lut.data).toHaveLength(32)
    expectRgbClose(sampleCubeLut(lut, 0.25, 0.5, 0.75), [0.25, 0.5, 0.75])
  })

  it('parses the bundled sample LUTs', () => {
    for (const name of ['classic-chrome', 'cinema-warm', 'baryta-mono']) {
      const content = readFileSync(join(process.cwd(), 'public/samples/luts', `${name}.cube`), 'utf8')
      const lut = parseCubeFile(content)
      expect(lut.size).toBe(17)
      expect(lut.data).toHaveLength(17 ** 3 * 4)
      expect(lut.title.length).toBeGreaterThan(0)
    }
  })
})
