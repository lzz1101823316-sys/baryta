import { useEffect } from 'react'
import { setViewMode } from '../store/uiStore'

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (event.key === '1') {
        setViewMode('single')
      } else if (event.key === '2') {
        setViewMode('grid')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])
}
