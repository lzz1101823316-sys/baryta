import { describe, expect, it, vi } from 'vitest'
import { hasModifierKey, shouldIgnoreShortcut } from '../../src/hooks/shortcutGuards'

vi.stubGlobal(
  'HTMLElement',
  class FakeHTMLElement {},
)

function keyboardEvent(
  init: Partial<KeyboardEvent> & { target?: EventTarget | null },
): KeyboardEvent {
  return {
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    target: null,
    ...init,
  } as KeyboardEvent
}

describe('shortcut guards', () => {
  it('ignores shortcuts that include meta, ctrl, or alt', () => {
    expect(hasModifierKey(keyboardEvent({ metaKey: true }))).toBe(true)
    expect(hasModifierKey(keyboardEvent({ ctrlKey: true }))).toBe(true)
    expect(hasModifierKey(keyboardEvent({ altKey: true }))).toBe(true)
    expect(hasModifierKey(keyboardEvent({}))).toBe(false)

    expect(shouldIgnoreShortcut(keyboardEvent({ metaKey: true }))).toBe(true)
    expect(shouldIgnoreShortcut(keyboardEvent({ ctrlKey: true }))).toBe(true)
    expect(shouldIgnoreShortcut(keyboardEvent({ altKey: true }))).toBe(true)
    expect(shouldIgnoreShortcut(keyboardEvent({}))).toBe(false)
  })
})
