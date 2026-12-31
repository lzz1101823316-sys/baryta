/** Achromatic darkroom tokens. Every gray satisfies R = G = B. */
export const DARKROOM_TOKENS = {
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
} as const

export const ACHROMATIC_TOKEN_KEYS = [
  'bgCanvas',
  'bgPanel',
  'bgElevated',
  'bgActive',
  'borderSubtle',
  'borderStrong',
  'textPrimary',
  'textSecondary',
  'textMuted',
] as const

export type DarkroomTokenName = keyof typeof DARKROOM_TOKENS

const HEX_COLOR = /^#([0-9a-fA-F]{6})$/

export function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const match = HEX_COLOR.exec(hex)
  if (!match?.[1]) {
    throw new Error(`Invalid hex color: ${hex}`)
  }

  const value = match[1]
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  }
}

export function isAchromaticHex(hex: string): boolean {
  const { r, g, b } = parseHexRgb(hex)
  return r === g && g === b
}

export function serializeDesignTokens(): string {
  return [
    `--bg-canvas: ${DARKROOM_TOKENS.bgCanvas};`,
    `--bg-panel: ${DARKROOM_TOKENS.bgPanel};`,
    `--bg-elevated: ${DARKROOM_TOKENS.bgElevated};`,
    `--bg-active: ${DARKROOM_TOKENS.bgActive};`,
    `--border-subtle: ${DARKROOM_TOKENS.borderSubtle};`,
    `--border-strong: ${DARKROOM_TOKENS.borderStrong};`,
    `--text-primary: ${DARKROOM_TOKENS.textPrimary};`,
    `--text-secondary: ${DARKROOM_TOKENS.textSecondary};`,
    `--text-muted: ${DARKROOM_TOKENS.textMuted};`,
    `--accent-amber: ${DARKROOM_TOKENS.accentAmber};`,
    `--status-error: ${DARKROOM_TOKENS.statusError};`,
  ].join('\n')
}
