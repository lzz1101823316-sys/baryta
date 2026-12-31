import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ENGINE_DIR = join(process.cwd(), 'src/engine')
const SRC_DIR = join(process.cwd(), 'src')
const FORBIDDEN_ENGINE_IMPORT = /from\s+['"]react(?:-dom)?(?:\/[^'"]*)?['"]/
const BANNED_TAILWIND_GRAY = /\b(?:slate|zinc|gray|blue|sky|indigo|cyan)-/

function collectFiles(dir: string, extensions: string[]): string[] {
  const entries = readdirSync(dir)
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      files.push(...collectFiles(fullPath, extensions))
      continue
    }

    if (extensions.some((extension) => entry.endsWith(extension))) {
      files.push(fullPath)
    }
  }

  return files
}

describe('engine and visual invariants', () => {
  it('keeps src/engine free of React imports', () => {
    const files = collectFiles(ENGINE_DIR, ['.ts', '.tsx'])
    expect(files.length).toBeGreaterThan(0)

    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(FORBIDDEN_ENGINE_IMPORT)
    }
  })

  it('bans Tailwind slate and zinc utilities in application source', () => {
    const files = collectFiles(SRC_DIR, ['.ts', '.tsx', '.css'])
    expect(files.length).toBeGreaterThan(0)

    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(BANNED_TAILWIND_GRAY)
    }
  })
})
