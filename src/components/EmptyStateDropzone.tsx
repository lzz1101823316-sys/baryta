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
        className="empty-state-surface absolute inset-0 z-30 flex items-center justify-center px-10 py-12"
        initial={FADE_SCALE.initial}
        animate={FADE_SCALE.animate}
        exit={FADE_SCALE.exit}
        transition={SPRING_SURFACE}
      >
        <div
          data-testid="empty-state-dropzone"
          className="flex w-[min(520px,100%)] flex-col items-center text-center"
        >
          <span
            className="text-[11px] tracking-[0.18em]"
            style={{ color: 'var(--text-muted)' }}
          >
            BARYTA 暗房
          </span>
          <span
            className="mt-4 text-[22px] tracking-[-0.03em]"
            style={{ color: 'var(--text-primary)' }}
          >
            拖入照片开始调色
          </span>
          <span
            className="mt-3 whitespace-nowrap text-[13px] leading-6"
            style={{ color: 'var(--text-secondary)' }}
          >
            支持 JPEG / PNG / WebP，所有运算仅在本地完成
          </span>
          <PressableButton
            onClick={onOpenPhotoPicker}
            className="mt-7 rounded-sm border px-4 py-1.5 text-[12px]"
            style={{
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            }}
          >
            选择照片
          </PressableButton>
        </div>
      </motion.div>
    )
  },
)
