/** Pixel metrics for the zero-scroll 4-zone darkroom shell. */
export const DARKROOM_LAYOUT = {
  toolbarHeightPx: 44,
  lutRailWidthPx: 220,
  paletteStripHeightPx: 52,
  canvasBreathingRoomPx: 32,
} as const

export type ViewMode = 'single' | 'grid'
