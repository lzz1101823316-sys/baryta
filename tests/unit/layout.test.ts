import { describe, expect, it } from 'vitest'
import { DARKROOM_LAYOUT } from '../../src/engine/layout'
import { getUiState, resetUiStore, setViewMode } from '../../src/store/uiStore'

describe('darkroom layout metrics', () => {
  it('locks the 4-zone shell to the specified pixel sizes', () => {
    expect(DARKROOM_LAYOUT.toolbarHeightPx).toBe(44)
    expect(DARKROOM_LAYOUT.lutRailWidthPx).toBe(220)
    expect(DARKROOM_LAYOUT.paletteStripHeightPx).toBe(52)
    expect(DARKROOM_LAYOUT.canvasBreathingRoomPx).toBeGreaterThanOrEqual(32)
  })
})

describe('ui store', () => {
  it('defaults to single view with export gated on a loaded photo', () => {
    resetUiStore()
    expect(getUiState()).toEqual({
      viewMode: 'single',
      photoLoaded: false,
      paletteReady: false,
      zenMode: false,
      gridSize: 2,
      blindCompare: false,
      exportOpen: false,
    })

    setViewMode('grid')
    expect(getUiState().viewMode).toBe('grid')
    resetUiStore()
  })
})
