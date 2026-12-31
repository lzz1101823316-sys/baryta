import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RENDERER_SOURCE = readFileSync(join(process.cwd(), 'src/engine/webglRenderer.ts'), 'utf8')
const SPLIT_SOURCE = readFileSync(join(process.cwd(), 'src/components/SplitCanvas.tsx'), 'utf8')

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
    expect(RENDERER_SOURCE).toContain('function withUnpackFlipY')
    expect(RENDERER_SOURCE).toContain('function disableUnpackFlipY')
    expect(RENDERER_SOURCE).toContain('withUnpackFlipY(gl, () => {')

    const helperStart = RENDERER_SOURCE.indexOf('function withUnpackFlipY')
    const helperEnd = RENDERER_SOURCE.indexOf('function resolveOptions')
    const helperSource = RENDERER_SOURCE.slice(helperStart, helperEnd)
    expect(helperSource).toContain('UNPACK_FLIP_Y_WEBGL, true')
    expect(helperSource).toContain('disableUnpackFlipY(gl)')

    const setImageStart = RENDERER_SOURCE.indexOf('setImage(source: ImageSource2D)')
    const setLutStart = RENDERER_SOURCE.indexOf('setLut(lut: CubeLut)')
    const setImageSource = RENDERER_SOURCE.slice(setImageStart, setLutStart)
    expect(setImageSource).toContain('withUnpackFlipY(gl, () => {')
    expect(setImageSource).toContain('texImage2D')
    expect(setImageSource).not.toContain('UNPACK_FLIP_Y_WEBGL, true')

    const uploadLutStart = RENDERER_SOURCE.indexOf('private uploadLut')
    const prepareStart = RENDERER_SOURCE.indexOf('private prepareImageSource')
    const uploadLutSource = RENDERER_SOURCE.slice(uploadLutStart, prepareStart)
    expect(uploadLutSource).toContain('disableUnpackFlipY(gl)')
    expect(uploadLutSource).toContain('texImage3D')
    expect(uploadLutSource).not.toContain('UNPACK_FLIP_Y_WEBGL, true')
    expect(uploadLutSource).not.toContain('withUnpackFlipY')
  })

  it('bootstraps a 2x2x2 identity LUT and guards MAX_TEXTURE_SIZE', () => {
    expect(RENDERER_SOURCE).toContain('createIdentityCubeLut(2')
    expect(RENDERER_SOURCE).toContain('MAX_TEXTURE_SIZE')
  })

  it('refuses to boot a renderer on a lost WebGL2 context', () => {
    expect(RENDERER_SOURCE).toContain('gl.isContextLost()')
  })

  it('creates a fresh SplitCanvas WebGL canvas on every mount', () => {
    expect(SPLIT_SOURCE).toContain("document.createElement('canvas')")
    expect(SPLIT_SOURCE).toContain('canvas.remove()')
    expect(SPLIT_SOURCE).toContain('rendererRef.current?.dispose()')
  })
})
