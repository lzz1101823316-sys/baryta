import type { CubeLut } from './cubeParser'

/**
 * CPU equivalent of the WebGL2 3D LUT sampler, including domain normalization
 * and the half-texel center offset used by the fragment shader.
 */
export function sampleCubeLut(
  lut: CubeLut,
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  const nr = normalizeChannel(r, lut.domainMin[0], lut.domainMax[0])
  const ng = normalizeChannel(g, lut.domainMin[1], lut.domainMax[1])
  const nb = normalizeChannel(b, lut.domainMin[2], lut.domainMax[2])

  const scale = (lut.size - 1) / lut.size
  const offset = 0.5 / lut.size
  const u = nr * scale + offset
  const v = ng * scale + offset
  const w = nb * scale + offset

  return sampleTrilinear(lut, u, v, w)
}

export function createIdentityCubeLut(size = 2, title = 'Identity'): CubeLut {
  if (!Number.isInteger(size) || size < 2) {
    throw new Error(`Identity LUT size must be an integer >= 2, received ${size}.`)
  }

  const data = new Float32Array(size * size * size * 4)
  let offset = 0
  const denom = size - 1

  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        data[offset] = r / denom
        data[offset + 1] = g / denom
        data[offset + 2] = b / denom
        data[offset + 3] = 1
        offset += 4
      }
    }
  }

  return {
    title,
    size,
    domainMin: [0, 0, 0],
    domainMax: [1, 1, 1],
    data,
  }
}

function normalizeChannel(value: number, min: number, max: number): number {
  const range = max - min
  if (range === 0) {
    return 0
  }
  return clamp01((value - min) / range)
}

function sampleTrilinear(
  lut: CubeLut,
  u: number,
  v: number,
  w: number,
): [number, number, number] {
  const size = lut.size
  const x = clamp(u * size - 0.5, 0, size - 1)
  const y = clamp(v * size - 0.5, 0, size - 1)
  const z = clamp(w * size - 0.5, 0, size - 1)

  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const z0 = Math.floor(z)
  const x1 = Math.min(x0 + 1, size - 1)
  const y1 = Math.min(y0 + 1, size - 1)
  const z1 = Math.min(z0 + 1, size - 1)

  const tx = x - x0
  const ty = y - y0
  const tz = z - z0

  const c000 = readTexel(lut, x0, y0, z0)
  const c100 = readTexel(lut, x1, y0, z0)
  const c010 = readTexel(lut, x0, y1, z0)
  const c110 = readTexel(lut, x1, y1, z0)
  const c001 = readTexel(lut, x0, y0, z1)
  const c101 = readTexel(lut, x1, y0, z1)
  const c011 = readTexel(lut, x0, y1, z1)
  const c111 = readTexel(lut, x1, y1, z1)

  const c00 = mixRgb(c000, c100, tx)
  const c10 = mixRgb(c010, c110, tx)
  const c01 = mixRgb(c001, c101, tx)
  const c11 = mixRgb(c011, c111, tx)
  const c0 = mixRgb(c00, c10, ty)
  const c1 = mixRgb(c01, c11, ty)
  return mixRgb(c0, c1, tz)
}

function readTexel(
  lut: CubeLut,
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  const index = (r + g * lut.size + b * lut.size * lut.size) * 4
  const red = lut.data[index]
  const green = lut.data[index + 1]
  const blue = lut.data[index + 2]
  if (red === undefined || green === undefined || blue === undefined) {
    throw new Error(`LUT texel (${r}, ${g}, ${b}) is out of range.`)
  }
  return [red, green, blue]
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function clamp01(value: number): number {
  return clamp(value, 0, 1)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
