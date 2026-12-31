import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { fitContain, type Size2D } from '../engine/aspectFit'
import {
  ORIGINAL_LOOK_KEY,
  buildContactSheetLooks,
  clampContactSheetPage,
  contactSheetLookIds,
  contactSheetPageCount,
  pageIndexForLook,
  paintContactSheetTiles,
  sliceContactSheetPage,
  type ContactSheetLook,
} from '../engine/contactSheet'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { createIdentityCubeLut } from '../engine/lutSample'
import { readCanvasImageData } from '../engine/paletteExtractor'
import { decodePhotoUrl, readPhotoSize } from '../engine/photoDecode'
import { LutWebGLRenderer } from '../engine/webglRenderer'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import { subscribeGuardedKeyDown } from '../hooks/shortcutGuards'
import { useUiStore } from '../hooks/useUiStore'
import {
  getSelectedLut,
  nudgeIntensity,
  selectLut,
  setDarkroomError,
  toggleLutStar,
} from '../store/darkroomStore'
import { setGridSize, setViewMode, toggleBlindCompare } from '../store/uiStore'
import { EmptyStateDropzone } from './EmptyStateDropzone'
import { StarIcon } from './Icons'
import { PressableButton } from './Pressable'

const IDENTITY_LUT = createIdentityCubeLut(2, 'Original')

export type ContactSheetGridProps = {
  onPaletteChange?: (graded: ImageData) => void
  onOpenPhotoPicker: () => void
}

