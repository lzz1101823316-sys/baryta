import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { useSamplePreview } from '../hooks/useSamplePreview'
import { DarkroomCanvas } from './DarkroomCanvas'
import { LutRail } from './LutRail'
import { PaletteStrip } from './PaletteStrip'
import { TopToolbar } from './TopToolbar'

export function DarkroomShell() {
  useKeyboardShortcuts()
  useSamplePreview()

  return (
    <div
      data-testid="darkroom-shell"
      className="flex h-full w-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <TopToolbar />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LutRail />
        <DarkroomCanvas />
      </div>
      <PaletteStrip />
    </div>
  )
}
