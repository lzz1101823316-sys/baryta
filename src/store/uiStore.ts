import type { ViewMode } from '../engine/layout'

export type UiState = {
  viewMode: ViewMode
  photoLoaded: boolean
  paletteReady: boolean
  zenMode: boolean
}

type Listener = () => void

const listeners = new Set<Listener>()

let state: UiState = {
  viewMode: 'single',
  photoLoaded: false,
  paletteReady: false,
  zenMode: false,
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

export function resetUiStore(): void {
  state = {
    viewMode: 'single',
    photoLoaded: false,
    paletteReady: false,
    zenMode: false,
  }
  emit()
}
