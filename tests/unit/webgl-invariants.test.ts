import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RENDERER_SOURCE = readFileSync(join(process.cwd(), 'src/engine/webglRenderer.ts'), 'utf8')

describe('WebGL2 renderer invariants', () => {
  it('uploads 3D LUT textures as RGBA16F FLOAT with LINEAR filtering and clamp-to-edge', () => {
    expect(RENDERER_SOURCE).toContain('gl.RGBA16F')
    expect(RENDERER_SOURCE).toContain('gl.FLOAT')
    expect(RENDERER_SOURCE).toContain('gl.LINEAR')
    expect(RENDERER_SOURCE).toContain('gl.CLAMP_TO_EDGE')
    expect(RENDERER_SOURCE).toContain('TEXTURE_WRAP_R')
    expect(RENDERER_SOURCE).toContain('texImage3D')
  })

  it('samples with domain normalization and the half-texel center offset', () => {
    expect(RENDERER_SOURCE).toContain('u_domainMin')
    expect(RENDERER_SOURCE).toContain('u_domainMax')
    expect(RENDERER_SOURCE).toContain('scale = (u_lutSize - 1.0) / u_lutSize')
    expect(RENDERER_SOURCE).toContain('offset = 0.5 / u_lutSize')
    expect(RENDERER_SOURCE).toContain('lutCoord = normalized * scale + vec3(offset)')
  })

  it('isolates UNPACK_FLIP_Y_WEBGL to 2D photo uploads', () => {
    const flipTrue = RENDERER_SOURCE.indexOf('UNPACK_FLIP_Y_WEBGL, true')
    const texImage2D = RENDERER_SOURCE.indexOf('texImage2D')
    const flipFalseAfterPhoto = RENDERER_SOURCE.indexOf('UNPACK_FLIP_Y_WEBGL, false', flipTrue)
    const texImage3D = RENDERER_SOURCE.indexOf('texImage3D')

    expect(flipTrue).toBeGreaterThan(-1)
    expect(texImage2D).toBeGreaterThan(flipTrue)
    expect(flipFalseAfterPhoto).toBeGreaterThan(texImage2D)
    expect(texImage3D).toBeGreaterThan(-1)

    const uploadLutStart = RENDERER_SOURCE.indexOf('private uploadLut')
    expect(uploadLutStart).toBeGreaterThan(-1)
    const uploadLutSource = RENDERER_SOURCE.slice(uploadLutStart, texImage3D)
    expect(uploadLutSource).toContain('UNPACK_FLIP_Y_WEBGL, false')
    expect(uploadLutSource).not.toContain('UNPACK_FLIP_Y_WEBGL, true')
  })

  it('bootstraps a 2x2x2 identity LUT and guards MAX_TEXTURE_SIZE', () => {
    expect(RENDERER_SOURCE).toContain('createIdentityCubeLut(2')
    expect(RENDERER_SOURCE).toContain('MAX_TEXTURE_SIZE')
  })
})
