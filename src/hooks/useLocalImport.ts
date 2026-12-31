import { useEffect, useRef, useState, type DragEvent } from 'react'
import {
  addImportedLuts,
  setDarkroomError,
  setPhoto,
} from '../store/darkroomStore'
import { setPhotoLoaded } from '../store/uiStore'
import {
  cubeFilesFromList,
  firstImageFile,
  parseImportedCubeFiles,
} from './localFiles'

export function useLocalImport() {
  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const lutInputRef = useRef<HTMLInputElement | null>(null)
  const [windowDragActive, setWindowDragActive] = useState(false)
  const dragDepthRef = useRef(0)
  const importDroppedFilesRef = useRef<(fileList: FileList | File[]) => Promise<void>>(
    async () => {},
  )

  async function importCubeFiles(fileList: FileList | File[]): Promise<void> {
    const files = cubeFilesFromList(Array.from(fileList))
    if (files.length === 0) {
      setDarkroomError('Drop or choose one or more .cube LUT files.')
      return
    }

    try {
      const imported = await parseImportedCubeFiles(files)
      addImportedLuts(imported)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse the .cube file.'
      setDarkroomError(message)
    }
  }

  function importPhotoFile(file: File): void {
    const objectUrl = URL.createObjectURL(file)
    setPhoto(objectUrl, true, file, file.name)
    setPhotoLoaded(true)
  }

  async function importDroppedFiles(fileList: FileList | File[]): Promise<void> {
    const files = Array.from(fileList)
    const cubes = cubeFilesFromList(files)
    const image = firstImageFile(files)

    if (cubes.length === 0 && !image) {
      setDarkroomError('Drop a photograph or one or more .cube LUT files.')
      return
    }

    if (image) {
      importPhotoFile(image)
    }

    if (cubes.length > 0) {
      await importCubeFiles(cubes)
    }
  }

  function openPhotoPicker(): void {
    photoInputRef.current?.click()
  }

  function openLutPicker(): void {
    lutInputRef.current?.click()
  }

  useEffect(() => {
    importDroppedFilesRef.current = importDroppedFiles
  })

  useEffect(() => {
    function onDragEnter(event: globalThis.DragEvent): void {
      if (!event.dataTransfer?.types.includes('Files')) {
        return
      }
      event.preventDefault()
      dragDepthRef.current += 1
      setWindowDragActive(true)
    }

    function onDragOver(event: globalThis.DragEvent): void {
      if (!event.dataTransfer?.types.includes('Files')) {
        return
      }
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    }

    function onDragLeave(event: globalThis.DragEvent): void {
      if (!event.dataTransfer?.types.includes('Files')) {
        return
      }
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
      if (dragDepthRef.current === 0) {
        setWindowDragActive(false)
      }
    }

    function onDrop(event: globalThis.DragEvent): void {
      event.preventDefault()
      dragDepthRef.current = 0
      setWindowDragActive(false)
      const files = event.dataTransfer?.files
      if (!files || files.length === 0) {
        return
      }
      void importDroppedFilesRef.current(files)
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)

    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  function onLutDrop(event: DragEvent<HTMLElement>): void {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setWindowDragActive(false)
    void importCubeFiles(event.dataTransfer.files)
  }

  return {
    photoInputRef,
    lutInputRef,
    windowDragActive,
    openPhotoPicker,
    openLutPicker,
    importCubeFiles,
    importPhotoFile,
    onLutDrop,
  }
}
