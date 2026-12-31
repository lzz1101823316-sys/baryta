import { useSamplePreview } from '../hooks/useSamplePreview'
import { useLocalImport } from '../hooks/useLocalImport'
import { useUiStore } from '../hooks/useUiStore'
import { ContactSheetGrid } from './ContactSheetGrid'
import { LutSidebar } from './LutSidebar'
import { PaletteStrip } from './PaletteStrip'
import { SplitCanvas } from './SplitCanvas'
import { TopToolbar } from './TopToolbar'

export function DarkroomShell() {
  useSamplePreview()
  const importer = useLocalImport()
  const { zenMode, viewMode } = useUiStore()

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
            importer.importPhotoFile(file)
          }
        }}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {zenMode ? null : (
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
        )}
        {viewMode === 'grid' ? <ContactSheetGrid /> : <SplitCanvas />}
      </div>
      {zenMode ? null : <PaletteStrip />}
      {importer.windowDragActive ? (
        <div
          data-testid="window-drop-overlay"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          style={{ backgroundColor: 'rgba(20, 20, 20, 0.55)' }}
        >
          <p
            className="rounded-sm border px-4 py-3 text-[13px]"
            style={{
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-panel)',
            }}
          >
            Drop a photograph or .cube LUTs to import locally
          </p>
        </div>
      ) : null}
    </div>
  )
}
