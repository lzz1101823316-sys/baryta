import { DARKROOM_LAYOUT } from '../engine/layout'
import { serializeDesignTokens } from '../engine/tokens'
import { useUiStore } from '../hooks/useUiStore'

export function PaletteStrip() {
  const { paletteReady } = useUiStore()

  async function copyTokens(): Promise<void> {
    await navigator.clipboard.writeText(serializeDesignTokens())
  }

  return (
    <footer
      data-testid="zone-palette"
      className="flex shrink-0 items-center justify-between border-t px-3"
      style={{
        height: DARKROOM_LAYOUT.paletteStripHeightPx,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="text-[11px] tracking-[0.14em] uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Palette
        </span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span
              key={index}
              className="h-5 w-5 rounded-[2px] border"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            />
          ))}
        </div>
        <span
          data-testid="palette-placeholder"
          className="truncate text-[12px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {paletteReady ? 'Palette ready' : 'Sample photograph loaded. Palette extraction lands later.'}
        </span>
      </div>

      <button
        type="button"
        data-testid="copy-tokens"
        onClick={() => {
          void copyTokens()
        }}
        className="rounded-sm border px-3 py-1 text-[12px]"
        style={{
          color: 'var(--text-primary)',
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        Copy Tokens
      </button>
    </footer>
  )
}
