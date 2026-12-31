import type { CubeLut } from '../engine/cubeParser'

export type LoadedLut = {
  id: string
  title: string
  lut: CubeLut
}

export type DarkroomState = {
  photoUrl: string | null
  photoReady: boolean
  luts: LoadedLut[]
  selectedLutId: string | null
  intensity: number
  error: string | null
}

type Listener = () => void

const listeners = new Set<Listener>()

const INITIAL_STATE: DarkroomState = {
  photoUrl: null,
  photoReady: false,
  luts: [],
  selectedLutId: null,
  intensity: 1,
  error: null,
}

let state: DarkroomState = { ...INITIAL_STATE, luts: [] }

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function getDarkroomState(): DarkroomState {
  return state
}

export function subscribeDarkroomStore(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setPhoto(photoUrl: string): void {
  state = { ...state, photoUrl, photoReady: true, error: null }
  emit()
}

export function setLoadedLuts(luts: LoadedLut[], selectedLutId: string | null): void {
  state = { ...state, luts, selectedLutId, error: null }
  emit()
}

export function selectLut(selectedLutId: string): void {
  if (state.selectedLutId === selectedLutId) {
    return
  }

  state = { ...state, selectedLutId }
  emit()
}

export function setIntensity(intensity: number): void {
  const next = Math.min(1, Math.max(0, intensity))
  if (state.intensity === next) {
    return
  }

  state = { ...state, intensity: next }
  emit()
}

export function setDarkroomError(error: string): void {
  state = { ...state, error }
  emit()
}

export function resetDarkroomStore(): void {
  state = { ...INITIAL_STATE, luts: [] }
  emit()
}

export function getSelectedLut(current: DarkroomState = state): LoadedLut | null {
  if (!current.selectedLutId) {
    return null
  }

  return current.luts.find((entry) => entry.id === current.selectedLutId) ?? null
}
