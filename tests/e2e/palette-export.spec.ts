import { mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test, type Page, type Request } from '@playwright/test'

const SCREENSHOT_PATH = join(process.cwd(), 'test-results', 'baryta-palette-and-export-modal.png')
const WALKTHROUGH_SCREENSHOT = '/opt/cursor/artifacts/baryta_palette_and_export_modal.png'
const HEX = /^#[0-9A-F]{6}$/

async function paletteHexes(page: Page): Promise<string[]> {
  const hexes: string[] = []
  for (let index = 0; index < 5; index += 1) {
    const swatch = page.getByTestId(`palette-swatch-${index}`)
    await expect(swatch).toBeVisible()
    const hex = await swatch.getAttribute('data-hex')
    hexes.push(hex ?? '')
  }
  return hexes
}

function isLocalRequest(request: Request): boolean {
  const url = request.url()
  if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('about:')) {
    return true
  }

  try {
    const parsed = new URL(url)
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost'
  } catch {
    return false
  }
}

test.use({
  permissions: ['clipboard-read', 'clipboard-write'],
})

test('extracts a graded palette, copies hex, and exports locally', async ({ page }) => {
  test.setTimeout(60_000)
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const outboundRequests: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text())
    }
  })
  page.on('pageerror', (error) => {
    pageErrors.push(error.message)
  })
  page.on('request', (request) => {
    if (!isLocalRequest(request)) {
      outboundRequests.push(`${request.method()} ${request.url()}`)
    }
  })

  await page.route('**/*', async (route) => {
    const request = route.request()
    if (!isLocalRequest(request)) {
      outboundRequests.push(`${request.method()} ${request.url()}`)
      await route.abort()
      return
    }
    await route.continue()
  })

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('palette-swatch-0')).toBeVisible({ timeout: 4000 })

  const initialHexes = await paletteHexes(page)
  expect(initialHexes).toHaveLength(5)
  for (const hex of initialHexes) {
    expect(hex).toMatch(HEX)
  }

  await page.getByTestId('sample-lut-baryta-mono').click()
  await expect
    .poll(async () => (await paletteHexes(page)).join(','))
    .not.toBe(initialHexes.join(','))

  const monoHexes = await paletteHexes(page)
  for (const hex of monoHexes) {
    expect(hex).toMatch(HEX)
  }

  await page.getByTestId('palette-swatch-0').click()
  await expect(page.getByTestId('palette-hex-0')).toHaveText('Copied')

  await page.getByTestId('export-button').click()
  await expect(page.getByTestId('export-modal')).toBeVisible()
  await expect(page.getByTestId('export-preview-image')).toBeVisible({ timeout: 8000 })
  await expect(page.getByTestId('export-exif-line')).toHaveText('No EXIF metadata')

  await page.getByTestId('export-mode-card').click()
  await expect(page.getByTestId('export-preview-image')).toHaveAttribute(
    'data-preview-mode',
    'card',
    { timeout: 8000 },
  )
  await expect(page.getByTestId('export-preview-image')).toHaveAttribute(
    'alt',
    'Gallery card preview',
  )
  await expect(page.getByTestId('export-frame-paper')).toBeVisible()
  await page.getByTestId('export-frame-paper').click()
  await expect(page.getByTestId('export-preview-image')).toHaveAttribute(
    'data-preview-frame',
    'paper',
    { timeout: 8000 },
  )
  await expect(page.getByTestId('export-download-button')).toHaveText('Download')

  mkdirSync(dirname(SCREENSHOT_PATH), { recursive: true })
  mkdirSync(dirname(WALKTHROUGH_SCREENSHOT), { recursive: true })
  await page.screenshot({ path: SCREENSHOT_PATH, fullPage: false })
  await page.screenshot({ path: WALKTHROUGH_SCREENSHOT, fullPage: false })

  await page.getByTestId('export-mode-photo').click()
  await expect(page.getByTestId('export-preview-image')).toHaveAttribute(
    'data-preview-mode',
    'photo',
    { timeout: 8000 },
  )
  await expect(page.getByTestId('export-preview-image')).toHaveAttribute(
    'alt',
    'Graded photo preview',
  )

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('export-download-button').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^baryta-graded\.(png|jpg)$/)
  const downloadPath = await download.path()
  expect(downloadPath).toBeTruthy()
  if (!downloadPath) {
    throw new Error('Playwright did not persist the exported photograph.')
  }
  expect(statSync(downloadPath).size).toBeGreaterThan(0)

  await page.getByTestId('export-modal-close').click()
  await expect(page.getByTestId('export-modal')).toHaveCount(0)

  await page.keyboard.press('g')
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
  await expect(page.getByTestId('palette-swatch-0')).toBeVisible()
  const gridHexes = await paletteHexes(page)
  for (const hex of gridHexes) {
    expect(hex).toMatch(HEX)
  }

  expect(outboundRequests, outboundRequests.join('\n')).toEqual([])
  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
})