export function ContactSheetGrid({ onPaletteChange, onOpenPhotoPicker }: ContactSheetGridProps) {
  const darkroom = useDarkroomStore()
  const { gridSize, blindCompare } = useUiStore()
  const rendererRef = useRef<LutWebGLRenderer | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const photoSizeRef = useRef<Size2D | null>(null)
  const gridRef = useRef<HTMLDivElement | null>(null)
  const tileCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map())
  const signaturesRef = useRef<Map<string, string>>(new Map())
  const paintedCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map())
  const imageUploadedRef = useRef(false)
  const paintTilesRef = useRef<() => void>(() => {})
  const visibleLooksRef = useRef<ContactSheetLook[]>([])
  const intensityRef = useRef(darkroom.intensity)
  const onPaletteChangeRef = useRef(onPaletteChange)
  const selectedLutIdRef = useRef(darkroom.selectedLutId)
  const notifyPaletteRef = useRef<() => void>(() => {})
  const fitTilesRef = useRef<() => void>(() => {})
  const capturingPaletteRef = useRef(false)
  const paletteSignatureRef = useRef('')
  const [page, setPage] = useState(0)
  const [pageFollowKey, setPageFollowKey] = useState('')
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)

  const looks = buildContactSheetLooks(darkroom.luts, darkroom.starredOnly)
  const lookIds = contactSheetLookIds(looks)
  const pageCount = contactSheetPageCount(looks.length, gridSize)
  const selectionPageKey = `${darkroom.selectedLutId ?? ORIGINAL_LOOK_KEY}:${gridSize}:${lookIds}`
  if (selectionPageKey !== pageFollowKey) {
    setPageFollowKey(selectionPageKey)
    setPage(pageIndexForLook(looks, darkroom.selectedLutId, gridSize))
  }
  const safePage = clampContactSheetPage(page, pageCount)
  const visibleLooks = sliceContactSheetPage(looks, safePage, gridSize)
  const pageSlots = Array.from(
    { length: gridSize * gridSize },
    (_, index) => visibleLooks[index] ?? null,
  )
  const hideTitles = blindCompare && !revealed

  function collectTileCanvases(): void {
    const grid = gridRef.current
    const next = new Map<string, HTMLCanvasElement>()
    if (grid) {
      for (const canvas of grid.querySelectorAll<HTMLCanvasElement>('canvas[data-tile-key]')) {
        const key = canvas.dataset['tileKey']
        if (key) {
          next.set(key, canvas)
        }
      }
    }
    tileCanvasesRef.current = next
  }

  function fitTileCanvases(): void {
    const photoSize = photoSizeRef.current
    if (!photoSize) {
      return
    }

    collectTileCanvases()
    for (const canvas of tileCanvasesRef.current.values()) {
      const parent = canvas.parentElement
      if (!parent) {
        continue
      }

      const fitted = fitContain(photoSize, {
        width: parent.clientWidth,
        height: parent.clientHeight,
      })
      if (fitted.width <= 0 || fitted.height <= 0) {
        continue
      }

      canvas.style.width = `${fitted.width}px`
      canvas.style.height = `${fitted.height}px`
    }
  }

  function paintTiles(): void {
    const renderer = rendererRef.current
    if (!renderer || !imageUploadedRef.current) {
      return
    }

    collectTileCanvases()

    try {
      const result = paintContactSheetTiles({
        renderer,
        looks: visibleLooksRef.current,
        intensity: intensityRef.current,
        canvases: tileCanvasesRef.current,
        identityLut: IDENTITY_LUT,
        previousSignatures: signaturesRef.current,
        previousCanvases: paintedCanvasesRef.current,
      })
      signaturesRef.current = result.signatures
      paintedCanvasesRef.current = result.paintedCanvases
      fitTileCanvases()
      notifyPaletteRef.current()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Contact sheet render failed.'
      setDarkroomError(message)
    }
  }

  function notifyGradedPalette(): void {
    const callback = onPaletteChangeRef.current
    const renderer = rendererRef.current
    if (!callback || !renderer || !imageUploadedRef.current || capturingPaletteRef.current) {
      return
    }

    const signature = `${selectedLutIdRef.current ?? ORIGINAL_LOOK_KEY}:${intensityRef.current}`
    if (signature === paletteSignatureRef.current) {
      const selectedKey = selectedLutIdRef.current ?? ORIGINAL_LOOK_KEY
      const tileCanvas = tileCanvasesRef.current.get(selectedKey)
      if (tileCanvas && tileCanvas.width > 0) {
        return
      }
    }

    capturingPaletteRef.current = true
    try {
      const selectedKey = selectedLutIdRef.current ?? ORIGINAL_LOOK_KEY
      const tileCanvas = tileCanvasesRef.current.get(selectedKey)
      if (tileCanvas && tileCanvas.width > 0 && tileCanvas.height > 0) {
        callback(readCanvasImageData(tileCanvas))
        paletteSignatureRef.current = signature
        return
      }

      const selected = getSelectedLut()
      renderer.setLut(selected ? selected.lut : IDENTITY_LUT)
      renderer.render({
        intensity: selected ? intensityRef.current : 1,
        splitPos: 0,
        showOriginal: selected === null,
      })
      const scratch = document.createElement('canvas')
      renderer.copyFrameTo(scratch)
      callback(readCanvasImageData(scratch))
      paletteSignatureRef.current = signature
      signaturesRef.current = new Map()
      paintedCanvasesRef.current = new Map()
      paintContactSheetTiles({
        renderer,
        looks: visibleLooksRef.current,
        intensity: intensityRef.current,
        canvases: tileCanvasesRef.current,
        identityLut: IDENTITY_LUT,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Palette capture failed.'
      setDarkroomError(message)
    } finally {
      capturingPaletteRef.current = false
    }
  }

  useLayoutEffect(() => {
    visibleLooksRef.current = visibleLooks
    intensityRef.current = darkroom.intensity
    paintTilesRef.current = paintTiles
    fitTilesRef.current = fitTileCanvases
    onPaletteChangeRef.current = onPaletteChange
    selectedLutIdRef.current = darkroom.selectedLutId
    notifyPaletteRef.current = notifyGradedPalette
  })

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    try {
      rendererRef.current = new LutWebGLRenderer(canvas)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL2 renderer failed to start.'
      setDarkroomError(message)
    }

    return () => {
      rendererRef.current?.dispose()
      rendererRef.current = null
      imageUploadedRef.current = false
      signaturesRef.current = new Map()
      paintedCanvasesRef.current = new Map()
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

        const renderer = rendererRef.current
        if (!renderer) {
          return
        }

        try {
          renderer.setImage(image)
          imageRef.current = image
          photoSizeRef.current = readPhotoSize(image)
          imageUploadedRef.current = true
          signaturesRef.current = new Map()
          paintedCanvasesRef.current = new Map()
          paletteSignatureRef.current = ''
          paintTilesRef.current()
        } catch (error) {
          const message = error instanceof Error ? error.message : 'WebGL2 image upload failed.'
          setDarkroomError(message)
        }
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

  useLayoutEffect(() => {
    paintTilesRef.current()
  }, [lookIds, darkroom.intensity, safePage, gridSize, visibleLooks.length])

  useLayoutEffect(() => {
    fitTilesRef.current()
  })

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) {
      return
    }

    fitTilesRef.current()
    const observer = new ResizeObserver(() => {
      fitTilesRef.current()
    })
    observer.observe(grid)
    const onWindowResize = (): void => {
      fitTilesRef.current()
    }
    window.addEventListener('resize', onWindowResize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', onWindowResize)
    }
  }, [darkroom.photoUrl, gridSize, safePage, lookIds])

  useEffect(() => {
    return subscribeGuardedKeyDown((event) => {
      if (event.code === 'BracketLeft' || event.code === 'BracketRight') {
        event.preventDefault()
        const step = event.shiftKey ? 0.01 : 0.1
        const direction = event.code === 'BracketLeft' ? -1 : 1
        nudgeIntensity(direction * step)
        return
      }

      if (event.key === 'Enter') {
        event.preventDefault()
        setViewMode('single')
      }
    })
  }, [])

  function openLookInSplit(look: ContactSheetLook): void {
    selectLut(look.lutId)
    setViewMode('single')
  }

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
        className="surface-specular relative flex h-full w-full flex-col overflow-hidden rounded-[10px] border"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-panel)',
        }}
      >
        <div
          className="flex h-9 shrink-0 items-center justify-between border-b px-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="text-[11px] tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              印样网格
            </span>
            <GridSizeButton
              label="2×2"
              active={gridSize === 2}
              testId="grid-size-2"
              onSelect={() => setGridSize(2)}
            />
            <GridSizeButton
              label="3×3"
              active={gridSize === 3}
              testId="grid-size-3"
              onSelect={() => setGridSize(3)}
            />
            <PressableButton
              data-testid="blind-compare-toggle"
              aria-pressed={blindCompare}
              onClick={() => {
                toggleBlindCompare()
                setRevealed(false)
              }}
              className="rounded-[8px] border px-2 py-1 text-[11px]"
              style={{
                color: blindCompare ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderColor: 'var(--border-subtle)',
                backgroundColor: blindCompare ? 'var(--bg-active)' : 'var(--bg-elevated)',
              }}
            >
              盲选
            </PressableButton>
            {blindCompare ? (
              <PressableButton
                data-testid="blind-compare-reveal"
                onClick={() => setRevealed((current) => !current)}
                className="rounded-[8px] border px-2 py-1 text-[11px]"
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                {revealed ? '隐藏名称' : '显示名称'}
              </PressableButton>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <span
              className="font-mono-num text-[11px]"
              data-testid="contact-sheet-page"
              style={{ color: 'var(--text-muted)' }}
            >
              {safePage + 1}/{pageCount}
            </span>
            <PressableButton
              data-testid="contact-sheet-prev"
              disabled={safePage <= 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              className="rounded-[8px] border px-2 py-1 text-[11px]"
              style={{
                color: safePage <= 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              上一页
            </PressableButton>
            <PressableButton
              data-testid="contact-sheet-next"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
              className="rounded-[8px] border px-2 py-1 text-[11px]"
              style={{
                color: safePage >= pageCount - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              下一页
            </PressableButton>
            <PressableButton
              data-testid="contact-sheet-open-split"
              onClick={() => setViewMode('single')}
              className="btn-secondary px-2 py-1 text-[11px]"
            >
              打开分屏
            </PressableButton>
          </div>
        </div>

        <div
          ref={gridRef}
          data-testid="contact-sheet-grid"
          data-grid-size={gridSize}
          className="grid min-h-0 flex-1 gap-2 p-3"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          }}
        >
          {pageSlots.map((look, index) => {
            if (!look) {
              return (
                <div
                  key={`empty-${safePage}-${index}`}
                  data-testid="contact-sheet-empty-slot"
                  className="min-h-0 min-w-0 rounded-[10px] border"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)',
                  }}
                />
              )
            }

            const active = look.lutId === darkroom.selectedLutId
            const titleVisible = !hideTitles || hoveredKey === look.key
            const frameNumber = String(safePage * gridSize * gridSize + index + 1).padStart(2, '0')
            return (
              <article
                key={look.key}
                data-testid={`contact-sheet-tile-${look.key}`}
                data-active={active ? 'true' : 'false'}
                className="relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[10px] border"
                style={{
                  borderColor: active ? '#e6e6e6' : 'var(--border-subtle)',
                  borderWidth: 1,
                  backgroundColor: active ? 'var(--bg-active)' : 'var(--bg-elevated)',
                }}
                onMouseEnter={() => setHoveredKey(look.key)}
                onMouseLeave={() => setHoveredKey((current) => (current === look.key ? null : current))}
              >
                <PressableButton
                  data-testid={`contact-sheet-select-${look.key}`}
                  aria-pressed={active}
                  aria-label={look.title}
                  onClick={() => selectLut(look.lutId)}
                  onDoubleClick={() => openLookInSplit(look)}
                  className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-canvas)' }}
                >
                  <canvas
                    data-tile-key={look.key}
                    data-testid={`contact-sheet-canvas-${look.key}`}
                    className="block"
                    style={{
                      width: 'auto',
                      height: 'auto',
                      maxWidth: '100%',
                      maxHeight: '100%',
                      minWidth: 0,
                      minHeight: 0,
                      objectFit: 'contain',
                      objectPosition: 'center',
                    }}
                  />
                </PressableButton>

                <div className="flex h-7 shrink-0 items-center gap-2 px-2">
                  <span
                    data-testid={`contact-sheet-frame-${look.key}`}
                    className="font-mono-num shrink-0 text-[10px]"
                    style={{ color: active ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  >
                    {frameNumber}
                  </span>
                  {active ? (
                    <span
                      aria-hidden="true"
                      data-testid={`contact-sheet-active-dot-${look.key}`}
                      className="inline-block h-[5px] w-[5px] shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--accent-amber)' }}
                    />
                  ) : (
                    <span aria-hidden="true" className="inline-block h-[5px] w-[5px] shrink-0" />
                  )}
                  <span
                    data-testid={`contact-sheet-title-${look.key}`}
                    className="min-w-0 flex-1 truncate text-[11px]"
                    style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                  >
                    {titleVisible ? look.title : '样片'}
                  </span>
                  <div className="flex items-center gap-1">
                    {active ? (
                      <PressableButton
                        data-testid={`contact-sheet-split-${look.key}`}
                        onClick={() => openLookInSplit(look)}
                        className="rounded-[8px] px-1.5 text-[10px]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        分屏
                      </PressableButton>
                    ) : null}
                    {look.key === ORIGINAL_LOOK_KEY ? null : (
                      <PressableButton
                        data-testid={`contact-sheet-star-${look.key}`}
                        aria-label={look.starred ? `取消收藏 ${look.title}` : `收藏 ${look.title}`}
                        aria-pressed={look.starred}
                        onClick={(event) => {
                          event.stopPropagation()
                          if (look.lutId) {
                            toggleLutStar(look.lutId)
                          }
                        }}
                        className="star-toggle inline-flex h-6 w-6 items-center justify-center rounded-[8px]"
                      >
                        <StarIcon filled={look.starred} size={15} />
                      </PressableButton>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <AnimatePresence>
          {!darkroom.photoUrl ? (
            <EmptyStateDropzone key="empty-state" onOpenPhotoPicker={onOpenPhotoPicker} />
          ) : null}
        </AnimatePresence>

        {darkroom.photoUrl && !darkroom.photoReady ? (
          <p
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-[12px]"
            style={{ color: 'var(--text-muted)' }}
          >
            正在载入照片…
          </p>
        ) : null}
      </div>
    </main>
  )
}

type GridSizeButtonProps = {
  label: string
  active: boolean
  testId: string
  onSelect: () => void
}

function GridSizeButton({ label, active, testId, onSelect }: GridSizeButtonProps) {
  return (
    <PressableButton
      data-testid={testId}
      aria-pressed={active}
      onClick={onSelect}
      className="rounded-[8px] border px-2 py-1 text-[11px]"
      style={{
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        borderColor: 'var(--border-subtle)',
        backgroundColor: active ? 'var(--bg-active)' : 'var(--bg-elevated)',
      }}
    >
      {label}
    </PressableButton>
  )
}
