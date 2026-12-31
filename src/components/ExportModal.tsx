import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  clampJpegQuality,
  downloadBlob,
  exportFilename,
  exportGalleryCardBlob,
  exportGradedPhotoBlob,
  renderGalleryCard,
  renderGradedPhotoCanvas,
  type ExportMode,
  type GalleryFrameStyle,
  type PhotoExportFormat,
} from '../engine/cardExporter'
import { formatExifLine, type PhotoExif } from '../engine/exifReader'
import type { PaletteSwatch } from '../engine/paletteExtractor'
import type { CubeLut } from '../engine/cubeParser'
import { decodePhotoUrl } from '../engine/photoDecode'
import { PressableButton } from './Pressable'
import { FADE_SCALE, SPRING_SNAPPY, SPRING_SURFACE } from './motionPresets'

type ExportModalProps = {
  open: boolean
  photoUrl: string | null
  photoFileName: string | null
  lut: CubeLut | null
  lutTitle: string
  intensity: number
  swatches: readonly PaletteSwatch[]
  exif: PhotoExif
  onClose: () => void
}

export function ExportModal({
  open,
  photoUrl,
  photoFileName,
  lut,
  lutTitle,
  intensity,
  swatches,
  exif,
  onClose,
}: ExportModalProps) {
  const [mode, setMode] = useState<ExportMode>('photo')
  const [format, setFormat] = useState<PhotoExportFormat>('png')
  const [quality, setQuality] = useState(0.92)
  const [frame, setFrame] = useState<GalleryFrameStyle>('dark')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState<ExportMode>('photo')
  const [previewFrame, setPreviewFrame] = useState<GalleryFrameStyle>('dark')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const intensityPercent = Math.round(intensity * 100)
  const exifLine = useMemo(() => formatExifLine(exif), [exif])

  useEffect(() => {
    if (!open) {
      return
    }

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open || !photoUrl) {
      return
    }

    const previewPhotoUrl = photoUrl
    let cancelled = false
    let objectUrl: string | null = null

    async function buildPreview(): Promise<void> {
      setBusy(true)
      setError(null)
      try {
        const image = await decodePhotoUrl(previewPhotoUrl)
        const graded = await renderGradedPhotoCanvas(image, lut, intensity)
        const previewCanvas =
          mode === 'card'
            ? renderGalleryCard({
                photo: graded,
                photoWidth: graded.width,
                photoHeight: graded.height,
                swatches,
                lutTitle,
                intensityPercent,
                exifLine,
                photoFileName,
                frame,
                maxEdge: 960,
              })
            : graded

        const blob = await new Promise<Blob>((resolve, reject) => {
          previewCanvas.toBlob((next) => {
            if (!next) {
              reject(new Error('Preview render produced an empty image.'))
              return
            }
            resolve(next)
          }, 'image/png')
        })

        if (cancelled) {
          return
        }

        objectUrl = URL.createObjectURL(blob)
        setPreviewUrl((current) => {
          if (current) {
            URL.revokeObjectURL(current)
          }
          return objectUrl
        })
        setPreviewMode(mode)
        setPreviewFrame(frame)
      } catch (previewError) {
        if (!cancelled) {
          const message =
            previewError instanceof Error ? previewError.message : 'Unable to render the export preview.'
          setError(message)
        }
      } finally {
        if (!cancelled) {
          setBusy(false)
        }
      }
    }

    void buildPreview()

    return () => {
      cancelled = true
    }
  }, [open, photoUrl, lut, intensity, mode, swatches, lutTitle, intensityPercent, exifLine, photoFileName, frame])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  async function handleDownload(): Promise<void> {
    if (!photoUrl) {
      return
    }

    setBusy(true)
    setError(null)
    try {
      const image = await decodePhotoUrl(photoUrl)
      const graded = await renderGradedPhotoCanvas(image, lut, intensity)
      const blob =
        mode === 'card'
          ? await exportGalleryCardBlob(
              {
                photo: graded,
                photoWidth: graded.width,
                photoHeight: graded.height,
                swatches,
                lutTitle,
                intensityPercent,
                exifLine,
                photoFileName,
                frame,
              },
              format,
              quality,
            )
          : await exportGradedPhotoBlob({
              image,
              lut,
              intensity,
              format,
              quality,
            })

      downloadBlob(blob, exportFilename(mode, format))
    } catch (downloadError) {
      const message =
        downloadError instanceof Error ? downloadError.message : 'Unable to export the photograph.'
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open ? (
    <motion.div
      key="export-modal"
      data-testid="export-modal"
      className="absolute inset-0 z-40 flex items-center justify-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
      style={{ backgroundColor: 'rgba(20, 20, 20, 0.72)' }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        className="surface-specular flex max-h-full w-[min(920px,100%)] flex-col overflow-hidden rounded-[14px] border"
        initial={FADE_SCALE.initial}
        animate={FADE_SCALE.animate}
        exit={FADE_SCALE.exit}
        transition={SPRING_SURFACE}
        style={{
          transformOrigin: 'top right',
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(event) => {
          event.stopPropagation()
        }}
      >
        <div
          className="flex h-11 shrink-0 items-center justify-between border-b px-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 id="export-modal-title" className="heading text-[13px]">
            导出
          </h2>
          <PressableButton
            data-testid="export-modal-close"
            onClick={onClose}
            className="btn-secondary px-2 py-1 text-[12px]"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            关闭
          </PressableButton>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.35fr)_268px] gap-5 overflow-hidden p-5">
          <div
            data-testid="export-preview"
            className="flex min-h-[280px] items-center justify-center overflow-hidden rounded-[10px] border p-3"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            {previewUrl ? (
              <img
                data-testid="export-preview-image"
                data-preview-mode={previewMode}
                data-preview-frame={previewFrame}
                src={previewUrl}
                alt={previewMode === 'card' ? '暗房展卡预览' : '调色照片预览'}
                className="h-auto w-auto max-h-full max-w-full object-contain"
              />
            ) : (
              <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                {busy ? '正在渲染预览…' : '暂无预览'}
              </p>
            )}
          </div>

          <div className="flex min-h-0 flex-col gap-3 overflow-auto border-l pl-5" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex rounded-[10px] border p-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <ModeButton
                label="导出照片"
                testId="export-mode-photo"
                active={mode === 'photo'}
                onSelect={() => setMode('photo')}
              />
              <ModeButton
                label="暗房展卡"
                testId="export-mode-card"
                active={mode === 'card'}
                onSelect={() => setMode('card')}
              />
            </div>

            <label className="flex flex-col gap-1 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
              格式
              <select
                data-testid="export-format"
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value === 'jpeg' ? 'jpeg' : 'png')
                }}
                className="rounded-[8px] border px-2 py-1 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-amber)]"
                style={{
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
              </select>
            </label>

            {format === 'jpeg' ? (
              <label className="flex flex-col gap-1 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                JPEG 品质
                <input
                  data-testid="export-quality"
                  type="range"
                  min={40}
                  max={100}
                  value={Math.round(clampJpegQuality(quality) * 100)}
                  onChange={(event) => {
                    setQuality(Number(event.target.value) / 100)
                  }}
                />
                <span className="font-mono-num" data-testid="export-quality-value">
                  {Math.round(clampJpegQuality(quality) * 100)}%
                </span>
              </label>
            ) : null}

            {mode === 'card' ? (
              <div className="flex rounded-[10px] border p-0.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <ModeButton
                  label="深色衬框"
                  testId="export-frame-dark"
                  active={frame === 'dark'}
                  onSelect={() => setFrame('dark')}
                />
                <ModeButton
                  label="纸面衬框"
                  testId="export-frame-paper"
                  active={frame === 'paper'}
                  onSelect={() => setFrame('paper')}
                />
              </div>
            ) : null}

            <div
              className="overflow-hidden rounded-[8px] border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <p
                className="border-b px-3 py-2 text-[11px]"
                style={{
                  color: 'var(--text-secondary)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                当前调色
              </p>
              <SpecRow label="预设" testId="export-lut-title" value={lutTitle} />
              <SpecRow label="强度" value={`${intensityPercent}%`} numeric />
              <SpecRow label="原图" value={photoFileName ?? '—'} />
              <SpecRow label="EXIF" testId="export-exif-line" value={exifLine} last />
            </div>

            {error ? (
              <p className="text-[12px]" style={{ color: 'var(--status-error)' }}>
                {error}
              </p>
            ) : null}

            <PressableButton
              data-testid="export-download-button"
              disabled={busy || !photoUrl}
              onClick={() => {
                void handleDownload()
              }}
              className="btn-primary mt-auto px-3 py-2 text-[12px] font-medium"
            >
              {busy ? '正在准备…' : '下载'}
            </PressableButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

type ModeButtonProps = {
  label: string
  testId: string
  active: boolean
  onSelect: () => void
}

type SpecRowProps = {
  label: string
  value: string
  testId?: string
  numeric?: boolean
  last?: boolean
}

function SpecRow({ label, value, testId, numeric = false, last = false }: SpecRowProps) {
  return (
    <div
      className={`grid grid-cols-[40px_minmax(0,1fr)] items-baseline gap-3 px-3 py-2 ${last ? '' : 'border-b'}`}
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <span className="text-[11px] leading-5" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </span>
      <span
        data-testid={testId}
        className={`truncate text-right text-[12px] leading-5 ${numeric ? 'font-mono-num tabular-nums' : ''}`}
        style={{ color: 'var(--text-primary)' }}
        title={value}
      >
        {value}
      </span>
    </div>
  )
}

function ModeButton({ label, testId, active, onSelect }: ModeButtonProps) {
  return (
    <PressableButton
      data-testid={testId}
      aria-pressed={active}
      onClick={onSelect}
      className="relative flex-1 rounded-[8px] px-2 py-1 text-[12px]"
      style={{
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      {active ? (
        <motion.span
          layoutId={`export-mode-${testId.startsWith('export-frame') ? 'frame' : 'kind'}`}
          className="absolute inset-0 rounded-[8px]"
          style={{ backgroundColor: 'var(--bg-active)' }}
          transition={SPRING_SNAPPY}
        />
      ) : null}
      <span className="relative z-10">{label}</span>
    </PressableButton>
  )
}
