import type { RefObject } from 'react'
import { motion } from 'motion/react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { PHOTO_FILE_ACCEPT } from '../hooks/localFiles'
import { useUiStore } from '../hooks/useUiStore'
import { setViewMode } from '../store/uiStore'
import { PressableButton } from './Pressable'
import { SPRING_SNAPPY } from './motionPresets'

type TopToolbarProps = {
  photoInputRef: RefObject<HTMLInputElement | null>
  onOpenPhotoPicker: () => void
  onPhotoChosen: (file: File | null) => void
  onExport: () => void
}

export function TopToolbar({
  photoInputRef,
  onOpenPhotoPicker,
  onPhotoChosen,
  onExport,
}: TopToolbarProps) {
  const { viewMode, photoLoaded } = useUiStore()

  return (
    <header
      data-testid="zone-toolbar"
      className="surface-specular flex shrink-0 items-center justify-between border-b px-3"
      style={{
        height: DARKROOM_LAYOUT.toolbarHeightPx,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-amber)' }}
          />
          <span className="text-[12px] font-medium tracking-[0.22em] uppercase">
            Baryta
          </span>
        </div>
        <span
          data-testid="privacy-badge"
          className="rounded-sm border px-2 py-0.5 text-[11px] tracking-[0.04em]"
          style={{
            color: 'var(--text-secondary)',
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          100% Local · Zero Upload
        </span>
        <PressableButton
          data-testid="open-photo-button"
          onClick={onOpenPhotoPicker}
          className="rounded-sm border px-3 py-1 text-[12px]"
          style={{
            color: 'var(--text-primary)',
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          {photoLoaded ? 'Replace Photo' : 'Open Photo'}
        </PressableButton>
        <input
          ref={photoInputRef}
          data-testid="photo-file-input"
          type="file"
          accept={PHOTO_FILE_ACCEPT}
          className="hidden"
          onChange={(event) => {
            onPhotoChosen(event.target.files?.[0] ?? null)
            event.target.value = ''
          }}
        />
      </div>

      <div
        role="tablist"
        aria-label="View mode"
        className="relative flex rounded-sm border p-0.5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <ViewModeButton
          label="Single"
          shortcut="1"
          active={viewMode === 'single'}
          testId="view-mode-single"
          onSelect={() => setViewMode('single')}
        />
        <ViewModeButton
          label="Grid"
          shortcut="G"
          active={viewMode === 'grid'}
          testId="view-mode-grid"
          onSelect={() => setViewMode('grid')}
        />
      </div>

      <PressableButton
        data-testid="export-button"
        disabled={!photoLoaded}
        title={photoLoaded ? 'Export graded photo or gallery card' : 'Load a photograph to export'}
        onClick={onExport}
        className="rounded-sm border px-3 py-1 text-[12px]"
        style={{
          color: photoLoaded ? 'var(--text-primary)' : 'var(--text-muted)',
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-elevated)',
          opacity: photoLoaded ? 1 : 0.7,
        }}
      >
        Export
      </PressableButton>
    </header>
  )
}

type ViewModeButtonProps = {
  label: string
  shortcut: string
  active: boolean
  testId: string
  onSelect: () => void
}

function ViewModeButton({
  label,
  shortcut,
  active,
  testId,
  onSelect,
}: ViewModeButtonProps) {
  return (
    <PressableButton
      role="tab"
      aria-selected={active}
      data-testid={testId}
      onClick={onSelect}
      className="relative flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12px]"
      style={{
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      {active ? (
        <motion.span
          layoutId="view-mode-pill"
          className="absolute inset-0 rounded-[2px]"
          style={{ backgroundColor: 'var(--bg-active)' }}
          transition={SPRING_SNAPPY}
        />
      ) : null}
      <span className="relative z-10">{label}</span>
      <span className="font-mono-num relative z-10 text-[10px]" style={{ color: 'var(--text-muted)' }}>
        {shortcut}
      </span>
    </PressableButton>
  )
}
