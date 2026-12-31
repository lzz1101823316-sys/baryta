import { DARKROOM_LAYOUT } from '../engine/layout'

export function LutRail() {
  return (
    <aside
      data-testid="zone-lut-rail"
      className="flex shrink-0 flex-col border-r"
      style={{
        width: DARKROOM_LAYOUT.lutRailWidthPx,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div
        className="flex h-9 items-center border-b px-3 text-[11px] tracking-[0.14em] uppercase"
        style={{
          color: 'var(--text-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        LUTs
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3">
        <div
          data-testid="lut-dropzone"
          className="flex min-h-[132px] flex-col items-center justify-center rounded-sm border border-dashed px-3 text-center"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Drop .cube LUTs
          </p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            or click to browse
          </p>
        </div>

        <p
          data-testid="lut-empty-state"
          className="text-[12px] leading-5"
          style={{ color: 'var(--text-secondary)' }}
        >
          No LUTs loaded. Drop one or more <span className="font-mono-num">.cube</span>{' '}
          files here. Parsing stays on this machine.
        </p>
      </div>
    </aside>
  )
}
