import { useEffect } from 'react'
import { parseCubeFile } from '../engine/cubeParser'
import { SAMPLE_LUTS, SAMPLE_PHOTO_URL } from '../samples'
import {
  setDarkroomError,
  setLoadedLuts,
  setPhoto,
  type LoadedLut,
} from '../store/darkroomStore'
import { setPhotoLoaded } from '../store/uiStore'

export function useSamplePreview(): void {
  useEffect(() => {
    let cancelled = false

    async function loadSamples(): Promise<void> {
      try {
        const lutResults = await Promise.all(
          SAMPLE_LUTS.map(async (sample) => {
            const response = await fetch(sample.url)
            if (!response.ok) {
              throw new Error(`Failed to load sample LUT ${sample.title}.`)
            }
            const content = await response.text()
            const lut = parseCubeFile(content, sample.title)
            return {
              id: sample.id,
              title: lut.title || sample.title,
              lut,
            } satisfies LoadedLut
          }),
        )

        if (cancelled) {
          return
        }

        const firstLut = lutResults[0]
        setLoadedLuts(lutResults, firstLut?.id ?? null)
        setPhoto(SAMPLE_PHOTO_URL)
        setPhotoLoaded(true)
      } catch (error) {
        if (cancelled) {
          return
        }
        const message = error instanceof Error ? error.message : 'Failed to load sample assets.'
        setDarkroomError(message)
      }
    }

    void loadSamples()

    return () => {
      cancelled = true
    }
  }, [])
}
