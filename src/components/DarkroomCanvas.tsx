import { useEffect, useRef } from 'react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { LutWebGLRenderer } from '../engine/webglRenderer'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import { useUiStore } from '../hooks/useUiStore'
import { getDarkroomState, getSelectedLut, setDarkroomError } from '../store/darkroomStore'

export function DarkroomCanvas() {
  const { viewMode } = useUiStore()
  const darkroom = useDarkroomStore()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rendererRef = useRef<LutWebGLRenderer | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    try {
      rendererRef.current = new LutWebGLRenderer(canvas)
      applyCurrentGrade(rendererRef.current, imageRef.current, getDarkroomState().intensity)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL2 renderer failed to start.'
      setDarkroomError(message)
    }

    return () => {
      rendererRef.current?.dispose()
      rendererRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!darkroom.photoUrl) {
      return
    }

    let cancelled = false
    const image = new Image()
    image.decoding = 'async'
    image.src = darkroom.photoUrl

    image
      .decode()
      .then(() => {
        if (cancelled) {
          return
        }
        imageRef.current = image
        applyCurrentGrade(rendererRef.current, image, getDarkroomState().intensity)
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }
        const message = error instanceof Error ? error.message : 'Failed to decode the sample photograph.'
        setDarkroomError(message)
      })

    return () => {
      cancelled = true
    }
  }, [darkroom.photoUrl])

  useEffect(() => {
    applyCurrentGrade(rendererRef.current, imageRef.current, darkroom.intensity)
  }, [darkroom.intensity, darkroom.selectedLutId, darkroom.luts])

  return (
    <main
      data-testid="zone-canvas"
      className="flex min-w-0 flex-1 items-center justify-center"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        padding: DARKROOM_LAYOUT.canvasBreathingRoomPx,
      }}
    >
      <div
        data-testid="canvas-stage"
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-sm border"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-panel)',
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="webgl-canvas"
          className="max-h-full max-w-full"
          style={{
            display: darkroom.photoReady ? 'block' : 'none',
            width: 'auto',
            height: 'auto',
            maxWidth: '100%',
            maxHeight: '100%',
          }}
        />
        {!darkroom.photoReady ? (
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {viewMode === 'single' ? 'Loading sample photograph…' : 'Contact sheet lands in a later change.'}
          </p>
        ) : null}
      </div>
    </main>
  )
}

function applyCurrentGrade(
  renderer: LutWebGLRenderer | null,
  image: HTMLImageElement | null,
  intensity: number,
): void {
  if (!renderer || !image) {
    return
  }

  try {
    renderer.setImage(image)
    const selected = getSelectedLut()
    if (selected) {
      renderer.setLut(selected.lut)
    }
    renderer.render({ intensity })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'WebGL2 render failed.'
    setDarkroomError(message)
  }
}
