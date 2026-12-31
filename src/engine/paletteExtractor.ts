export const PALETTE_SWATCH_COUNT = 5
export const PALETTE_SAMPLE_MAX_EDGE = 64
const KMEANS_ITERATIONS = 8
const HEX_COLOR = /^#[0-9A-F]{6}$/

export type RgbColor = {
  r: number
  g: number
  b: number
}

export type PaletteSwatch = {
  hex: string
  rgb: RgbColor
  share: number
  order: number
}

export type PaletteSource = ImageData | HTMLCanvasElement | HTMLImageElement | ImageBitmap

type Pixel = {
  r: number
  g: number
  b: number
}

type ColorBox = {
  pixels: Pixel[]
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`
}

export function isPaletteHex(value: string): boolean {
  return HEX_COLOR.test(value)
}

export function serializePaletteCssVariables(swatches: readonly PaletteSwatch[]): string {
  return swatches
    .map((swatch, index) => `--palette-${index + 1}: ${swatch.hex};`)
    .join('\n')
}

export function extractPaletteFromRgba(
  data: ArrayLike<number>,
  width: number,
  height: number,
  count = PALETTE_SWATCH_COUNT,
): PaletteSwatch[] {
  const pixels = collectPixels(data, width, height)
  return clusterPixels(pixels, count)
}

export function extractPaletteFromImageData(
  imageData: ImageData,
  count = PALETTE_SWATCH_COUNT,
): PaletteSwatch[] {
  return extractPaletteFromRgba(imageData.data, imageData.width, imageData.height, count)
}

export function extractPaletteFromSource(
  source: PaletteSource,
  count = PALETTE_SWATCH_COUNT,
): PaletteSwatch[] {
  if (isImageData(source)) {
    const sampled = downsampleImageData(source, PALETTE_SAMPLE_MAX_EDGE)
    return extractPaletteFromImageData(sampled, count)
  }

  const imageData = readSourceImageData(source, PALETTE_SAMPLE_MAX_EDGE)
  return extractPaletteFromImageData(imageData, count)
}

export function readCanvasImageData(canvas: HTMLCanvasElement): ImageData {
  const copy = createCanvas2d(canvas.width, canvas.height)
  copy.context.drawImage(canvas, 0, 0)
  return copy.context.getImageData(0, 0, canvas.width, canvas.height)
}

function clusterPixels(pixels: Pixel[], count: number): PaletteSwatch[] {
  const swatchCount = Math.max(1, Math.floor(count))
  if (pixels.length === 0) {
    return padSwatches([], swatchCount)
  }

  const boxes = medianCut(pixels, swatchCount)
  const seeded = boxes.map((box) => averagePixels(box.pixels))
  const refined = kMeans(pixels, seeded, KMEANS_ITERATIONS)
  const ranked = refined
    .map((centroid, index) => ({
      centroid,
      share: (refinedShares(pixels, refined)[index] ?? 0) / pixels.length,
    }))
    .sort((left, right) => right.share - left.share)

  const swatches = ranked.map((entry, order) => toSwatch(entry.centroid, entry.share, order))
  return padSwatches(swatches, swatchCount)
}

function medianCut(pixels: Pixel[], count: number): ColorBox[] {
  const boxes: ColorBox[] = [{ pixels: pixels.slice() }]

  while (boxes.length < count) {
    let splitIndex = -1
    let splitScore = -1

    for (let index = 0; index < boxes.length; index += 1) {
      const box = boxes[index]
      if (!box || box.pixels.length < 2) {
        continue
      }
      const score = boxVolume(box.pixels) * box.pixels.length
      if (score > splitScore) {
        splitScore = score
        splitIndex = index
      }
    }

    if (splitIndex < 0) {
      break
    }

    const target = boxes[splitIndex]
    if (!target) {
      break
    }

    const [left, right] = splitBox(target)
    boxes.splice(splitIndex, 1, left, right)
  }

  return boxes
}

function splitBox(box: ColorBox): [ColorBox, ColorBox] {
  const channel = widestChannel(box.pixels)
  const sorted = box.pixels.slice().sort((left, right) => left[channel] - right[channel])
  const mid = Math.max(1, Math.floor(sorted.length / 2))
  return [{ pixels: sorted.slice(0, mid) }, { pixels: sorted.slice(mid) }]
}

function kMeans(pixels: Pixel[], seeds: Pixel[], iterations: number): Pixel[] {
  const centroids = seeds.map((seed) => ({ ...seed }))
  if (centroids.length === 0) {
    return [{ r: 0, g: 0, b: 0 }]
  }

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const buckets: Pixel[][] = centroids.map(() => [])

    for (const pixel of pixels) {
      const bucket = buckets[nearestCentroidIndex(pixel, centroids)]
      bucket?.push(pixel)
    }

    for (let index = 0; index < centroids.length; index += 1) {
      const bucket = buckets[index]
      if (bucket && bucket.length > 0) {
        centroids[index] = averagePixels(bucket)
      }
    }
  }

  return centroids
}

function refinedShares(pixels: Pixel[], centroids: Pixel[]): number[] {
  const counts = centroids.map(() => 0)
  for (const pixel of pixels) {
    const index = nearestCentroidIndex(pixel, centroids)
    counts[index] = (counts[index] ?? 0) + 1
  }
  return counts
}

function nearestCentroidIndex(pixel: Pixel, centroids: Pixel[]): number {
  let bestIndex = 0
  let bestDistance = Number.POSITIVE_INFINITY

  for (let index = 0; index < centroids.length; index += 1) {
    const centroid = centroids[index]
    if (!centroid) {
      continue
    }
    const distance = colorDistance(pixel, centroid)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  }

  return bestIndex
}

function collectPixels(data: ArrayLike<number>, width: number, height: number): Pixel[] {
  const pixels: Pixel[] = []
  const stride = Math.max(1, Math.floor(Math.sqrt((width * height) / 4096)))

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const offset = (y * width + x) * 4
      const alpha = data[offset + 3] ?? 255
      if (alpha < 16) {
        continue
      }
      pixels.push({
        r: data[offset] ?? 0,
        g: data[offset + 1] ?? 0,
        b: data[offset + 2] ?? 0,
      })
    }
  }

  return pixels
}

function downsampleImageData(imageData: ImageData, maxEdge: number): ImageData {
  const scale = Math.min(1, maxEdge / Math.max(imageData.width, imageData.height, 1))
  if (scale >= 1) {
    return imageData
  }

  const width = Math.max(1, Math.round(imageData.width * scale))
  const height = Math.max(1, Math.round(imageData.height * scale))
  const sampled = new ImageData(width, height)

  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(imageData.height - 1, Math.floor((y + 0.5) / scale))
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(imageData.width - 1, Math.floor((x + 0.5) / scale))
      const sourceOffset = (sourceY * imageData.width + sourceX) * 4
      const targetOffset = (y * width + x) * 4
      sampled.data[targetOffset] = imageData.data[sourceOffset] ?? 0
      sampled.data[targetOffset + 1] = imageData.data[sourceOffset + 1] ?? 0
      sampled.data[targetOffset + 2] = imageData.data[sourceOffset + 2] ?? 0
      sampled.data[targetOffset + 3] = imageData.data[sourceOffset + 3] ?? 255
    }
  }

  return sampled
}

function readSourceImageData(source: Exclude<PaletteSource, ImageData>, maxEdge: number): ImageData {
  const sourceWidth = 'naturalWidth' in source && source.naturalWidth > 0 ? source.naturalWidth : source.width
  const sourceHeight =
    'naturalHeight' in source && source.naturalHeight > 0 ? source.naturalHeight : source.height
  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight, 1))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const canvas = createCanvas2d(width, height)
  canvas.context.drawImage(source as CanvasImageSource, 0, 0, width, height)
  return canvas.context.getImageData(0, 0, width, height)
}

function createCanvas2d(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  if (typeof document === 'undefined') {
    throw new Error('Palette extraction from image sources requires a canvas implementation.')
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) {
    throw new Error('Unable to create a 2D context for palette extraction.')
  }
  return { canvas, context }
}

function padSwatches(swatches: PaletteSwatch[], count: number): PaletteSwatch[] {
  const next = swatches.slice(0, count)
  const fallback = next[next.length - 1] ?? toSwatch({ r: 20, g: 20, b: 20 }, 0, next.length)

  while (next.length < count) {
    next.push({
      ...fallback,
      share: 0,
      order: next.length,
    })
  }

  return next.map((swatch, order) => ({ ...swatch, order }))
}

function toSwatch(color: Pixel, share: number, order: number): PaletteSwatch {
  const rgb = {
    r: clampByte(color.r),
    g: clampByte(color.g),
    b: clampByte(color.b),
  }
  return {
    hex: rgbToHex(rgb.r, rgb.g, rgb.b),
    rgb,
    share,
    order,
  }
}

function averagePixels(pixels: Pixel[]): Pixel {
  if (pixels.length === 0) {
    return { r: 0, g: 0, b: 0 }
  }

  let r = 0
  let g = 0
  let b = 0
  for (const pixel of pixels) {
    r += pixel.r
    g += pixel.g
    b += pixel.b
  }

  return {
    r: r / pixels.length,
    g: g / pixels.length,
    b: b / pixels.length,
  }
}

function widestChannel(pixels: Pixel[]): keyof Pixel {
  let minR = 255
  let minG = 255
  let minB = 255
  let maxR = 0
  let maxG = 0
  let maxB = 0

  for (const pixel of pixels) {
    minR = Math.min(minR, pixel.r)
    minG = Math.min(minG, pixel.g)
    minB = Math.min(minB, pixel.b)
    maxR = Math.max(maxR, pixel.r)
    maxG = Math.max(maxG, pixel.g)
    maxB = Math.max(maxB, pixel.b)
  }

  const rangeR = maxR - minR
  const rangeG = maxG - minG
  const rangeB = maxB - minB
  if (rangeR >= rangeG && rangeR >= rangeB) {
    return 'r'
  }
  if (rangeG >= rangeB) {
    return 'g'
  }
  return 'b'
}

function boxVolume(pixels: Pixel[]): number {
  const channel = widestChannel(pixels)
  let min = 255
  let max = 0
  for (const pixel of pixels) {
    min = Math.min(min, pixel[channel])
    max = Math.max(max, pixel[channel])
  }
  return Math.max(1, max - min)
}

function colorDistance(left: Pixel, right: Pixel): number {
  const dr = left.r - right.r
  const dg = left.g - right.g
  const db = left.b - right.b
  return dr * dr + dg * dg + db * db
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)))
}

function toHexByte(value: number): string {
  return clampByte(value).toString(16).padStart(2, '0').toUpperCase()
}

function isImageData(source: PaletteSource): source is ImageData {
  return typeof ImageData !== 'undefined' && source instanceof ImageData
}
