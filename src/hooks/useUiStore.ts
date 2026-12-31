import { useSyncExternalStore } from 'react'
import { getUiState, subscribeUiStore, type UiState } from '../store/uiStore'

export function useUiStore(): UiState {
  return useSyncExternalStore(subscribeUiStore, getUiState, getUiState)
}
