import { parseCubeFile } from '../engine/cubeParser'
import { nextImportedLutId, type LoadedLut } from '../store/darkroomStore'

const IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.avif',
  '.heic',
  '.heif',
]

const HEIC_EXTENSIONS = ['.heic', '.heif']
const HEIC_MIME_TYPES = new Set(['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence'])

export const PHOTO_FILE_ACCEPT = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/avif',
  'image/heic',
  'image/heif',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.avif',
  '.heic',
  '.heif',
].join(',')

function isCubeFile(file: File): boolean {
  return file.name.toLowerCase().endsWith('.cube')
}

export function isHeicFile(file: File): boolean {
  const mime = file.type.trim().toLowerCase()
  if (HEIC_MIME_TYPES.has(mime)) {
    return true
  }

  const lower = file.name.toLowerCase()
  return HEIC_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

export function isImageFile(file: File): boolean {
  const mime = file.type.trim().toLowerCase()
  if (mime.startsWith('image/')) {
    return true
  }

  const lower = file.name.toLowerCase()
  return IMAGE_EXTENSIONS.some((extension) => lower.endsWith(extension))
}

export function photoImportErrorMessage(file: File): string {
  if (isHeicFile(file)) {
    return 'This browser cannot decode HEIC/HEIF photographs. Export a JPEG or PNG and try again.'
  }

  const label = file.name.trim() || 'this file'
  return `Could not decode ${label}. Use a JPEG, PNG, WebP, AVIF, GIF, BMP, or TIFF photograph.`
}

export async function parseImportedCubeFiles(
  files: File[],
): Promise<Array<Omit<LoadedLut, 'starred'>>> {
  const imported: Array<Omit<LoadedLut, 'starred'>> = []

  for (const file of files) {
    const content = await file.text()
    const fallbackTitle = file.name.replace(/\.cube$/i, '')
    const lut = parseCubeFile(content, fallbackTitle)
    imported.push({
      id: nextImportedLutId(file.name),
      title: lut.title || fallbackTitle,
      lut,
    })
  }

  return imported
}

export function firstImageFile(files: File[]): File | null {
  return files.find((file) => isImageFile(file)) ?? null
}

export function cubeFilesFromList(files: File[]): File[] {
  return files.filter((file) => isCubeFile(file))
}

export function dataTransferTypes(dataTransfer: DataTransfer | null | undefined): string[] {
  if (!dataTransfer) {
    return []
  }

  return Array.from(dataTransfer.types as ArrayLike<string>)
}

export function isFileDrag(dataTransfer: DataTransfer | null | undefined): boolean {
  const types = dataTransferTypes(dataTransfer)
  if (types.length === 0) {
    return true
  }

  return types.some((type) => {
    const lower = type.toLowerCase()
    return (
      lower === 'files' ||
      lower === 'application/x-moz-file' ||
      lower === 'public.file-url' ||
      lower.startsWith('image/')
    )
  })
}

export function filesFromDataTransfer(dataTransfer: DataTransfer | null | undefined): File[] {
  if (!dataTransfer) {
    return []
  }

  const listed = Array.from(dataTransfer.files ?? [])
  if (listed.length > 0) {
    return listed
  }

  const items = dataTransfer.items
  if (!items) {
    return []
  }

  const files: File[] = []
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]
    if (!item || item.kind !== 'file') {
      continue
    }
    const file = item.getAsFile()
    if (file) {
      files.push(file)
    }
  }

  return files
}
