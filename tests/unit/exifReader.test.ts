import { describe, expect, it } from 'vitest'
import { emptyPhotoExif, formatExifLine, readPhotoExif } from '../../src/engine/exifReader'

const PNG_1X1 = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x00, 0x03, 0x00, 0x01, 0x18, 0xdd, 0x8d, 0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
])

describe('exifReader', () => {
  it('returns a graceful empty fallback when the source is missing', async () => {
    await expect(readPhotoExif(null)).resolves.toEqual(emptyPhotoExif())
    expect(formatExifLine(emptyPhotoExif())).toBe('No EXIF metadata')
  })

  it('falls back cleanly for a PNG with no camera EXIF', async () => {
    const exif = await readPhotoExif(PNG_1X1)
    expect(exif.hasExif).toBe(false)
    expect(exif.make).toBeNull()
    expect(exif.model).toBeNull()
    expect(formatExifLine(exif)).toBe('No EXIF metadata')
  })

  it('falls back cleanly for truncated or invalid image bytes', async () => {
    const exif = await readPhotoExif(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]))
    expect(exif.hasExif).toBe(false)
    expect(formatExifLine(exif)).toBe('No EXIF metadata')
  })

  it('formats a populated EXIF line for gallery cards', () => {
    expect(
      formatExifLine({
        make: 'Leica',
        model: 'Q2',
        lens: 'Summilux 28mm',
        focalLength: '28mm',
        aperture: 'f/1.7',
        shutterSpeed: '1/250',
        iso: 'ISO 200',
        dateTaken: '2024-05-01',
        hasExif: true,
      }),
    ).toBe('Leica Q2 · Summilux 28mm · 28mm · f/1.7 · 1/250 · ISO 200 · 2024-05-01')
  })
})
