import { describe, expect, it } from 'vitest'
import {
  PHOTO_FILE_ACCEPT,
  cubeFilesFromList,
  filesFromDataTransfer,
  firstImageFile,
  isFileDrag,
  isHeicFile,
  isImageFile,
  photoImportErrorMessage,
} from '../../src/hooks/localFiles'

function makeFile(name: string, type: string, contents = 'photo'): File {
  return new File([contents], name, { type })
}

describe('local photograph file detection', () => {
  it('accepts common image MIME types and uppercase extensions with an empty MIME', () => {
    expect(isImageFile(makeFile('shot.jpg', 'image/jpeg'))).toBe(true)
    expect(isImageFile(makeFile('shot.PNG', ''))).toBe(true)
    expect(isImageFile(makeFile('shot.JPEG', ''))).toBe(true)
    expect(isImageFile(makeFile('shot.WEBP', ''))).toBe(true)
    expect(isImageFile(makeFile('shot.AVIF', ''))).toBe(true)
    expect(isImageFile(makeFile('shot.TIF', ''))).toBe(true)
    expect(isImageFile(makeFile('notes.txt', ''))).toBe(false)
  })

  it('treats HEIC/HEIF as photographs even when Finder omits the MIME type', () => {
    const unnamed = makeFile('IMG_1234.HEIC', '')
    const typed = makeFile('IMG_1234.heif', 'image/heif')
    expect(isImageFile(unnamed)).toBe(true)
    expect(isHeicFile(unnamed)).toBe(true)
    expect(isHeicFile(typed)).toBe(true)
    expect(photoImportErrorMessage(unnamed)).toContain('HEIC/HEIF')
    expect(PHOTO_FILE_ACCEPT).toContain('.heic')
    expect(PHOTO_FILE_ACCEPT).toContain('.avif')
    expect(PHOTO_FILE_ACCEPT).toContain('.jpg')
  })

  it('picks the first photograph from a mixed drop list', () => {
    const files = [
      makeFile('look.cube', ''),
      makeFile('vacation.JPG', ''),
      makeFile('other.png', 'image/png'),
    ]
    expect(firstImageFile(files)?.name).toBe('vacation.JPG')
    expect(cubeFilesFromList(files).map((file) => file.name)).toEqual(['look.cube'])
  })
})

describe('drag-and-drop file extraction', () => {
  it('reads files from dataTransfer.items when the files list is empty', () => {
    const photo = makeFile('drop.PNG', '')
    const dataTransfer = {
      files: [] as unknown as FileList,
      items: [
        {
          kind: 'file',
          getAsFile: () => photo,
        },
      ],
      types: ['Files'],
    } as unknown as DataTransfer

    expect(filesFromDataTransfer(dataTransfer)).toEqual([photo])
  })

  it('treats Safari-style file drags as importable even without a Files type', () => {
    expect(isFileDrag({ types: ['public.file-url'] } as unknown as DataTransfer)).toBe(true)
    expect(isFileDrag({ types: [] } as unknown as DataTransfer)).toBe(true)
    expect(isFileDrag({ types: ['text/plain'] } as unknown as DataTransfer)).toBe(false)
  })
})
