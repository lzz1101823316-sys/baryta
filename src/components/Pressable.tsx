import { motion, type HTMLMotionProps } from 'motion/react'
import { PRESS_TAP, PRESS_TRANSITION } from './motionPresets'

type PressableButtonProps = HTMLMotionProps<'button'>

export function PressableButton({
  disabled,
  transition,
  whileTap,
  ...props
}: PressableButtonProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      {...(disabled ? {} : { whileTap: whileTap ?? PRESS_TAP })}
      transition={transition ?? PRESS_TRANSITION}
      {...props}
    />
  )
}
