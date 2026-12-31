import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.cwd()
const SCAN_ROOTS = ['src', 'index.html', 'public/favicon.svg']
const SCAN_EXTENSIONS = new Set(['.ts', '.tsx', '.css', '.html', '.svg'])

const BANNED_TAILWIND =
  /\b(?:slate|zinc|gray|blue|sky|indigo|cyan|teal|violet|purple|fuchsia|rose|pink)-/
const REMOTE_URL = /https?:\/\/(?!www\.w3\.org\/)[^\s"'`]+/i
const HEX_COLOR = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g
const RGB_COLOR =
  /rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*[0-9.]+\s*)?\)/g
const WEBGL_CONTEXT = /getContext\(\s*['"](?:experimental-)?webgl2?['"]/i
const UNPACK_FLIP = /UNPACK_FLIP_Y_WEBGL/
const ALLOWED_CHROMATIC = new Set(['d98a3c', 'c95a5a'])

function collectFiles(entryPath) {
  const stats = statSync(entryPath)
  if (stats.isFile()) {
    return [entryPath]
  }

  const files = []
  for (const entry of readdirSync(entryPath)) {
    files.push(...collectFiles(join(entryPath, entry)))
  }
  return files
}

function expandHex(hex) {
  const raw = hex.slice(1).toLowerCase()
  if (raw.length === 3) {
    return raw
      .split('')
      .map((char) => `${char}${char}`)
      .join('')
  }
  return raw.slice(0, 6)
}

function isAllowedColor(r, g, b, hex) {
  if (r === g && g === b) {
    return true
  }
  return Boolean(hex && ALLOWED_CHROMATIC.has(hex))
}

export function scanSource(file, source) {
  const findings = []
  const relativePath = relative(ROOT, file).replaceAll('\\', '/')

  if (BANNED_TAILWIND.test(source)) {
    findings.push(
      `${relativePath}: banned Tailwind slate/zinc/gray or blue-tinted palette. Use the CSS variables in src/index.css.`,
    )
  }

  if (REMOTE_URL.test(source)) {
    findings.push(
      `${relativePath}: remote URL found. Keep assets and requests on the local origin.`,
    )
  }

  for (const match of source.matchAll(HEX_COLOR)) {
    const hex = expandHex(match[0])
    const r = Number.parseInt(hex.slice(0, 2), 16)
    const g = Number.parseInt(hex.slice(2, 4), 16)
    const b = Number.parseInt(hex.slice(4, 6), 16)
    if (!isAllowedColor(r, g, b, hex)) {
      findings.push(
        `${relativePath}: chromatic or blue-tinted color ${match[0]}. Use an achromatic gray or --accent-amber / --status-error.`,
      )
    }
  }

  for (const match of source.matchAll(RGB_COLOR)) {
    const r = Number(match[1])
    const g = Number(match[2])
    const b = Number(match[3])
    if (!isAllowedColor(r, g, b)) {
      findings.push(
        `${relativePath}: chromatic or blue-tinted color ${match[0]}. Use an achromatic gray or --accent-amber / --status-error.`,
      )
    }
  }

  if (WEBGL_CONTEXT.test(source) && relativePath !== 'src/engine/webglRenderer.ts') {
    findings.push(
      `${relativePath}: WebGL context created outside LutWebGLRenderer. Use src/engine/webglRenderer.ts.`,
    )
  }

  if (UNPACK_FLIP.test(source) && relativePath !== 'src/engine/webglRenderer.ts') {
    findings.push(
      `${relativePath}: UNPACK_FLIP_Y_WEBGL used outside src/engine/webglRenderer.ts.`,
    )
  }

  return findings
}

export function scanRepo(root = ROOT) {
  const findings = []
  for (const scanRoot of SCAN_ROOTS) {
    const absolute = join(root, scanRoot)
    for (const file of collectFiles(absolute)) {
      const extension = file.slice(file.lastIndexOf('.'))
      if (!SCAN_EXTENSIONS.has(extension) && !file.endsWith('index.html') && !file.endsWith('favicon.svg')) {
        continue
      }
      findings.push(...scanSource(file, readFileSync(file, 'utf8')))
    }
  }
  return findings
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]

if (invokedDirectly) {
  const findings = scanRepo()
  if (findings.length > 0) {
    console.error(findings.join('\n'))
    process.exit(1)
  }
}
