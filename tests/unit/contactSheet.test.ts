import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ORIGINAL_LOOK_KEY,
  buildContactSheetLooks,
  contactSheetLookIds,
  contactSheetPageCount,
  contactSheetPageSize,
  pageIndexForLook,
  paintContactSheetTiles,
  sliceContactSheetPage,
  type ContactSheetPaintRenderer,
} from '../../src/engine/contactSheet'
import { createIdentityCubeLut } from '../../src/engine/lutSample'

const GRID_SOURCE = readFileSync(join(process.cwd(), 'src/components/ContactSheetGrid.tsx'), 'utf8')
const RENDERER_SOURCE = readFileSync(join(process.cwd(), 'src/engine/webglRenderer.ts'), 'utf8')

function sampleLuts(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `lut-${index + 1}`,
    title: `Look ${index + 1}`,
    lut: createIdentityCubeLut(2, `Look ${index + 1}`),
    starred: index % 2 === 0,
  }))
}

describe('contact sheet layout', () => {
  it('sizes 2×2 and 3×3 pages and slices overflow looks', () => {
    expect(contactSheetPageSize(2)).toBe(4)
    expect(contactSheetPageSize(3)).toBe(9)

    const looks = buildContactSheetLooks(sampleLuts(10), false)
    expect(looks).toHaveLength(11)
    expect(looks[0]?.key).toBe(ORIGINAL_LOOK_KEY)
    expect(contactSheetPageCount(looks.length, 2)).toBe(3)
    expect(contactSheetPageCount(looks.length, 3)).toBe(2)

    expect(sliceContactSheetPage(looks, 0, 2).map((look) => look.key)).toEqual([
      'original',
      'lut-1',
      'lut-2',
      'lut-3',
    ])
    expect(sliceContactSheetPage(looks, 2, 2).map((look) => look.key)).toEqual([
      'lut-8',
      'lut-9',
      'lut-10',
    ])
    expect(sliceContactSheetPage(looks, 1, 3)).toHaveLength(2)
  })

  it('keeps Original visible and honors the starred-only filter', () => {
    const looks = buildContactSheetLooks(sampleLuts(4), true)
    expect(looks.map((look) => look.key)).toEqual(['original', 'lut-1', 'lut-3'])
    expect(contactSheetLookIds(looks)).toBe('original\0lut-1\0lut-3')
    expect(pageIndexForLook(looks, 'lut-3', 2)).toBe(0)
    expect(pageIndexForLook(buildContactSheetLooks(sampleLuts(8), false), 'lut-8', 2)).toBe(2)
  })
})

describe('single-context contact sheet painting', () => {
  it('grades each tile on one renderer and skips unchanged tiles', () => {
    const identity = createIdentityCubeLut(2, 'Original')
    const looks = buildContactSheetLooks(sampleLuts(3), false)
    const canvases = new Map<string, HTMLCanvasElement>()
    for (const look of looks) {
      canvases.set(look.key, { width: 0, height: 0 } as HTMLCanvasElement)
    }

    const calls: string[] = []
    const renderer: ContactSheetPaintRenderer = {
      setLut(lut) {
        calls.push(`setLut:${lut.title}`)
      },
      render() {
        calls.push('render')
      },
      copyFrameTo(target) {
        target.width = 8
        target.height = 8
        calls.push('copy')
      },
    }

    const first = paintContactSheetTiles({
      renderer,
      looks,
      intensity: 1,
      canvases,
      identityLut: identity,
    })

    expect(first.paintedKeys).toEqual(['original', 'lut-1', 'lut-2', 'lut-3'])
    expect(first.skippedKeys).toEqual([])
    expect(calls.filter((entry) => entry === 'copy')).toHaveLength(4)
    expect(calls.some((entry) => entry.startsWith('setImage'))).toBe(false)

    calls.length = 0
    const second = paintContactSheetTiles({
      renderer,
      looks,
      intensity: 1,
      canvases,
      identityLut: identity,
      previousSignatures: first.signatures,
      previousCanvases: first.paintedCanvases,
    })

    expect(second.paintedKeys).toEqual([])
    expect(second.skippedKeys).toEqual(['original', 'lut-1', 'lut-2', 'lut-3'])
    expect(calls).toEqual([])

    const third = paintContactSheetTiles({
      renderer,
      looks,
      intensity: 0.5,
      canvases,
      identityLut: identity,
      previousSignatures: second.signatures,
      previousCanvases: second.paintedCanvases,
    })

    expect(third.paintedKeys).toEqual(['original', 'lut-1', 'lut-2', 'lut-3'])

    const remounted = new Map(canvases)
    remounted.set('lut-1', { width: 300, height: 150 } as HTMLCanvasElement)
    const fourth = paintContactSheetTiles({
      renderer,
      looks,
      intensity: 0.5,
      canvases: remounted,
      identityLut: identity,
      previousSignatures: third.signatures,
      previousCanvases: third.paintedCanvases,
    })
    expect(fourth.paintedKeys).toEqual(['lut-1'])
    expect(fourth.skippedKeys).toEqual(['original', 'lut-2', 'lut-3'])
  })

  it('keeps ContactSheetGrid on one offscreen renderer and splits image upload from selection', () => {
    expect(GRID_SOURCE).toContain('useRef<Map<string, HTMLCanvasElement>>(new Map())')
    expect(GRID_SOURCE.match(/new LutWebGLRenderer/g)?.length).toBe(1)
    expect(GRID_SOURCE).toContain('document.createElement(\'canvas\')')
    expect(GRID_SOURCE).toContain('renderer.setImage(image)')
    expect(GRID_SOURCE).toContain('rendererRef.current?.dispose()')
    expect(GRID_SOURCE).not.toContain('getContext(\'webgl2\'')

    const imageEffect = GRID_SOURCE.slice(
      GRID_SOURCE.indexOf('decodePhotoUrl(darkroom.photoUrl)'),
      GRID_SOURCE.indexOf('}, [darkroom.photoUrl])'),
    )
    expect(imageEffect).toContain('renderer.setImage(image)')
    expect(imageEffect).not.toContain('selectedLutId')

    const paintEffect = GRID_SOURCE.slice(
      GRID_SOURCE.indexOf('useLayoutEffect(() => {\n    paintTilesRef.current()'),
      GRID_SOURCE.indexOf('[lookIds, darkroom.intensity, safePage, gridSize, visibleLooks.length]'),
    )
    expect(paintEffect).toContain('paintTilesRef.current()')
    expect(paintEffect).not.toContain('setImage')
    expect(paintEffect).not.toContain('selectedLutId')
    expect(paintEffect).not.toContain('starred')
  })

  it('loses the WebGL2 context when the shared renderer is disposed', () => {
    expect(RENDERER_SOURCE).toContain("getExtension('WEBGL_lose_context')")
    expect(RENDERER_SOURCE).toContain('loseContext()')
  })
})
