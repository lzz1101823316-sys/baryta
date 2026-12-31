import type { CubeLut } from '../engine/cubeParser'

export type LoadedLut = {
  id: string
  title: string
  lut: CubeLut
  starred: boolean
}

export type DarkroomState = {
  photoUrl: string | null
  photoReady: boolean
  photoIsObjectUrl: boolean
  photoBlob: Blob | null
  photoFileName: string | null
  luts: LoadedLut[]
  selectedLutId: string | null
  intensity: number
  splitEnabled: boolean
  splitPos: number
  showOriginal: boolean
  starredOnly: boolean
  error: string | null
}

type Listener = () => void

const listeners = new Set<Listener>()

const INITIAL_STATE: DarkroomState = {
  photoUrl: null,
  photoReady: false,
  photoIsObjectUrl: false,
  photoBlob: null,
  photoFileName: null,
  luts: [],
  selectedLutId: null,
  intensity: 1,
  splitEnabled: true,
  splitPos: 0.5,
  showOriginal: false,
  starredOnly: false,
  error: null,
}

let state: DarkroomState = { ...INITIAL_STATE, luts: [] }
let importedLutSerial = 0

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

export function setPhoto(
  photoUrl: string,
  photoIsObjectUrl = false,
  photoBlob: Blob | null = null,
  photoFileName: string | null = null,
): void {
  revokePhotoObjectUrl(state)
  state = {
    ...state,
    photoUrl,
    photoReady: true,
    photoIsObjectUrl,
    photoBlob,
    photoFileName,
    error: null,
  }
  emit()
}

export function setLoadedLuts(luts: LoadedLut[], selectedLutId: string | null): void {
  state = { ...state, luts, selectedLutId, error: null }
  emit()
}

export function addImportedLuts(entries: Array<Omit<LoadedLut, 'starred'>>): void {
  if (entries.length === 0) {
    return
  }

  const imported = entries.map((entry) => ({ ...entry, starred: false }))
  const firstImported = imported[0]
  state = {
    ...state,
    luts: [...state.luts, ...imported],
    selectedLutId: firstImported?.id ?? state.selectedLutId,
    error: null,
  }
  emit()
}

export function nextImportedLutId(fileName: string): string {
  importedLutSerial += 1
  const slug = fileName.replace(/\.cube$/i, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `imported-${importedLutSerial}-${slug || 'lut'}`
}

export function selectLut(selectedLutId: string | null): void {
  if (state.selectedLutId === selectedLutId) {
    return
  }

  state = { ...state, selectedLutId }
  emit()
}

export function selectAdjacentLut(direction: -1 | 1): void {
  const ids: Array<string | null> = [null, ...state.luts.map((entry) => entry.id)]
  const currentIndex = ids.indexOf(state.selectedLutId)
  const start = currentIndex === -1 ? 0 : currentIndex
  const nextIndex = (start + direction + ids.length) % ids.length
  const nextId = ids[nextIndex] ?? null
  selectLut(nextId)
}

export function toggleLutStar(lutId: string): void {
  state = {
    ...state,
    luts: state.luts.map((entry) =>
      entry.id === lutId ? { ...entry, starred: !entry.starred } : entry,
    ),
  }
  emit()
}

export function setStarredOnly(starredOnly: boolean): void {
  if (state.starredOnly === starredOnly) {
    return
  }

  state = { ...state, starredOnly }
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

export function nudgeIntensity(delta: number): void {
  setIntensity(state.intensity + delta)
}

export function setSplitEnabled(splitEnabled: boolean): void {
  if (state.splitEnabled === splitEnabled) {
    return
  }

  state = { ...state, splitEnabled }
  emit()
}

export function toggleSplitEnabled(): void {
  setSplitEnabled(!state.splitEnabled)
}

export function setSplitPos(splitPos: number): void {
  const next = Math.min(1, Math.max(0, splitPos))
  if (state.splitPos === next) {
    return
  }

  state = { ...state, splitPos: next }
  emit()
}

export function setShowOriginal(showOriginal: boolean): void {
  if (state.showOriginal === showOriginal) {
    return
  }

  state = { ...state, showOriginal }
  emit()
}

export function setDarkroomError(error: string): void {
  state = { ...state, error }
  emit()
}

export function clearDarkroomError(): void {
  if (state.error === null) {
    return
  }

  state = { ...state, error: null }
  emit()
}

export function resetDarkroomStore(): void {
  revokePhotoObjectUrl(state)
  importedLutSerial = 0
  state = { ...INITIAL_STATE, luts: [] }
  emit()
}

export function getSelectedLut(current: DarkroomState = state): LoadedLut | null {
  if (!current.selectedLutId) {
    return null
  }

  return current.luts.find((entry) => entry.id === current.selectedLutId) ?? null
}

export function getVisibleLuts(current: DarkroomState = state): LoadedLut[] {
  if (!current.starredOnly) {
    return current.luts
  }

  return current.luts.filter((entry) => entry.starred)
}

function revokePhotoObjectUrl(current: DarkroomState): void {
  if (current.photoIsObjectUrl && current.photoUrl) {
    URL.revokeObjectURL(current.photoUrl)
  }
}
