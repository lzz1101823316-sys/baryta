import type { RefObject } from 'react'
import { motion } from 'motion/react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { PHOTO_FILE_ACCEPT } from '../hooks/localFiles'
import { useUiStore } from '../hooks/useUiStore'
import { setViewMode } from '../store/uiStore'
import { ExportIcon, PhotoIcon } from './Icons'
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
            className="inline-block h-[6px] w-[6px] rounded-full"
            style={{ backgroundColor: 'var(--accent-amber)' }}
          />
          <span
            data-testid="brand-wordmark"
            className="text-[13px] font-semibold tracking-[-0.01em]"
          >
            Baryta
          </span>
        </div>
        <span
          aria-hidden="true"
          className="h-3 w-px shrink-0"
          style={{ backgroundColor: 'var(--border-strong)' }}
        />
        <span
          data-testid="privacy-badge"
          className="font-mono-num text-[11px]"
          style={{ color: 'var(--text-privacy)' }}
        >
          本地运行 · 零上传
        </span>
        <PressableButton
          data-testid="open-photo-button"
          onClick={onOpenPhotoPicker}
          className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1 text-[12px]"
        >
          <PhotoIcon size={15} />
          {photoLoaded ? '更换照片' : '选择照片'}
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
        aria-label="视图模式"
        className="relative flex rounded-[10px] border p-0.5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <ViewModeButton
          label="单图"
          shortcut="1"
          active={viewMode === 'single'}
          testId="view-mode-single"
          onSelect={() => setViewMode('single')}
        />
        <ViewModeButton
          label="网格"
          shortcut="G"
          active={viewMode === 'grid'}
          testId="view-mode-grid"
          onSelect={() => setViewMode('grid')}
        />
      </div>

      <PressableButton
        data-testid="export-button"
        disabled={!photoLoaded}
        title={photoLoaded ? '导出调色照片或暗房展卡' : '导入照片后可导出'}
        onClick={onExport}
        className={`${photoLoaded ? 'btn-primary' : 'btn-secondary'} inline-flex items-center gap-1.5 px-3 py-1 text-[12px]`}
        style={{
          opacity: photoLoaded ? 1 : 0.7,
        }}
      >
        <ExportIcon size={15} />
        导出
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
      className="relative flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12px]"
      style={{
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      {active ? (
        <motion.span
          layoutId="view-mode-pill"
          className="absolute inset-0 rounded-[8px]"
          style={{ backgroundColor: 'var(--bg-active)' }}
          transition={SPRING_SNAPPY}
        />
      ) : null}
      <span className="relative z-10">{label}</span>
      <span className="keycap relative z-10">{shortcut}</span>
    </PressableButton>
  )
}
