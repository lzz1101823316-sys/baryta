import { describe, expect, it } from 'vitest'
import {
  aspectRatio,
  fitCanvasBackingStore,
  fitContain,
  ratiosMatch,
} from '../../src/engine/aspectFit'
import { readPhotoSize, sizeAfterExifOrientation } from '../../src/engine/photoDecode'
import { galleryCardLayout } from '../../src/engine/cardExporter'

describe('aspect-ratio contain fit', () => {
  it('fits a portrait photograph inside a landscape stage without stretching', () => {
    const fitted = fitContain({ width: 600, height: 900 }, { width: 1156, height: 740 })
    expect(fitted.height).toBeCloseTo(740, 6)
    expect(fitted.width).toBeCloseTo(740 * (600 / 900), 6)
    expect(fitted.width / fitted.height).toBeCloseTo(600 / 900, 6)
    expect(fitted.width).toBeLessThan(1156)
  })

  it('fits a square photograph by the shorter stage edge', () => {
    const fitted = fitContain({ width: 800, height: 800 }, { width: 1156, height: 740 })
    expect(fitted.width).toBeCloseTo(740, 6)
    expect(fitted.height).toBeCloseTo(740, 6)
  })

  it('fits a landscape photograph by width when the stage is wider than tall', () => {
    const fitted = fitContain({ width: 1280, height: 800 }, { width: 1156, height: 740 })
    expect(fitted.width).toBeCloseTo(1156, 6)
    expect(fitted.height).toBeCloseTo(1156 * (800 / 1280), 6)
    expect(fitted.width / fitted.height).toBeCloseTo(1.6, 6)
  })

  it('fits an ultrawide photograph without cropping or stretching', () => {
    const fitted = fitContain({ width: 1600, height: 400 }, { width: 900, height: 700 })
    expect(fitted.width).toBeCloseTo(900, 6)
    expect(fitted.height).toBeCloseTo(900 * (400 / 1600), 6)
    expect(fitted.width / fitted.height).toBeCloseTo(4, 6)
  })

  it('returns a zero box when the stage has no area', () => {
    expect(fitContain({ width: 600, height: 900 }, { width: 0, height: 740 })).toEqual({
      width: 0,
      height: 0,
    })
  })

  it('scales the backing store by devicePixelRatio while keeping aspect ratio', () => {
    const css = fitContain({ width: 600, height: 900 }, { width: 1156, height: 740 })
    const backing = fitCanvasBackingStore(css, 2)
    expect(backing.width / backing.height).toBeCloseTo(css.width / css.height, 2)
    expect(backing.width).toBe(Math.round(css.width * 2))
    expect(backing.height).toBe(Math.round(css.height * 2))
  })

  it('treats near-equal ratios as matching within a tight tolerance', () => {
    expect(ratiosMatch(600 / 900, 493 / 740)).toBe(true)
    expect(ratiosMatch(600 / 900, 600 / 738)).toBe(false)
    expect(aspectRatio(600, 900)).toBeCloseTo(2 / 3, 6)
  })
})

describe('photo decode sizing', () => {
  it('prefers naturalWidth and naturalHeight over layout size', () => {
    expect(
      readPhotoSize({
        width: 600,
        height: 738,
        naturalWidth: 600,
        naturalHeight: 900,
      }),
    ).toEqual({ width: 600, height: 900 })
  })

  it('swaps axes for EXIF orientations that rotate the photograph', () => {
    expect(sizeAfterExifOrientation(4000, 3000, 1)).toEqual({ width: 4000, height: 3000 })
    expect(sizeAfterExifOrientation(4000, 3000, 6)).toEqual({ width: 3000, height: 4000 })
    expect(sizeAfterExifOrientation(4000, 3000, 8)).toEqual({ width: 3000, height: 4000 })
  })
})

describe('gallery card portrait layout', () => {
  it('preserves portrait and square photograph aspect ratios', () => {
    const portrait = galleryCardLayout(600, 900, 1200)
    expect(portrait.photoWidth / portrait.photoHeight).toBeCloseTo(600 / 900, 2)
    expect(portrait.photoHeight).toBeGreaterThan(portrait.photoWidth)

    const square = galleryCardLayout(800, 800, 1200)
    expect(square.photoWidth).toBe(square.photoHeight)
  })
})
