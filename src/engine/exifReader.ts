import { parse as parseExif } from 'exifr'

export type PhotoExif = {
  make: string | null
  model: string | null
  lens: string | null
  focalLength: string | null
  aperture: string | null
  shutterSpeed: string | null
  iso: string | null
  dateTaken: string | null
  hasExif: boolean
}

export type ExifSource = Blob | ArrayBuffer | Uint8Array | File

const EXIF_PICK = [
  'Make',
  'Model',
  'LensModel',
  'LensMake',
  'FocalLength',
  'FNumber',
  'ApertureValue',
  'ExposureTime',
  'ShutterSpeedValue',
  'ISO',
  'ISOSpeedRatings',
  'DateTimeOriginal',
  'CreateDate',
  'DateTime',
] as const

export function emptyPhotoExif(): PhotoExif {
  return {
    make: null,
    model: null,
    lens: null,
    focalLength: null,
    aperture: null,
    shutterSpeed: null,
    iso: null,
    dateTaken: null,
    hasExif: false,
  }
}

export async function readPhotoExif(source: ExifSource | null | undefined): Promise<PhotoExif> {
  if (!source) {
    return emptyPhotoExif()
  }

  try {
    const parsed: unknown = await parseExif(source, {
      pick: [...EXIF_PICK],
      translateValues: true,
      reviveValues: true,
    })
    return normalizeExif(parsed)
  } catch {
    return emptyPhotoExif()
  }
}

export function formatExifLine(exif: PhotoExif): string {
  const camera = [exif.make, exif.model].filter((part): part is string => Boolean(part)).join(' ')
  const parts = [
    camera || null,
    exif.lens,
    exif.focalLength,
    exif.aperture,
    exif.shutterSpeed,
    exif.iso,
    exif.dateTaken,
  ].filter((part): part is string => Boolean(part))

  return parts.length > 0 ? parts.join(' · ') : 'No EXIF metadata'
}

function normalizeExif(parsed: unknown): PhotoExif {
  if (!parsed || typeof parsed !== 'object') {
    return emptyPhotoExif()
  }

  const record = parsed as Record<string, unknown>
  const exif: PhotoExif = {
    make: readString(record['Make']),
    model: readString(record['Model']),
    lens: readLens(record),
    focalLength: formatFocalLength(record['FocalLength']),
    aperture: formatAperture(record['FNumber'] ?? record['ApertureValue']),
    shutterSpeed: formatShutter(record['ExposureTime'] ?? record['ShutterSpeedValue']),
    iso: formatIso(record['ISO'] ?? record['ISOSpeedRatings']),
    dateTaken: formatDate(record['DateTimeOriginal'] ?? record['CreateDate'] ?? record['DateTime']),
    hasExif: false,
  }

  exif.hasExif = Boolean(
    exif.make ||
      exif.model ||
      exif.lens ||
      exif.focalLength ||
      exif.aperture ||
      exif.shutterSpeed ||
      exif.iso ||
      exif.dateTaken,
  )

  return exif
}

function readLens(record: Record<string, unknown>): string | null {
  const lensModel = readString(record['LensModel'])
  if (lensModel) {
    return lensModel
  }

  return readString(record['LensMake'])
}

function readString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function formatFocalLength(value: unknown): string | null {
  const numeric = readNumber(value)
  if (numeric === null || numeric <= 0) {
    return null
  }

  const rounded = numeric >= 10 ? Math.round(numeric) : Math.round(numeric * 10) / 10
  return `${rounded}mm`
}

function formatAperture(value: unknown): string | null {
  const numeric = readNumber(value)
  if (numeric === null || numeric <= 0) {
    return null
  }

  const rounded = Math.round(numeric * 10) / 10
  return `f/${rounded}`
}

function formatShutter(value: unknown): string | null {
  const numeric = readNumber(value)
  if (numeric === null || numeric <= 0) {
    return null
  }

  if (numeric >= 1) {
    const rounded = Math.round(numeric * 10) / 10
    return `${rounded}s`
  }

  const denominator = Math.max(1, Math.round(1 / numeric))
  return `1/${denominator}`
}

function formatIso(value: unknown): string | null {
  if (Array.isArray(value)) {
    return formatIso(value[0])
  }

  const numeric = readNumber(value)
  if (numeric === null || numeric <= 0) {
    return null
  }

  return `ISO ${Math.round(numeric)}`
}

function formatDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10)
    }
    return value.trim()
  }

  return null
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const numeric = Number(value)
    return Number.isFinite(numeric) ? numeric : null
  }

  return null
}
