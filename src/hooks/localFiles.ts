import { parseCubeFile } from '../engine/cubeParser'
import { nextImportedLutId, type LoadedLut } from '../store/darkroomStore'

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tif', '.tiff']

export function isCubeFile(file: File): boolean {
  return file.name.toLowerCase().endsWith('.cube')
}

export function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) {
    return true
  }

  const lower = file.name.toLowerCase()
  return IMAGE_EXTENSIONS.some((extension) => lower.endsWith(extension))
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
