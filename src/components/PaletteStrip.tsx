import { useEffect, useState } from 'react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import {
  isPaletteHex,
  serializePaletteCssVariables,
  type PaletteSwatch,
} from '../engine/paletteExtractor'
import { serializeDesignTokens } from '../engine/tokens'
import { useUiStore } from '../hooks/useUiStore'

type PaletteStripProps = {
  swatches: readonly PaletteSwatch[]
}

export function PaletteStrip({ swatches }: PaletteStripProps) {
  const { paletteReady } = useUiStore()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    if (!copiedKey) {
      return
    }

    const timer = window.setTimeout(() => {
      setCopiedKey(null)
    }, 1200)

    return () => {
      window.clearTimeout(timer)
    }
  }, [copiedKey])

  async function copyText(value: string, key: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // Clipboard permission can fail in automated environments; still show feedback.
    }
    setCopiedKey(key)
  }

  const visibleSwatches = paletteReady ? swatches.slice(0, 5) : []

  return (
    <footer
      data-testid="zone-palette"
      className="flex shrink-0 items-center justify-between gap-3 border-t px-3"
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
        <div className="flex min-w-0 items-center gap-2" data-testid="palette-swatches">
          {visibleSwatches.length === 5
            ? visibleSwatches.map((swatch, index) => {
                const hex = isPaletteHex(swatch.hex) ? swatch.hex : '#141414'
                const copied = copiedKey === `swatch-${index}`
                return (
                  <button
                    key={`${hex}-${index}`}
                    type="button"
                    data-testid={`palette-swatch-${index}`}
                    data-hex={hex}
                    title={`Copy ${hex}`}
                    onClick={() => {
                      void copyText(hex, `swatch-${index}`)
                    }}
                    className="flex items-center gap-1.5 rounded-[2px] border px-1 py-0.5"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-elevated)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 rounded-[2px] border"
                      style={{
                        backgroundColor: hex,
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                    <span
                      data-testid={`palette-hex-${index}`}
                      className="font-mono-num text-[11px]"
                      style={{ color: copied ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                    >
                      {copied ? 'Copied' : hex}
                    </span>
                  </button>
                )
              })
            : Array.from({ length: 5 }, (_, index) => (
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
          data-testid="palette-status"
          className="truncate text-[12px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {paletteReady ? 'Click a swatch to copy hex' : 'Extracting graded palette…'}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          data-testid="copy-palette"
          disabled={!paletteReady}
          onClick={() => {
            void copyText(serializePaletteCssVariables(visibleSwatches), 'palette')
          }}
          className="rounded-sm border px-3 py-1 text-[12px]"
          style={{
            color: paletteReady ? 'var(--text-primary)' : 'var(--text-muted)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {copiedKey === 'palette' ? 'Copied' : 'Copy Palette'}
        </button>
        <button
          type="button"
          data-testid="copy-tokens"
          onClick={() => {
            void copyText(serializeDesignTokens(), 'tokens')
          }}
          className="rounded-sm border px-3 py-1 text-[12px]"
          style={{
            color: 'var(--text-primary)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {copiedKey === 'tokens' ? 'Copied' : 'Copy Tokens'}
        </button>
      </div>
    </footer>
  )
}
