import { useEffect } from 'react'
import { DarkroomShell } from './components/DarkroomShell'
import { shouldIgnoreShortcut } from './hooks/shortcutGuards'
import { selectAdjacentLut } from './store/darkroomStore'
import { getUiState, setExportOpen, setViewMode, toggleViewMode, toggleZenMode } from './store/uiStore'

export default function App() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (shouldIgnoreShortcut(event)) {
        return
      }

      if (event.key === '1') {
        setViewMode('single')
        return
      }

      if (event.key === '2') {
        setViewMode('grid')
        return
      }

      if (event.key === 'g' || event.key === 'G') {
        toggleViewMode()
        return
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()
        selectAdjacentLut(-1)
        return
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()
        selectAdjacentLut(1)
        return
      }

      if (event.key === 'e' || event.key === 'E') {
        if (getUiState().photoLoaded) {
          setExportOpen(true)
        }
        return
      }

      if (event.key === 'Tab') {
        event.preventDefault()
        toggleZenMode()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return <DarkroomShell />
}
