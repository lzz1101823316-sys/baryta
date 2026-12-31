import { useEffect } from 'react'
import { parseCubeFile } from '../engine/cubeParser'
import { SAMPLE_LUTS, SAMPLE_PHOTO_URL } from '../samples'
import {
  getDarkroomState,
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
              starred: false,
            } satisfies LoadedLut
          }),
        )

        if (cancelled) {
          return
        }

        const current = getDarkroomState()
        if (current.luts.length === 0) {
          const firstLut = lutResults[0]
          setLoadedLuts(lutResults, firstLut?.id ?? null)
        }
        if (!getDarkroomState().photoUrl) {
          const photoResponse = await fetch(SAMPLE_PHOTO_URL)
          const photoBlob = photoResponse.ok ? await photoResponse.blob() : null
          if (cancelled || getDarkroomState().photoUrl) {
            return
          }
          setPhoto(SAMPLE_PHOTO_URL, false, photoBlob, 'darkroom-sample.jpg')
          setPhotoLoaded(true)
        }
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
