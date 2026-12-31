import { DARKROOM_LAYOUT } from '../engine/layout'
import { useUiStore } from '../hooks/useUiStore'

export function DarkroomCanvas() {
  const { viewMode } = useUiStore()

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
        data-testid="canvas-placeholder"
        className="flex h-full w-full flex-col items-center justify-center rounded-sm border"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-panel)',
        }}
      >
        <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          {viewMode === 'single' ? 'Single view' : 'Contact sheet'}
        </p>
        <p className="mt-2 max-w-sm text-center text-[12px] leading-5" style={{ color: 'var(--text-muted)' }}>
          Drop a photograph to begin. The WebGL2 preview canvas lands in the next
          change; nothing is uploaded.
        </p>
      </div>
    </main>
  )
}
