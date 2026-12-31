import { describe, expect, it } from 'vitest'
import {
  ACHROMATIC_TOKEN_KEYS,
  DARKROOM_TOKENS,
  isAchromaticHex,
  parseHexRgb,
  serializeDesignTokens,
} from '../../src/engine/tokens'

describe('darkroom design tokens', () => {
  it('keeps every gray token strictly achromatic (R = G = B)', () => {
    for (const key of ACHROMATIC_TOKEN_KEYS) {
      const hex = DARKROOM_TOKENS[key]
      const { r, g, b } = parseHexRgb(hex)
      expect(r, `${key} red`).toBe(g)
      expect(g, `${key} green`).toBe(b)
      expect(isAchromaticHex(hex)).toBe(true)
    }
  })

  it('matches the specified token hex values', () => {
    expect(DARKROOM_TOKENS).toEqual({
      bgCanvas: '#141414',
      bgPanel: '#1c1c1c',
      bgElevated: '#262626',
      bgActive: '#333333',
      borderSubtle: '#2a2a2a',
      borderStrong: '#3d3d3d',
      textPrimary: '#e6e6e6',
      textSecondary: '#8c8c8c',
      textMuted: '#595959',
      accentAmber: '#d98a3c',
      statusError: '#c95a5a',
    })
  })

  it('serializes CSS custom properties for clipboard export', () => {
    const serialized = serializeDesignTokens()
    expect(serialized).toContain('--bg-canvas: #141414;')
    expect(serialized).toContain('--accent-amber: #d98a3c;')
    expect(serialized.split('\n')).toHaveLength(11)
  })
})
