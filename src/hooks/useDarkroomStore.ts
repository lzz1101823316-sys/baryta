import { useSyncExternalStore } from 'react'
import {
  getDarkroomState,
  subscribeDarkroomStore,
  type DarkroomState,
} from '../store/darkroomStore'

export function useDarkroomStore(): DarkroomState {
  return useSyncExternalStore(subscribeDarkroomStore, getDarkroomState, getDarkroomState)
}
