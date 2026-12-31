import type { DragEvent, RefObject } from 'react'
import { motion } from 'motion/react'
import { DARKROOM_LAYOUT } from '../engine/layout'
import { useDarkroomStore } from '../hooks/useDarkroomStore'
import {
  getVisibleLuts,
  selectLut,
  setStarredOnly,
  toggleLutStar,
} from '../store/darkroomStore'
import { CubeIcon, StarIcon } from './Icons'
import { PressableButton } from './Pressable'
import { SPRING_SNAPPY } from './motionPresets'

type LutSidebarProps = {
  lutInputRef: RefObject<HTMLInputElement | null>
  onOpenLutPicker: () => void
  onLutDrop: (event: DragEvent<HTMLElement>) => void
  onLutFilesChosen: (files: FileList | null) => void
}

export function LutSidebar({
  lutInputRef,
  onOpenLutPicker,
  onLutDrop,
  onLutFilesChosen,
}: LutSidebarProps) {
  const darkroom = useDarkroomStore()
  const visibleLuts = getVisibleLuts(darkroom)

  return (
    <aside
      data-testid="zone-lut-rail"
      className="surface-specular flex h-full shrink-0 flex-col border-r"
      style={{
        width: DARKROOM_LAYOUT.lutRailWidthPx,
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div
        className="flex h-9 items-center justify-between border-b px-3 text-[11px]"
        style={{
          color: 'var(--text-secondary)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span className="leading-none">LUT 预设</span>
        <label className="flex items-center gap-1.5 leading-none">
          <input
            data-testid="starred-only-filter"
            type="checkbox"
            checked={darkroom.starredOnly}
            onChange={(event) => {
              setStarredOnly(event.target.checked)
            }}
          />
          <span>仅看收藏</span>
        </label>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
        <PressableButton
          data-testid="lut-dropzone"
          onClick={onOpenLutPicker}
          onDragOver={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          onDrop={onLutDrop}
          className="flex min-h-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed px-3 text-center"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            color: 'var(--text-secondary)',
          }}
        >
          <CubeIcon size={16} />
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            拖入 .cube 文件
          </p>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            或点击批量导入
          </p>
        </PressableButton>
        <input
          ref={lutInputRef}
          data-testid="lut-file-input"
          type="file"
          accept=".cube"
          multiple
          className="hidden"
          onChange={(event) => {
            onLutFilesChosen(event.target.files)
            event.target.value = ''
          }}
        />

        <div
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pb-4"
          data-testid="sample-lut-list"
        >
          <div className="flex h-[34px] shrink-0 items-stretch">
            <LutRow
              testId="original-lut"
              title="原图（无 LUT）"
              active={darkroom.selectedLutId === null}
              onSelect={() => selectLut(null)}
            />
          </div>

          {visibleLuts.map((entry) => {
            const active = entry.id === darkroom.selectedLutId
            return (
              <div key={entry.id} className="flex h-[34px] shrink-0 items-stretch gap-1">
                <LutRow
                  testId={`sample-lut-${entry.id}`}
                  title={entry.title}
                  active={active}
                  onSelect={() => selectLut(entry.id)}
                />
                <PressableButton
                  data-testid={`lut-star-${entry.id}`}
                  aria-label={entry.starred ? `取消收藏 ${entry.title}` : `收藏 ${entry.title}`}
                  aria-pressed={entry.starred}
                  onClick={() => toggleLutStar(entry.id)}
                  className="star-toggle inline-flex h-[34px] w-8 shrink-0 items-center justify-center rounded-[8px] border"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <StarIcon filled={entry.starred} size={16} />
                </PressableButton>
              </div>
            )
          })}

          {darkroom.starredOnly && visibleLuts.length === 0 ? (
            <p className="px-1 text-[12px] leading-5" style={{ color: 'var(--text-muted)' }}>
              暂无收藏的 LUT。
            </p>
          ) : null}
        </div>

        {darkroom.error ? (
          <p
            data-testid="darkroom-error-rail"
            className="shrink-0 text-[12px] leading-5"
            style={{ color: 'var(--status-error)' }}
          >
            {darkroom.error}
          </p>
        ) : null}
      </div>
    </aside>
  )
}

type LutRowProps = {
  testId: string
  title: string
  active: boolean
  onSelect: () => void
}

function LutRow({ testId, title, active, onSelect }: LutRowProps) {
  return (
    <PressableButton
      data-testid={testId}
      aria-pressed={active}
      onClick={onSelect}
      className="relative flex h-[34px] min-w-0 w-full shrink-0 items-center rounded-[8px] border px-2.5 text-left text-[12px]"
      style={{
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        borderColor: active ? 'var(--border-strong)' : 'var(--border-subtle)',
        backgroundColor: active ? 'var(--bg-active)' : 'var(--bg-elevated)',
      }}
    >
      {active ? (
        <motion.span
          layoutId="lut-rail-active"
          className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full"
          style={{ backgroundColor: 'var(--text-primary)' }}
          transition={SPRING_SNAPPY}
        />
      ) : null}
      <span className="truncate">{title}</span>
    </PressableButton>
  )
}
