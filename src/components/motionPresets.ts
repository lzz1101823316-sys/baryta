export const PRESS_EASE = [0.23, 1, 0.32, 1] as const

export const PRESS_TRANSITION = {
  duration: 0.16,
  ease: PRESS_EASE,
} as const

export const PRESS_TAP = { scale: 0.97 } as const

export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 520,
  damping: 38,
  mass: 0.7,
} as const

export const SPRING_SURFACE = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.85,
} as const

export const FADE_SCALE = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
} as const
