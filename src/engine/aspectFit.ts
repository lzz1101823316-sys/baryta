export type Size2D = {
  width: number
  height: number
}

export function aspectRatio(width: number, height: number): number {
  if (!(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) {
    return 0
  }

  return width / height
}

export function fitContain(source: Size2D, bounds: Size2D): Size2D {
  const sourceWidth = Math.max(1, source.width)
  const sourceHeight = Math.max(1, source.height)
  const boundsWidth = Math.max(0, bounds.width)
  const boundsHeight = Math.max(0, bounds.height)

  if (boundsWidth <= 0 || boundsHeight <= 0) {
    return { width: 0, height: 0 }
  }

  const scale = Math.min(boundsWidth / sourceWidth, boundsHeight / sourceHeight)
  return {
    width: sourceWidth * scale,
    height: sourceHeight * scale,
  }
}

export function fitCanvasBackingStore(cssSize: Size2D, devicePixelRatio: number): Size2D {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1
  return {
    width: Math.max(1, Math.round(cssSize.width * dpr)),
    height: Math.max(1, Math.round(cssSize.height * dpr)),
  }
}

export function ratiosMatch(left: number, right: number, tolerance = 0.03): boolean {
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return false
  }

  return Math.abs(left - right) < tolerance
}
