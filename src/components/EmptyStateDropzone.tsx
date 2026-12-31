import { forwardRef } from 'react'
import { motion } from 'motion/react'
import { PressableButton } from './Pressable'
import { FADE_SCALE, SPRING_SURFACE } from './motionPresets'

type EmptyStateDropzoneProps = {
  onOpenPhotoPicker: () => void
}

export const EmptyStateDropzone = forwardRef<HTMLDivElement, EmptyStateDropzoneProps>(
  function EmptyStateDropzone({ onOpenPhotoPicker }, ref) {
    return (
      <motion.div
        ref={ref}
        data-testid="empty-state"
        className="empty-state-surface absolute inset-0 z-30 flex items-center justify-center p-8"
        initial={FADE_SCALE.initial}
        animate={FADE_SCALE.animate}
        exit={FADE_SCALE.exit}
        transition={SPRING_SURFACE}
      >
        <PressableButton
          data-testid="empty-state-dropzone"
          onClick={onOpenPhotoPicker}
          className="flex w-[min(420px,100%)] flex-col items-center rounded-sm border border-dashed px-8 py-10 text-center"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'rgba(28, 28, 28, 0.72)',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
          }}
        >
          <span
            className="text-[11px] tracking-[0.22em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Darkroom
          </span>
          <span className="mt-3 text-[18px] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Drop a photograph
          </span>
          <span className="mt-2 max-w-[28ch] text-[12px] leading-5" style={{ color: 'var(--text-secondary)' }}>
            Local preview only. Photographs and LUTs stay on this machine.
          </span>
          <span
            className="mt-5 rounded-sm border px-3 py-1 text-[12px]"
            style={{
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            Open Photo
          </span>
        </PressableButton>
      </motion.div>
    )
  },
)
