import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { emptyPhotoExif, readPhotoExif, type PhotoExif } from '../engine/exifReader'
import { DARKROOM_LAYOUT } from '../engine/layout'
import {
  extractPaletteFromImageData,
  type PaletteSwatch,
} from '../engine/paletteExtractor'
import { useSamplePreview } from '../hooks/useSamplePreview'
import { useLocalImport } from '../hooks/useLocalImport'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import { useUiStore } from '../hooks/useUiStore'
import { getSelectedLut } from '../store/darkroomStore'
import { setExportOpen, setPaletteReady } from '../store/uiStore'
import { ContactSheetGrid } from './ContactSheetGrid'
import { ExportModal } from './ExportModal'
import { LutSidebar } from './LutSidebar'
import { PaletteStrip } from './PaletteStrip'
import { SplitCanvas } from './SplitCanvas'
import { TopToolbar } from './TopToolbar'
import { SPRING_SURFACE } from './motionPresets'

export function DarkroomShell() {
  useSamplePreview()
  const importer = useLocalImport()
  const darkroom = useDarkroomStore()
  const { zenMode, viewMode, exportOpen } = useUiStore()
  const [swatches, setSwatches] = useState<PaletteSwatch[]>([])
  const [exif, setExif] = useState<PhotoExif>(emptyPhotoExif())

  const selectedLut = getSelectedLut(darkroom)
  const lutTitle = selectedLut?.title ?? 'Original'

  useEffect(() => {
    let cancelled = false

    async function loadExif(): Promise<void> {
      if (darkroom.photoBlob) {
        const next = await readPhotoExif(darkroom.photoBlob)
        if (!cancelled) {
          setExif(next)
        }
        return
      }

      if (!darkroom.photoUrl) {
        if (!cancelled) {
          setExif(emptyPhotoExif())
        }
        return
      }

      try {
        const response = await fetch(darkroom.photoUrl)
        const blob = await response.blob()
        const next = await readPhotoExif(blob)
        if (!cancelled) {
          setExif(next)
        }
      } catch {
        if (!cancelled) {
          setExif(emptyPhotoExif())
        }
      }
    }

    void loadExif()
    return () => {
      cancelled = true
    }
  }, [darkroom.photoBlob, darkroom.photoUrl])

  function handlePaletteChange(graded: ImageData): void {
    const next = extractPaletteFromImageData(graded)
    setSwatches(next)
    setPaletteReady(next.length === 5)
  }

  return (
    <div
      data-testid="darkroom-shell"
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <TopToolbar
        photoInputRef={importer.photoInputRef}
        onOpenPhotoPicker={importer.openPhotoPicker}
        onPhotoChosen={(file) => {
          if (file) {
            void importer.importPhotoFile(file)
          }
        }}
        onExport={() => {
          setExportOpen(true)
        }}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          {zenMode ? null : (
            <motion.div
              key="lut-rail"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 220, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={SPRING_SURFACE}
              className="h-full shrink-0 overflow-hidden"
            >
              <LutSidebar
                lutInputRef={importer.lutInputRef}
                onOpenLutPicker={importer.openLutPicker}
                onLutDrop={importer.onLutDrop}
                onLutFilesChosen={(files) => {
                  if (files) {
                    void importer.importCubeFiles(files)
                  }
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
        {viewMode === 'grid' ? (
          <ContactSheetGrid
            onPaletteChange={handlePaletteChange}
            onOpenPhotoPicker={importer.openPhotoPicker}
          />
        ) : (
          <SplitCanvas
            onPaletteChange={handlePaletteChange}
            onOpenPhotoPicker={importer.openPhotoPicker}
          />
        )}
      </div>
      <AnimatePresence initial={false}>
        {zenMode ? null : (
          <motion.div
            key="palette-strip"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 52, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING_SURFACE}
            className="relative shrink-0 overflow-visible"
          >
            <PaletteStrip swatches={swatches} />
          </motion.div>
        )}
      </AnimatePresence>
      {darkroom.error ? (
        <div
          data-testid="darkroom-error"
          role="alert"
          className="pointer-events-none absolute left-1/2 z-40 max-w-[min(560px,calc(100%-48px))] -translate-x-1/2 rounded-sm border px-3 py-2 text-center text-[12px] leading-5"
          style={{
            top: DARKROOM_LAYOUT.toolbarHeightPx + 12,
            color: 'var(--status-error)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-panel)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
          }}
        >
          {darkroom.error}
        </div>
      ) : null}
      <AnimatePresence>
        {importer.windowDragActive ? (
          <motion.div
            key="window-drop-overlay"
            data-testid="window-drop-overlay"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ backgroundColor: 'rgba(20, 20, 20, 0.55)' }}
          >
            <p
              className="rounded-sm border px-4 py-3 text-[13px]"
              style={{
                color: 'var(--text-primary)',
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-panel)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
              }}
            >
              Drop a photograph or .cube LUTs to import locally
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <ExportModal
        open={exportOpen}
        photoUrl={darkroom.photoUrl}
        photoFileName={darkroom.photoFileName}
        lut={selectedLut?.lut ?? null}
        lutTitle={lutTitle}
        intensity={darkroom.intensity}
        swatches={swatches}
        exif={exif}
        onClose={() => {
          setExportOpen(false)
        }}
      />
    </div>
  )
}
