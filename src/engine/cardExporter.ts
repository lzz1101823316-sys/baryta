import type { CubeLut } from './cubeParser'
import { createIdentityCubeLut } from './lutSample'
import type { PaletteSwatch } from './paletteExtractor'
import { DARKROOM_TOKENS } from './tokens'
import { LutWebGLRenderer } from './webglRenderer'

export type PhotoExportFormat = 'png' | 'jpeg'
export type GalleryFrameStyle = 'dark' | 'paper'
export type ExportMode = 'photo' | 'card'

export type GalleryCardLayout = {
  width: number
  height: number
  photoX: number
  photoY: number
  photoWidth: number
  photoHeight: number
  paletteY: number
  metaY: number
}

export type GalleryCardInput = {
  photo: CanvasImageSource
  photoWidth: number
  photoHeight: number
  swatches: readonly PaletteSwatch[]
  lutTitle: string
  intensityPercent: number
  exifLine: string
  frame: GalleryFrameStyle
  maxEdge?: number
}

export type GradedPhotoExportOptions = {
  image: HTMLImageElement | ImageBitmap | HTMLCanvasElement
  lut: CubeLut | null
  intensity: number
  format: PhotoExportFormat
  quality?: number
}

const IDENTITY_LUT = createIdentityCubeLut(2, 'Original')
const DEFAULT_CARD_MAX_EDGE = 2400
const CARD_PADDING = 56
const CARD_PALETTE_HEIGHT = 44
const CARD_META_HEIGHT = 92

export function mimeForFormat(format: PhotoExportFormat): string {
  return format === 'jpeg' ? 'image/jpeg' : 'image/png'
}

export function extensionForFormat(format: PhotoExportFormat): string {
  return format === 'jpeg' ? 'jpg' : 'png'
}

export function clampJpegQuality(quality: number): number {
  if (!Number.isFinite(quality)) {
    return 0.92
  }

  return Math.min(1, Math.max(0.4, quality))
}

export function exportFilename(mode: ExportMode, format: PhotoExportFormat): string {
  const stem = mode === 'card' ? 'baryta-gallery-card' : 'baryta-graded'
  return `${stem}.${extensionForFormat(format)}`
}

export function galleryCardLayout(
  photoWidth: number,
  photoHeight: number,
  maxEdge = DEFAULT_CARD_MAX_EDGE,
): GalleryCardLayout {
  const safeWidth = Math.max(1, photoWidth)
  const safeHeight = Math.max(1, photoHeight)
  const innerMax = Math.max(1, maxEdge - CARD_PADDING * 2)
  const scale = Math.min(1, innerMax / Math.max(safeWidth, safeHeight))
  const drawWidth = Math.max(1, Math.round(safeWidth * scale))
  const drawHeight = Math.max(1, Math.round(safeHeight * scale))
  const width = drawWidth + CARD_PADDING * 2
  const height = CARD_PADDING + drawHeight + 28 + CARD_PALETTE_HEIGHT + CARD_META_HEIGHT

  return {
    width,
    height,
    photoX: CARD_PADDING,
    photoY: CARD_PADDING,
    photoWidth: drawWidth,
    photoHeight: drawHeight,
    paletteY: CARD_PADDING + drawHeight + 28,
    metaY: CARD_PADDING + drawHeight + 28 + CARD_PALETTE_HEIGHT + 18,
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = filename
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl)
  }, 1000)
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: PhotoExportFormat,
  quality?: number,
): Promise<Blob> {
  const mime = mimeForFormat(format)
  const resolvedQuality = format === 'jpeg' ? clampJpegQuality(quality ?? 0.92) : undefined

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas export produced an empty blob.'))
          return
        }
        resolve(blob)
      },
      mime,
      resolvedQuality,
    )
  })
}

export async function exportGradedPhotoBlob(options: GradedPhotoExportOptions): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const renderer = new LutWebGLRenderer(canvas)

  try {
    renderer.setImage(options.image)
    renderer.setLut(options.lut ?? IDENTITY_LUT)
    renderer.render({
      intensity: options.lut ? options.intensity : 1,
      splitPos: 0,
      showOriginal: options.lut === null,
    })
    return await renderer.exportBlob(
      mimeForFormat(options.format),
      options.format === 'jpeg' ? clampJpegQuality(options.quality ?? 0.92) : undefined,
    )
  } finally {
    renderer.dispose()
  }
}

