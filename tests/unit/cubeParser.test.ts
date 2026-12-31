import { describe, expect, it } from 'vitest'
import { parseCubeFile } from '../../src/engine/cubeParser'

function identityCube(size: number, extras: string[] = []): string {
  const rows: string[] = [
    '# identity fixture',
    ...extras,
    `LUT_3D_SIZE ${size}`,
  ]

  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        const denom = size - 1
        rows.push(`${r / denom} ${g / denom} ${b / denom}`)
      }
    }
  }

  return rows.join('\n')
}

describe('parseCubeFile', () => {
  it('parses a valid 3D cube with comments, quoted TITLE, and domain bounds', () => {
    const lut = parseCubeFile(
      identityCube(2, [
        'TITLE "Studio Neutral"',
        'DOMAIN_MIN 0.0 0.0 0.0',
        'DOMAIN_MAX 1.0 1.0 1.0',
      ]),
    )

    expect(lut.title).toBe('Studio Neutral')
    expect(lut.size).toBe(2)
    expect(lut.domainMin).toEqual([0, 0, 0])
    expect(lut.domainMax).toEqual([1, 1, 1])
    expect(lut.data).toHaveLength(2 ** 3 * 4)
    expect(lut.data[3]).toBe(1)
  })

  it('accepts an unquoted TITLE and a fallback title', () => {
    const named = parseCubeFile(identityCube(2, ['TITLE Warm Print']))
    expect(named.title).toBe('Warm Print')

    const fallback = parseCubeFile(identityCube(2), 'classic-chrome')
    expect(fallback.title).toBe('classic-chrome')
  })

  it('defaults DOMAIN_MIN/MAX when they are omitted', () => {
    const lut = parseCubeFile(identityCube(2))
    expect(lut.domainMin).toEqual([0, 0, 0])
    expect(lut.domainMax).toEqual([1, 1, 1])
  })

  it('preserves custom DOMAIN_MIN and DOMAIN_MAX', () => {
    const lut = parseCubeFile(
      identityCube(2, ['DOMAIN_MIN -0.1 0.0 0.05', 'DOMAIN_MAX 1.1 1.0 0.95']),
    )
    expect(lut.domainMin).toEqual([-0.1, 0, 0.05])
    expect(lut.domainMax).toEqual([1.1, 1, 0.95])
  })

  it('rejects LUT_1D_SIZE with a descriptive error', () => {
    expect(() =>
      parseCubeFile(['LUT_1D_SIZE 16', '0 0 0', '1 1 1'].join('\n')),
    ).toThrow(/1D LUTs are not supported.*LUT_1D_SIZE/i)
  })

  it('rejects a triplet count mismatch', () => {
    const content = ['LUT_3D_SIZE 2', '0 0 0', '1 0 0', '0 1 0'].join('\n')
    expect(() => parseCubeFile(content)).toThrow(
      /triplet count mismatch: LUT_3D_SIZE 2 requires 8 RGB rows, but 3 were found/,
    )
  })

  it('rejects LUT_3D_SIZE outside 2..128', () => {
    expect(() => parseCubeFile('LUT_3D_SIZE 1\n0 0 0')).toThrow(/out of range/)
    expect(() => parseCubeFile('LUT_3D_SIZE 129\n0 0 0')).toThrow(/out of range/)
  })

  it('packs texels with R fastest, then G, then B, as RGBA with A = 1', () => {
    const size = 3
    const rows = ['TITLE "Packing"', `LUT_3D_SIZE ${size}`]

    for (let b = 0; b < size; b += 1) {
      for (let g = 0; g < size; g += 1) {
        for (let r = 0; r < size; r += 1) {
          rows.push(`${r} ${g} ${b}`)
        }
      }
    }

    const lut = parseCubeFile(rows.join('\n'))
    expect(lut.data).toHaveLength(size ** 3 * 4)

    let offset = 0
    for (let b = 0; b < size; b += 1) {
      for (let g = 0; g < size; g += 1) {
        for (let r = 0; r < size; r += 1) {
          expect(lut.data[offset]).toBe(r)
          expect(lut.data[offset + 1]).toBe(g)
          expect(lut.data[offset + 2]).toBe(b)
          expect(lut.data[offset + 3]).toBe(1)
          offset += 4
        }
      }
    }

    // Index 1 must be the next red step, not the next blue step.
    expect(Array.from(lut.data.slice(0, 4))).toEqual([0, 0, 0, 1])
    expect(Array.from(lut.data.slice(4, 8))).toEqual([1, 0, 0, 1])
    expect(Array.from(lut.data.slice(size * 4, size * 4 + 4))).toEqual([0, 1, 0, 1])
    expect(Array.from(lut.data.slice(size * size * 4, size * size * 4 + 4))).toEqual([0, 0, 1, 1])
  })
})
