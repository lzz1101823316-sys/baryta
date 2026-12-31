import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { fitContain, type Size2D } from '../engine/aspectFit'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { createIdentityCubeLut } from '../engine/lutSample'
import { readCanvasImageData } from '../engine/paletteExtractor'
import { decodePhotoUrl, readPhotoSize } from '../engine/photoDecode'
import { LutWebGLRenderer } from '../engine/webglRenderer'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import { subscribeGuardedKeyDown } from '../hooks/shortcutGuards'
import {
  getDarkroomState,
  getSelectedLut,
  nudgeIntensity,
  setDarkroomError,
  setIntensity,
  setShowOriginal,
  setSplitPos,
  subscribeDarkroomStore,
  toggleSplitEnabled,
} from '../store/darkroomStore'
import { EmptyStateDropzone } from './EmptyStateDropzone'
import { PressableButton } from './Pressable'
import { SPRING_SNAPPY, SPRING_SURFACE } from './motionPresets'

const IDENTITY_LUT = createIdentityCubeLut(2, 'Original')
const BADGE_FADE_MS = 1200

export type SplitCanvasProps = {
  onPaletteChange?: (graded: ImageData) => void
  onOpenPhotoPicker: () => void
}

export function SplitCanvas({ onPaletteChange, onOpenPhotoPicker }: SplitCanvasProps) {
  const darkroom = useDarkroomStore()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const canvasStageRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const rendererRef = useRef<LutWebGLRenderer | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const photoSizeRef = useRef<Size2D | null>(null)
  const uploadedLutIdRef = useRef<string | null | undefined>(undefined)
  const onPaletteChangeRef = useRef(onPaletteChange)
  const viewRef = useRef({
    intensity: darkroom.intensity,
    splitEnabled: darkroom.splitEnabled,
    splitPos: darkroom.splitPos,
    showOriginal: darkroom.showOriginal,
  })
  const badgeTimerRef = useRef<number | null>(null)
  const draggingRef = useRef(false)
  const [badgesVisible, setBadgesVisible] = useState(false)
  const [dragging, setDragging] = useState(false)
  const pulseBadgesRef = useRef<() => void>(() => {})
  const renderViewRef = useRef<() => void>(() => {})
  const applyGradeRef = useRef<(notifyPalette: boolean) => void>(() => {})
  const notifyPaletteRef = useRef<() => void>(() => {})
  const fitPhotoRef = useRef<() => void>(() => {})

  const selectedLut = getSelectedLut(darkroom)
  const intensityPercent = Math.round(darkroom.intensity * 100)
  const gradedLabel = selectedLut
    ? `${selectedLut.title} · ${intensityPercent}%`
    : `原图 · ${intensityPercent}%`

  function pulseBadges(): void {
    setBadgesVisible(true)
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current)
    }
    badgeTimerRef.current = window.setTimeout(() => {
      setBadgesVisible(false)
      badgeTimerRef.current = null
    }, BADGE_FADE_MS)
  }

  function renderView(): void {
    const renderer = rendererRef.current
    if (!renderer || !imageRef.current) {
      return
    }

    const view = viewRef.current
    try {
      renderer.render({
        intensity: view.intensity,
        splitPos: view.splitEnabled ? view.splitPos : 0,
        showOriginal: view.showOriginal,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL2 render failed.'
      setDarkroomError(message)
    }
  }

  function fitPhotoToStage(): void {
    const stage = canvasStageRef.current
    const canvas = canvasRef.current
    const photoSize = photoSizeRef.current
    if (!stage || !canvas || !photoSize) {
      return
    }

    const next = fitContain(photoSize, {
      width: stage.clientWidth,
      height: stage.clientHeight,
    })
    if (next.width <= 0 || next.height <= 0) {
      return
    }

    canvas.style.width = `${next.width}px`
    canvas.style.height = `${next.height}px`
    canvas.style.maxWidth = 'none'
    canvas.style.maxHeight = 'none'
  }

  function applyGrade(notifyPalette: boolean): void {
    const renderer = rendererRef.current
    const image = imageRef.current
    if (!renderer || !image) {
      return
    }

    try {
      renderer.setImage(image)
      const selected = getSelectedLut()
      renderer.setLut(selected ? selected.lut : IDENTITY_LUT)
      uploadedLutIdRef.current = selected?.id ?? null
      renderView()
      if (notifyPalette) {
        notifyPaletteRef.current()
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL2 render failed.'
      setDarkroomError(message)
    }
  }

  useEffect(() => {
    onPaletteChangeRef.current = onPaletteChange
  }, [onPaletteChange])

  function notifyGradedPalette(): void {
    const renderer = rendererRef.current
    if (!renderer || !imageRef.current || !onPaletteChangeRef.current) {
      return
    }

    try {
      renderer.render({
        intensity: viewRef.current.intensity,
        splitPos: 0,
        showOriginal: false,
      })
      const scratch = document.createElement('canvas')
      renderer.copyFrameTo(scratch)
      onPaletteChangeRef.current(readCanvasImageData(scratch))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Palette capture failed.'
      setDarkroomError(message)
    } finally {
      renderViewRef.current()
    }
  }

  useEffect(() => {
    viewRef.current = {
      intensity: darkroom.intensity,
      splitEnabled: darkroom.splitEnabled,
      splitPos: darkroom.splitPos,
      showOriginal: darkroom.showOriginal,
    }
    pulseBadgesRef.current = pulseBadges
    renderViewRef.current = renderView
    applyGradeRef.current = applyGrade
    notifyPaletteRef.current = notifyGradedPalette
    fitPhotoRef.current = fitPhotoToStage
  })

  useEffect(() => {
    const host = stageRef.current
    if (!host) {
      return
    }

    const canvas = document.createElement('canvas')
    canvas.dataset['testid'] = 'webgl-canvas'
    canvas.className = 'block'
    canvas.style.width = 'auto'
    canvas.style.height = 'auto'
    canvasRef.current = canvas
    host.insertBefore(canvas, host.firstChild)

    try {
      rendererRef.current = new LutWebGLRenderer(canvas)
      applyGradeRef.current(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL2 renderer failed to start.'
      setDarkroomError(message)
    }

    return () => {
      rendererRef.current?.dispose()
      rendererRef.current = null
      canvasRef.current = null
      canvas.remove()
      if (badgeTimerRef.current !== null) {
        window.clearTimeout(badgeTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!darkroom.photoUrl) {
      return
    }

    let cancelled = false
    void decodePhotoUrl(darkroom.photoUrl)
      .then((image) => {
        if (cancelled) {
          return
        }
        imageRef.current = image
        photoSizeRef.current = readPhotoSize(image)
        applyGradeRef.current(true)
        fitPhotoRef.current()
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }
        const message = error instanceof Error ? error.message : 'Failed to decode the photograph.'
        setDarkroomError(message)
      })

    return () => {
      cancelled = true
    }
  }, [darkroom.photoUrl])

  useEffect(() => {
    const renderer = rendererRef.current
    if (!renderer || !imageRef.current) {
      return
    }

    const selected = getSelectedLut()
    const nextLutId = selected?.id ?? null
    if (uploadedLutIdRef.current !== nextLutId) {
      try {
        renderer.setLut(selected ? selected.lut : IDENTITY_LUT)
        uploadedLutIdRef.current = nextLutId
      } catch (error) {
        const message = error instanceof Error ? error.message : 'WebGL2 LUT upload failed.'
        setDarkroomError(message)
        return
      }
    }

    renderViewRef.current()
    notifyPaletteRef.current()
  }, [darkroom.intensity, darkroom.selectedLutId, darkroom.luts])

  useEffect(() => {
    renderViewRef.current()
  }, [darkroom.splitEnabled, darkroom.splitPos, darkroom.showOriginal])

  useEffect(() => {
    const stage = canvasStageRef.current
    if (!stage) {
      return
    }

    fitPhotoRef.current()
    const observer = new ResizeObserver(() => {
      fitPhotoRef.current()
    })
    observer.observe(stage)
    const onWindowResize = (): void => {
      fitPhotoRef.current()
    }
    window.addEventListener('resize', onWindowResize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', onWindowResize)
    }
  }, [darkroom.photoUrl])

  useEffect(() => {
    let previous = getDarkroomState()
    return subscribeDarkroomStore(() => {
      const next = getDarkroomState()
      if (
        next.selectedLutId !== previous.selectedLutId ||
        next.intensity !== previous.intensity ||
        next.splitEnabled !== previous.splitEnabled ||
        next.showOriginal !== previous.showOriginal
      ) {
        pulseBadgesRef.current()
      }
      previous = next
    })
  }, [])

  useEffect(() => {
    const unsubscribeKeyDown = subscribeGuardedKeyDown((event) => {
      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) {
          setShowOriginal(true)
          pulseBadgesRef.current()
        }
        return
      }

      if (event.key === '\\') {
        event.preventDefault()
        toggleSplitEnabled()
        pulseBadgesRef.current()
        return
      }

      if (event.code === 'BracketLeft' || event.code === 'BracketRight') {
        event.preventDefault()
        const step = event.shiftKey ? 0.01 : 0.1
        const direction = event.code === 'BracketLeft' ? -1 : 1
        nudgeIntensity(direction * step)
        pulseBadgesRef.current()
      }
    })

    function onKeyUp(event: KeyboardEvent): void {
      if (event.code === 'Space') {
        setShowOriginal(false)
      }
    }

    window.addEventListener('keyup', onKeyUp)
    return () => {
      unsubscribeKeyDown()
      window.removeEventListener('keyup', onKeyUp)
      setShowOriginal(false)
    }
  }, [])

  function updateSplitFromPointer(clientX: number): void {
    const stage = stageRef.current
    if (!stage) {
      return
    }

    const rect = stage.getBoundingClientRect()
    if (rect.width <= 0) {
      return
    }

    setSplitPos((clientX - rect.left) / rect.width)
  }

  function onSplitPointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    draggingRef.current = true
    setDragging(true)
    pulseBadgesRef.current()
    updateSplitFromPointer(event.clientX)
  }

  function onSplitPointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    if (!draggingRef.current) {
      return
    }
    event.preventDefault()
    pulseBadgesRef.current()
    updateSplitFromPointer(event.clientX)
  }

  function onSplitPointerUp(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    draggingRef.current = false
    setDragging(false)
  }

  const showSplitChrome =
    Boolean(darkroom.photoUrl) && darkroom.splitEnabled && !darkroom.showOriginal && darkroom.photoReady
  const splitPercent = `${darkroom.splitPos * 100}%`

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
        ref={canvasStageRef}
        data-testid="canvas-stage"
        className="surface-specular relative flex h-full w-full items-center justify-center overflow-hidden rounded-[10px] border"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-panel)',
        }}
      >
        <div
          ref={stageRef}
          data-testid="split-stage"
          className="relative inline-flex max-h-full max-w-full"
        >
          {showSplitChrome ? (
            <div
              data-testid="split-handle"
              role="slider"
              aria-label="原图与调色分屏"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(darkroom.splitPos * 100)}
              className="absolute inset-y-0 z-10"
              style={{
                left: splitPercent,
                width: 24,
                marginLeft: -12,
                cursor: 'ew-resize',
                touchAction: 'none',
              }}
              onPointerDown={onSplitPointerDown}
              onPointerMove={onSplitPointerMove}
              onPointerUp={onSplitPointerUp}
              onPointerCancel={onSplitPointerUp}
            >
              <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-1/2"
                style={{
                  width: 1,
                  marginLeft: -0.5,
                  backgroundColor: 'rgba(230, 230, 230, 0.72)',
                }}
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 flex items-center justify-center rounded-full"
                style={{
                  width: 26,
                  height: 26,
                  marginLeft: -13,
                  marginTop: -13,
                  color: '#e6e6e6',
                  backgroundColor: 'rgba(20, 20, 20, 0.88)',
                  border: '1px solid rgba(230, 230, 230, 0.55)',
                  boxShadow: '0 0 0 1px #1c1c1c',
                }}
              >
                <svg
                  width="14"
                  height="10"
                  viewBox="0 0 14 10"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5.2 1.2 1.6 5l3.6 3.8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8.8 1.2 12.4 5 8.8 8.8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          ) : null}

          <motion.div
            data-testid="badge-original"
            className="pointer-events-none absolute top-3 left-3 rounded-[8px] px-2 py-1 text-[10px] tracking-[0.08em]"
            animate={{
              opacity:
                darkroom.photoUrl && (badgesVisible || dragging || darkroom.showOriginal) ? 1 : 0,
            }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={{
              color: 'var(--text-primary)',
              backgroundColor: 'rgba(20, 20, 20, 0.72)',
            }}
          >
            原图
          </motion.div>
          <motion.div
            data-testid="badge-graded"
            className="pointer-events-none absolute top-3 right-3 rounded-[8px] px-2 py-1 text-[10px] tracking-[0.04em]"
            animate={{
              opacity:
                darkroom.photoUrl && (badgesVisible || dragging || darkroom.showOriginal) ? 1 : 0,
            }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={{
              color: 'var(--text-primary)',
              backgroundColor: 'rgba(20, 20, 20, 0.72)',
            }}
          >
            {gradedLabel}
          </motion.div>
        </div>

        <AnimatePresence>
          {!darkroom.photoUrl ? (
            <EmptyStateDropzone key="empty-state" onOpenPhotoPicker={onOpenPhotoPicker} />
          ) : null}
        </AnimatePresence>

        {darkroom.photoUrl && !darkroom.photoReady ? (
          <p className="absolute text-[12px]" style={{ color: 'var(--text-muted)' }}>
            正在载入照片…
          </p>
        ) : null}

        {darkroom.photoUrl ? (
          <motion.div
            data-testid="intensity-capsule"
            className="absolute bottom-4 left-1/2 z-20 flex items-center gap-3 rounded-[12px] border px-3 py-2"
            initial={{ opacity: 0, y: 10, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            transition={SPRING_SURFACE}
            style={{
              backgroundColor: 'rgba(20, 20, 20, 0.88)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            }}
          >
            <input
              data-testid="intensity-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={intensityPercent}
              aria-label="LUT 强度"
              onChange={(event) => {
                setIntensity(Number(event.target.value) / 100)
              }}
              className="intensity-slider"
            />
            <span
              className="font-mono-num w-10 text-right text-[12px] tabular-nums"
              data-testid="intensity-value"
              style={{ color: 'var(--text-secondary)' }}
            >
              {intensityPercent}%
            </span>
            <PressableButton
              data-testid="split-toggle"
              aria-pressed={darkroom.splitEnabled}
              onClick={() => {
                toggleSplitEnabled()
                pulseBadgesRef.current()
              }}
              className="rounded-[8px] border px-2.5 py-1 text-[11px]"
              transition={SPRING_SNAPPY}
              style={{
                color: darkroom.splitEnabled ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderColor: 'var(--border-strong)',
                backgroundColor: darkroom.splitEnabled ? 'var(--bg-active)' : 'var(--bg-elevated)',
              }}
            >
              {darkroom.splitEnabled ? '分屏' : '全图'}
            </PressableButton>
          </motion.div>
        ) : null}
      </div>
    </main>
  )
}