export function renderGalleryCard(input: GalleryCardInput): HTMLCanvasElement {
  const layout = galleryCardLayout(input.photoWidth, input.photoHeight, input.maxEdge)
  const canvas = document.createElement('canvas')
  canvas.width = layout.width
  canvas.height = layout.height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Unable to create a 2D context for the gallery card.')
  }

  const palette = framePalette(input.frame)
  context.fillStyle = palette.background
  context.fillRect(0, 0, layout.width, layout.height)

  context.fillStyle = palette.photoWell
  context.fillRect(layout.photoX - 1, layout.photoY - 1, layout.photoWidth + 2, layout.photoHeight + 2)
  context.drawImage(
    input.photo,
    layout.photoX,
    layout.photoY,
    layout.photoWidth,
    layout.photoHeight,
  )

  drawPaletteStrip(context, layout, input.swatches, palette)
  drawMeta(context, layout, input, palette)
  return canvas
}

export async function exportGalleryCardBlob(
  input: GalleryCardInput,
  format: PhotoExportFormat,
  quality?: number,
): Promise<Blob> {
  const canvas = renderGalleryCard(input)
  return canvasToBlob(canvas, format, quality)
}

export async function renderGradedPhotoCanvas(
  image: HTMLImageElement | ImageBitmap | HTMLCanvasElement,
  lut: CubeLut | null,
  intensity: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const renderer = new LutWebGLRenderer(canvas)

  try {
    renderer.setImage(image)
    renderer.setLut(lut ?? IDENTITY_LUT)
    renderer.render({
      intensity: lut ? intensity : 1,
      splitPos: 0,
      showOriginal: lut === null,
    })

    const copy = document.createElement('canvas')
    renderer.copyFrameTo(copy)
    return copy
  } finally {
    renderer.dispose()
  }
}

function drawPaletteStrip(
  context: CanvasRenderingContext2D,
  layout: GalleryCardLayout,
  swatches: readonly PaletteSwatch[],
  palette: FramePalette,
): void {
  const count = Math.max(1, swatches.length)
  const gap = 10
  const swatchWidth = (layout.photoWidth - gap * (count - 1)) / count

  swatches.forEach((swatch, index) => {
    const x = layout.photoX + index * (swatchWidth + gap)
    context.fillStyle = swatch.hex
    context.fillRect(x, layout.paletteY, swatchWidth, 18)
    context.fillStyle = palette.muted
    context.font = '12px "JetBrains Mono", ui-monospace, monospace'
    context.fillText(swatch.hex, x, layout.paletteY + 36)
  })
}

function drawMeta(
  context: CanvasRenderingContext2D,
  layout: GalleryCardLayout,
  input: GalleryCardInput,
  palette: FramePalette,
): void {
  context.fillStyle = palette.text
  context.font = '600 20px ui-sans-serif, system-ui, sans-serif'
  context.fillText(`${input.lutTitle}  ·  ${input.intensityPercent}%`, layout.photoX, layout.metaY)

  context.fillStyle = palette.muted
  context.font = '14px ui-sans-serif, system-ui, sans-serif'
  context.fillText(input.exifLine, layout.photoX, layout.metaY + 28)

  context.fillStyle = palette.faint
  context.font = '12px ui-sans-serif, system-ui, sans-serif'
  context.fillText('Baryta  ·  100% Local · Zero Upload', layout.photoX, layout.metaY + 52)
}

type FramePalette = {
  background: string
  photoWell: string
  text: string
  muted: string
  faint: string
}

function framePalette(frame: GalleryFrameStyle): FramePalette {
  if (frame === 'paper') {
    return {
      background: '#f2f2f2',
      photoWell: '#d6d6d6',
      text: '#1c1c1c',
      muted: '#595959',
      faint: '#8c8c8c',
    }
  }

  return {
    background: DARKROOM_TOKENS.bgCanvas,
    photoWell: DARKROOM_TOKENS.bgElevated,
    text: DARKROOM_TOKENS.textPrimary,
    muted: DARKROOM_TOKENS.textSecondary,
    faint: DARKROOM_TOKENS.textMuted,
  }
}
