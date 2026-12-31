type IconProps = {
  size?: number
  className?: string
}

function iconBox(size: number, className?: string) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true as const,
    className: className ?? 'shrink-0',
  }
}

export function StarIcon({
  filled = false,
  size = 16,
  className,
}: IconProps & { filled?: boolean }) {
  return (
    <svg {...iconBox(size, className)}>
      <path
        d="M8 1.85 9.7 5.4l3.9.48-2.9 2.68.78 3.86L8 10.62l-3.48 1.8.78-3.86-2.9-2.68 3.9-.48L8 1.85Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill={filled ? 'currentColor' : 'none'}
      />
    </svg>
  )
}

export function PhotoIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...iconBox(size, className)}>
      <rect
        x="2.25"
        y="3.25"
        width="11.5"
        height="9.5"
        rx="1.25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="5.6" cy="6.4" r="1.05" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.4 11.1 6.15 8.4l2.05 1.9 1.7-1.55 2.7 2.35"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ExportIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...iconBox(size, className)}>
      <path
        d="M8 10.4V3.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5.35 5.55 8 2.9l2.65 2.65"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.25 9.4v2.35c0 .69.56 1.25 1.25 1.25h7c.69 0 1.25-.56 1.25-1.25V9.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CubeIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...iconBox(size, className)}>
      <path
        d="M8 2.2 13.1 5v6L8 13.8 2.9 11V5L8 2.2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 13.8V8.05M8 8.05 2.9 5M8 8.05 13.1 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CopyIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...iconBox(size, className)}>
      <rect
        x="5.25"
        y="5.25"
        width="7.5"
        height="7.5"
        rx="1.15"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M10.5 5.25V4.4c0-.69-.56-1.25-1.25-1.25H4.4c-.69 0-1.25.56-1.25 1.25v4.85c0 .69.56 1.25 1.25 1.25h.85"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
