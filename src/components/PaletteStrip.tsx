import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import {
  contrastSafeInk,
  isPaletteHex,
  serializePaletteCssVariables,
  type PaletteSwatch,
} from '../engine/paletteExtractor'
import { serializeDesignTokens } from '../engine/tokens'
import { useUiStore } from '../hooks/useUiStore'
import { CopyToast } from './CopyToast'
import { PressableButton } from './Pressable'
import { SPRING_SNAPPY } from './motionPresets'

type PaletteStripProps = {
  swatches: readonly PaletteSwatch[]
}

export function PaletteStrip({ swatches }: PaletteStripProps) {
  const { paletteReady } = useUiStore()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!copiedKey) {
      return
    }

    const timer = window.setTimeout(() => {
      setCopiedKey(null)
      setToast(null)
    }, 1200)

    return () => {
      window.clearTimeout(timer)
    }
  }, [copiedKey])

  async function copyText(value: string, key: string, confirmation: string): Promise<void> {
    await navigator.clipboard.writeText(value).catch(() => undefined)
    setCopiedKey(key)
    setToast(confirmation)
  }

  const visibleSwatches = paletteReady ? swatches.slice(0, 5) : []

  return (
    <footer
      data-testid="zone-palette"
      className="surface-specular relative flex shrink-0 items-center justify-between gap-3 border-t px-3"
      style={{
        height: DARKROOM_LAYOUT.paletteStripHeightPx,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <CopyToast message={toast} />
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="text-[11px] tracking-[0.16em] uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Palette
        </span>
        <div className="flex min-w-0 items-center gap-2" data-testid="palette-swatches">
          {visibleSwatches.length === 5
            ? visibleSwatches.map((swatch, index) => {
                const hex = isPaletteHex(swatch.hex) ? swatch.hex : '#141414'
                const copied = copiedKey === `swatch-${index}`
                const ink = contrastSafeInk(hex)
                return (
                  <PressableButton
                    key={`${hex}-${index}`}
                    data-testid={`palette-swatch-${index}`}
                    data-hex={hex}
                    title={`Copy ${hex}`}
                    onClick={() => {
                      void copyText(hex, `swatch-${index}`, `Copied ${hex}`)
                    }}
                    className="flex items-center gap-1.5 rounded-[2px] border px-1 py-0.5"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-elevated)',
                    }}
                  >
                    <motion.span
                      aria-hidden="true"
                      className="relative flex h-7 w-[62px] items-center justify-center overflow-hidden rounded-[2px] border"
                      animate={copied ? { scale: 1.04 } : { scale: 1 }}
                      transition={SPRING_SNAPPY}
                      style={{
                        backgroundColor: hex,
                        borderColor: 'var(--border-strong)',
                      }}
                    >
                      <span
                        className="font-mono-num text-[9px] tracking-tight"
                        style={{ color: ink }}
                      >
                        {hex}
                      </span>
                    </motion.span>
                    <span
                      data-testid={`palette-hex-${index}`}
                      className="font-mono-num text-[11px]"
                      style={{ color: copied ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                    >
                      {copied ? 'Copied' : hex}
                    </span>
                  </PressableButton>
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
        <PressableButton
          data-testid="copy-palette"
          disabled={!paletteReady}
          onClick={() => {
            void copyText(serializePaletteCssVariables(visibleSwatches), 'palette', 'Copied palette')
          }}
          className="rounded-sm border px-3 py-1 text-[12px]"
          style={{
            color: paletteReady ? 'var(--text-primary)' : 'var(--text-muted)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {copiedKey === 'palette' ? 'Copied' : 'Copy Palette'}
        </PressableButton>
        <PressableButton
          data-testid="copy-tokens"
          onClick={() => {
            void copyText(serializeDesignTokens(), 'tokens', 'Copied tokens')
          }}
          className="rounded-sm border px-3 py-1 text-[12px]"
          style={{
            color: 'var(--text-primary)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {copiedKey === 'tokens' ? 'Copied' : 'Copy Tokens'}
        </PressableButton>
      </div>
    </footer>
  )
}
