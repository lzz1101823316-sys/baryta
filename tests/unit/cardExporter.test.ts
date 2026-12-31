import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clampJpegQuality,
  downloadBlob,
  exportFilename,
  extensionForFormat,
  galleryCardLayout,
  mimeForFormat,
} from '../../src/engine/cardExporter'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('cardExporter', () => {
  it('maps export formats to MIME types, extensions, and filenames', () => {
    expect(mimeForFormat('png')).toBe('image/png')
    expect(mimeForFormat('jpeg')).toBe('image/jpeg')
    expect(extensionForFormat('png')).toBe('png')
    expect(extensionForFormat('jpeg')).toBe('jpg')
    expect(exportFilename('photo', 'png')).toBe('baryta-graded.png')
    expect(exportFilename('card', 'jpeg')).toBe('baryta-gallery-card.jpg')
  })

  it('clamps JPEG quality into a safe encoder range', () => {
    expect(clampJpegQuality(0.92)).toBe(0.92)
    expect(clampJpegQuality(0.1)).toBe(0.4)
    expect(clampJpegQuality(1.8)).toBe(1)
    expect(clampJpegQuality(Number.NaN)).toBe(0.92)
  })

  it('lays out a gallery card around the graded photograph', () => {
    const layout = galleryCardLayout(1600, 900, 1200)
    expect(layout.photoWidth).toBeLessThanOrEqual(1200 - 56 * 2)
    expect(layout.photoHeight).toBeGreaterThan(0)
    expect(layout.width).toBe(layout.photoWidth + 56 * 2)
    expect(layout.height).toBeGreaterThan(layout.photoY + layout.photoHeight)
    expect(layout.paletteY).toBeGreaterThan(layout.photoY + layout.photoHeight)
    expect(layout.metaY).toBeGreaterThan(layout.paletteY)
  })

  it('triggers a local object-URL download and revokes the URL', () => {
    vi.useFakeTimers()
    const created: string[] = []
    const revoked: string[] = []
    const clicks: string[] = []

    const anchor = {
      href: '',
      download: '',
      rel: '',
      style: { display: '' },
      click() {
        clicks.push(this.download)
      },
      remove() {},
    }

    vi.stubGlobal('URL', {
      createObjectURL: () => {
        const url = `blob:baryta-${created.length}`
        created.push(url)
        return url
      },
      revokeObjectURL: (url: string) => {
        revoked.push(url)
      },
    })
    vi.stubGlobal('document', {
      createElement: () => anchor,
      body: {
        appendChild: () => anchor,
      },
    })
    vi.stubGlobal('window', {
      setTimeout: (handler: () => void) => {
        handler()
        return 1
      },
    })

    downloadBlob(new Blob(['graded-bytes'], { type: 'image/png' }), 'baryta-graded.png')

    expect(created).toEqual(['blob:baryta-0'])
    expect(clicks).toEqual(['baryta-graded.png'])
    expect(revoked).toEqual(['blob:baryta-0'])
    vi.useRealTimers()
  })
})
