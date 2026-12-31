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
        className="flex h-9 items-center justify-between border-b px-3 text-[11px] tracking-[0.16em] uppercase"
        style={{
          color: 'var(--text-muted)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span>LUTs</span>
        <label className="flex items-center gap-1.5 normal-case tracking-normal">
          <input
            data-testid="starred-only-filter"
            type="checkbox"
            checked={darkroom.starredOnly}
            onChange={(event) => {
              setStarredOnly(event.target.checked)
            }}
          />
          <span style={{ color: 'var(--text-secondary)' }}>Starred only</span>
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
          className="flex min-h-[88px] flex-col items-center justify-center rounded-sm border border-dashed px-3 text-center"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-canvas)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
          }}
        >
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Drop .cube files
          </p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            or click to batch import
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

        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" data-testid="sample-lut-list">
          <LutRow
            testId="original-lut"
            title="Original (No LUT)"
            active={darkroom.selectedLutId === null}
            onSelect={() => selectLut(null)}
          />

          {visibleLuts.map((entry) => {
            const active = entry.id === darkroom.selectedLutId
            return (
              <div
                key={entry.id}
                className="flex items-stretch gap-1"
              >
                <LutRow
                  testId={`sample-lut-${entry.id}`}
                  title={entry.title}
                  active={active}
                  onSelect={() => selectLut(entry.id)}
                />
                <PressableButton
                  data-testid={`lut-star-${entry.id}`}
                  aria-label={entry.starred ? `Unstar ${entry.title}` : `Star ${entry.title}`}
                  aria-pressed={entry.starred}
                  onClick={() => toggleLutStar(entry.id)}
                  className="w-8 rounded-sm border text-[13px]"
                  style={{
                    color: entry.starred ? 'var(--accent-amber)' : 'var(--text-muted)',
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  {entry.starred ? '★' : '☆'}
                </PressableButton>
              </div>
            )
          })}

          {darkroom.starredOnly && visibleLuts.length === 0 ? (
            <p className="px-1 text-[12px] leading-5" style={{ color: 'var(--text-muted)' }}>
              No starred LUTs yet.
            </p>
          ) : null}
        </div>

        {darkroom.error ? (
          <p data-testid="darkroom-error-rail" className="text-[12px] leading-5" style={{ color: 'var(--status-error)' }}>
            {darkroom.error}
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
      className="relative min-w-0 flex-1 rounded-sm border px-2.5 py-2 text-left text-[12px]"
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
      {title}
    </PressableButton>
  )
}
