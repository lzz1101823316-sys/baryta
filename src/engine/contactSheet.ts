import type { CubeLut } from './cubeParser'

export const ORIGINAL_LOOK_KEY = 'original'

export type ContactSheetGridSize = 2 | 3

export type ContactSheetLutInput = {
  id: string
  title: string
  lut: CubeLut
  starred: boolean
}

export type ContactSheetLook = {
  key: string
  lutId: string | null
  title: string
  lut: CubeLut | null
  starred: boolean
}

export type ContactSheetPaintRenderer = {
  setLut: (lut: CubeLut) => void
  render: (options: {
    intensity: number
    splitPos?: number
    showOriginal?: boolean
  }) => void
  copyFrameTo: (target: HTMLCanvasElement) => void
}

export type PaintContactSheetTilesOptions = {
  renderer: ContactSheetPaintRenderer
  looks: readonly ContactSheetLook[]
  intensity: number
  canvases: Map<string, HTMLCanvasElement>
  identityLut: CubeLut
  previousSignatures?: Map<string, string>
  previousCanvases?: Map<string, HTMLCanvasElement>
}

export type PaintContactSheetTilesResult = {
  paintedKeys: string[]
  skippedKeys: string[]
  signatures: Map<string, string>
  paintedCanvases: Map<string, HTMLCanvasElement>
}

export function contactSheetPageSize(gridSize: ContactSheetGridSize): number {
  return gridSize * gridSize
}

export function contactSheetPageCount(
  tileCount: number,
  gridSize: ContactSheetGridSize,
): number {
  const pageSize = contactSheetPageSize(gridSize)
  if (tileCount <= 0) {
    return 1
  }

  return Math.ceil(tileCount / pageSize)
}

export function clampContactSheetPage(page: number, pageCount: number): number {
  if (pageCount <= 1) {
    return 0
  }

  return Math.min(Math.max(0, page), pageCount - 1)
}

export function sliceContactSheetPage<T>(
  tiles: readonly T[],
  page: number,
  gridSize: ContactSheetGridSize,
): T[] {
  const pageCount = contactSheetPageCount(tiles.length, gridSize)
  const safePage = clampContactSheetPage(page, pageCount)
  const pageSize = contactSheetPageSize(gridSize)
  const start = safePage * pageSize
  return tiles.slice(start, start + pageSize)
}

export function pageIndexForLook(
  looks: readonly ContactSheetLook[],
  lutId: string | null,
  gridSize: ContactSheetGridSize,
): number {
  const key = lutId ?? ORIGINAL_LOOK_KEY
  const index = looks.findIndex((look) => look.key === key)
  if (index < 0) {
    return 0
  }

  return Math.floor(index / contactSheetPageSize(gridSize))
}

export function buildContactSheetLooks(
  luts: readonly ContactSheetLutInput[],
  starredOnly: boolean,
): ContactSheetLook[] {
  const visible = starredOnly ? luts.filter((entry) => entry.starred) : luts
  return [
    {
      key: ORIGINAL_LOOK_KEY,
      lutId: null,
      title: 'Original (No LUT)',
      lut: null,
      starred: false,
    },
    ...visible.map((entry) => ({
      key: entry.id,
      lutId: entry.id,
      title: entry.title,
      lut: entry.lut,
      starred: entry.starred,
    })),
  ]
}

export function contactSheetLookIds(looks: readonly ContactSheetLook[]): string {
  return looks.map((look) => look.key).join('\0')
}

export function tilePaintSignature(look: ContactSheetLook, intensity: number): string {
  const lutSize = look.lut?.size ?? 0
  return `${look.key}:${intensity}:${lutSize}`
}

/**
 * Sequentially grades each visible look on one shared renderer and blits the
 * frame into that tile's 2D canvas. Image upload stays outside this helper so
 * selection and starring never re-upload the photograph.
 */
export function paintContactSheetTiles(
  options: PaintContactSheetTilesOptions,
): PaintContactSheetTilesResult {
  const signatures = new Map(options.previousSignatures)
  const paintedCanvases = new Map(options.previousCanvases)
  const paintedKeys: string[] = []
  const skippedKeys: string[] = []

  for (const look of options.looks) {
    const canvas = options.canvases.get(look.key)
    if (!canvas) {
      continue
    }

    const signature = tilePaintSignature(look, options.intensity)
    if (
      signatures.get(look.key) === signature &&
      paintedCanvases.get(look.key) === canvas &&
      canvas.width > 0
    ) {
      skippedKeys.push(look.key)
      continue
    }

    options.renderer.setLut(look.lut ?? options.identityLut)
    options.renderer.render({
      intensity: look.lut ? options.intensity : 1,
      splitPos: 0,
      showOriginal: look.lut === null,
    })
    options.renderer.copyFrameTo(canvas)
    signatures.set(look.key, signature)
    paintedCanvases.set(look.key, canvas)
    paintedKeys.push(look.key)
  }

  return { paintedKeys, skippedKeys, signatures, paintedCanvases }
}
