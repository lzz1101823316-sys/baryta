import { AnimatePresence, motion } from 'motion/react'
import { FADE_SCALE, SPRING_SNAPPY } from './motionPresets'

type CopyToastProps = {
  message: string | null
}

export function CopyToast({ message }: CopyToastProps) {
  return (
    <div className="pointer-events-none fixed right-4 bottom-[64px] z-50">
      <AnimatePresence>
        {message ? (
          <motion.div
            key={message}
            data-testid="copy-toast"
            initial={FADE_SCALE.initial}
            animate={FADE_SCALE.animate}
            exit={FADE_SCALE.exit}
            transition={SPRING_SNAPPY}
            className="rounded-[14px] border px-3 py-1.5 text-[12px]"
            style={{
              transformOrigin: 'bottom right',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
              backgroundColor: 'rgba(28, 28, 28, 0.92)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
            }}
          >
            {message}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
