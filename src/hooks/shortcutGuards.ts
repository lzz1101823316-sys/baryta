export function hasModifierKey(event: KeyboardEvent): boolean {
  return event.metaKey || event.ctrlKey || event.altKey
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const tagName = target.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT'
}

export function shouldIgnoreShortcut(event: KeyboardEvent): boolean {
  return hasModifierKey(event) || isTypingTarget(event.target)
}

export function subscribeGuardedKeyDown(
  handler: (event: KeyboardEvent) => void,
): () => void {
  function onKeyDown(event: KeyboardEvent): void {
    if (shouldIgnoreShortcut(event)) {
      return
    }
    handler(event)
  }

  window.addEventListener('keydown', onKeyDown)
  return () => {
    window.removeEventListener('keydown', onKeyDown)
  }
}
