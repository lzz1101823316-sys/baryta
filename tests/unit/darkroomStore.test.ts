import { afterEach, describe, expect, it } from 'vitest'
import { createIdentityCubeLut } from '../../src/engine/lutSample'
import {
  addImportedLuts,
  getDarkroomState,
  getSelectedLut,
  nudgeIntensity,
  resetDarkroomStore,
  selectAdjacentLut,
  selectLut,
  setLoadedLuts,
  setSplitPos,
  toggleLutStar,
  toggleSplitEnabled,
} from '../../src/store/darkroomStore'
import { getUiState, resetUiStore, toggleZenMode } from '../../src/store/uiStore'

afterEach(() => {
  resetDarkroomStore()
  resetUiStore()
})

describe('darkroom interaction store', () => {
  it('selects Original as a null LUT and cycles through loaded looks', () => {
    const lut = createIdentityCubeLut(2, 'Sample')
    setLoadedLuts(
      [{ id: 'sample', title: 'Sample', lut, starred: false }],
      'sample',
    )

    selectLut(null)
    expect(getSelectedLut()).toBeNull()

    selectAdjacentLut(1)
    expect(getDarkroomState().selectedLutId).toBe('sample')

    selectAdjacentLut(1)
    expect(getDarkroomState().selectedLutId).toBeNull()
  })

  it('stars LUTs, clamps split position, and nudges intensity', () => {
    const lut = createIdentityCubeLut(2, 'Sample')
    setLoadedLuts(
      [{ id: 'sample', title: 'Sample', lut, starred: false }],
      'sample',
    )

    toggleLutStar('sample')
    expect(getDarkroomState().luts[0]?.starred).toBe(true)

    setSplitPos(1.4)
    expect(getDarkroomState().splitPos).toBe(1)

    toggleSplitEnabled()
    expect(getDarkroomState().splitEnabled).toBe(false)

    nudgeIntensity(-0.1)
    expect(getDarkroomState().intensity).toBeCloseTo(0.9)
  })

  it('appends imported LUTs and selects the first new look', () => {
    const lut = createIdentityCubeLut(2, 'Imported')
    addImportedLuts([{ id: 'imported-1', title: 'Imported', lut }])
    expect(getDarkroomState().selectedLutId).toBe('imported-1')
    expect(getDarkroomState().luts).toHaveLength(1)
  })
})

describe('zen mode', () => {
  it('toggles the chrome-hiding zen flag', () => {
    expect(getUiState().zenMode).toBe(false)
    toggleZenMode()
    expect(getUiState().zenMode).toBe(true)
  })
})
