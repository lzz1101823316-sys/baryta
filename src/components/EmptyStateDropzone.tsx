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
          className="flex w-[min(640px,100%)] flex-col items-center text-center"
        >
          <h1
            className="heading text-[22px] leading-[1.35]"
            style={{ color: 'var(--text-primary)' }}
          >
            拖入照片开始调色
          </h1>
          <p
            className="mt-3 whitespace-nowrap text-[13px] leading-[1.55]"
            style={{ color: 'var(--text-secondary)' }}
          >
            支持 JPEG、PNG、WebP 与本地 .cube 预设，所有运算仅在本地完成。
          </p>
          <PressableButton
            onClick={onOpenPhotoPicker}
            className="btn-primary mt-7 px-4 py-1.5 text-[12px] font-medium"
          >
            选择照片
          </PressableButton>
        </div>
      </motion.div>
    )
  },
)
