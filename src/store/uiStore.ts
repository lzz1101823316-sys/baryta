import type { ContactSheetGridSize } from '../engine/contactSheet'
import type { ViewMode } from '../engine/layout'

export type UiState = {
  viewMode: ViewMode
  photoLoaded: boolean
  paletteReady: boolean
  zenMode: boolean
  gridSize: ContactSheetGridSize
  blindCompare: boolean
  exportOpen: boolean
}

type Listener = () => void

const listeners = new Set<Listener>()

let state: UiState = {
  viewMode: 'single',
  photoLoaded: false,
  paletteReady: false,
  zenMode: false,
  gridSize: 2,
  blindCompare: false,
  exportOpen: false,
}

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function getUiState(): UiState {
  return state
}

export function subscribeUiStore(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setViewMode(viewMode: ViewMode): void {
  if (state.viewMode === viewMode) {
    return
  }

  state = { ...state, viewMode }
  emit()
}

export function setPhotoLoaded(photoLoaded: boolean): void {
  if (state.photoLoaded === photoLoaded) {
    return
  }

  state = { ...state, photoLoaded }
  emit()
}

export function setPaletteReady(paletteReady: boolean): void {
  if (state.paletteReady === paletteReady) {
    return
  }

  state = { ...state, paletteReady }
  emit()
}

export function setExportOpen(exportOpen: boolean): void {
  if (state.exportOpen === exportOpen) {
    return
  }

  state = { ...state, exportOpen }
  emit()
}

export function toggleExportOpen(): void {
  setExportOpen(!state.exportOpen)
}

export function setZenMode(zenMode: boolean): void {
  if (state.zenMode === zenMode) {
    return
  }

  state = { ...state, zenMode }
  emit()
}

export function toggleZenMode(): void {
  setZenMode(!state.zenMode)
}

export function setGridSize(gridSize: ContactSheetGridSize): void {
  if (state.gridSize === gridSize) {
    return
  }

  state = { ...state, gridSize }
  emit()
}

export function setBlindCompare(blindCompare: boolean): void {
  if (state.blindCompare === blindCompare) {
    return
  }

  state = { ...state, blindCompare }
  emit()
}

export function toggleBlindCompare(): void {
  setBlindCompare(!state.blindCompare)
}

export function toggleViewMode(): void {
  setViewMode(state.viewMode === 'grid' ? 'single' : 'grid')
}

export function resetUiStore(): void {
  state = {
    viewMode: 'single',
    photoLoaded: false,
    paletteReady: false,
    zenMode: false,
    gridSize: 2,
    blindCompare: false,
    exportOpen: false,
  }
  emit()
}
