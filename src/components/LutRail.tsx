import { DARKROOM_LAYOUT } from '../engine/layout'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import { selectLut, setIntensity } from '../store/darkroomStore'

export function LutRail() {
  const { luts, selectedLutId, intensity, error } = useDarkroomStore()
  const intensityPercent = Math.round(intensity * 100)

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

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
        <div
          data-testid="lut-dropzone"
          className="flex min-h-[88px] flex-col items-center justify-center rounded-sm border border-dashed px-3 text-center"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Sample LUTs ready
          </p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Parsing stays on this machine
          </p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden" data-testid="sample-lut-list">
          {luts.map((entry) => {
            const active = entry.id === selectedLutId
            return (
              <button
                key={entry.id}
                type="button"
                data-testid={`sample-lut-${entry.id}`}
                aria-pressed={active}
                onClick={() => selectLut(entry.id)}
                className="rounded-sm border px-2.5 py-2 text-left text-[12px]"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  borderColor: active ? 'var(--border-strong)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--bg-active)' : 'var(--bg-elevated)',
                }}
              >
                {entry.title}
              </button>
            )
          })}
        </div>

        <label className="flex flex-col gap-2">
          <span className="flex items-center justify-between text-[11px] tracking-[0.12em] uppercase">
            <span style={{ color: 'var(--text-muted)' }}>Intensity</span>
            <span className="font-mono-num" data-testid="intensity-value" style={{ color: 'var(--text-secondary)' }}>
              {intensityPercent}%
            </span>
          </span>
          <input
            data-testid="intensity-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={intensityPercent}
            onChange={(event) => {
              setIntensity(Number(event.target.value) / 100)
            }}
            className="w-full"
            style={{ accentColor: 'var(--text-secondary)' }}
          />
        </label>

        {error ? (
          <p data-testid="darkroom-error" className="text-[12px] leading-5" style={{ color: 'var(--status-error)' }}>
            {error}
          </p>
        ) : (
          <p className="text-[12px] leading-5" style={{ color: 'var(--text-secondary)' }}>
            Built-in <span className="font-mono-num">.cube</span> samples load locally. Nothing is uploaded.
          </p>
        )}
      </div>
    </aside>
  )
}
