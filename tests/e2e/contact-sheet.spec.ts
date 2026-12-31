import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const GRID_SCREENSHOT = join(process.cwd(), 'test-results', 'baryta-contact-sheet-grid.png')
const WALKTHROUGH_SCREENSHOT = '/opt/cursor/artifacts/baryta_contact_sheet_grid.png'
const LUT_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/import-look.cube')

type TileStats = {
  width: number
  height: number
  nonBlack: number
  checksum: number
}

async function tileStats(page: Page, key: string): Promise<TileStats> {
  return page.getByTestId(`contact-sheet-canvas-${key}`).evaluate((element) => {
    const source = element as HTMLCanvasElement
    const context = source.getContext('2d')
    if (!context) {
      throw new Error('Unable to read contact sheet tile pixels.')
    }
    const pixels = context.getImageData(0, 0, source.width, source.height).data
    let nonBlack = 0
    let checksum = 0
    for (let index = 0; index < pixels.length; index += 16) {
      const r = pixels[index] ?? 0
      const g = pixels[index + 1] ?? 0
      const b = pixels[index + 2] ?? 0
      checksum = (checksum + r * 3 + g * 5 + b * 7) >>> 0
      if (r + g + b > 12) {
        nonBlack += 1
      }
    }
    return {
      width: source.width,
      height: source.height,
      nonBlack,
      checksum,
    }
  })
}

async function activeWebgl2Count(page: Page): Promise<number> {
  return page.evaluate(() => {
    const tracked = (
      window as Window & {
        __barytaWebgl2Contexts?: WebGL2RenderingContext[]
      }
    ).__barytaWebgl2Contexts
    if (!tracked) {
      throw new Error('WebGL2 context tracker was not installed.')
    }
    return tracked.filter((context) => !context.isContextLost()).length
  })
}

async function expectSingleWebgl2Context(page: Page): Promise<void> {
  await expect.poll(async () => activeWebgl2Count(page)).toBe(1)
}

test('renders a single-context contact sheet, selects a tile, and stars a look', async ({
  page,
}) => {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text())
    }
  })
  page.on('pageerror', (error) => {
    pageErrors.push(error.message)
  })

  await page.addInitScript(() => {
    const contexts: WebGL2RenderingContext[] = []
    const originalGetContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function patchedGetContext(
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      const context = originalGetContext.call(this, type as 'webgl2', options as never)
      if ((type === 'webgl2' || type === 'experimental-webgl2') && context) {
        contexts.push(context as WebGL2RenderingContext)
      }
      return context
    } as typeof HTMLCanvasElement.prototype.getContext

    if (typeof OffscreenCanvas !== 'undefined') {
      const originalOffscreen = OffscreenCanvas.prototype.getContext
      OffscreenCanvas.prototype.getContext = function patchedOffscreenGetContext(
        this: OffscreenCanvas,
        type: string,
        options?: unknown,
      ) {
        const context = originalOffscreen.call(this, type as 'webgl2', options as never)
        if ((type === 'webgl2' || type === 'experimental-webgl2') && context) {
          contexts.push(context as WebGL2RenderingContext)
        }
        return context
      } as typeof OffscreenCanvas.prototype.getContext
    }

    ;(
      window as Window & {
        __barytaWebgl2Contexts?: WebGL2RenderingContext[]
      }
    ).__barytaWebgl2Contexts = contexts
  })

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expectSingleWebgl2Context(page)

  await page.getByTestId('view-mode-grid').click()
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveAttribute('data-grid-size', '2')
  await expect(page.getByTestId('webgl-canvas')).toHaveCount(0)
  await expectSingleWebgl2Context(page)

  await expect
    .poll(async () => (await tileStats(page, 'original')).nonBlack, { timeout: 4000 })
    .toBeGreaterThan(50)

  const original = await tileStats(page, 'original')
  const chrome = await tileStats(page, 'classic-chrome')
  const cinema = await tileStats(page, 'cinema-warm')
  const mono = await tileStats(page, 'baryta-mono')

  expect(original.width).toBeGreaterThan(0)
  expect(chrome.nonBlack).toBeGreaterThan(50)
  expect(cinema.nonBlack).toBeGreaterThan(50)
  expect(mono.nonBlack).toBeGreaterThan(50)
  expect(new Set([original.checksum, chrome.checksum, cinema.checksum, mono.checksum]).size).toBe(4)
  await expectSingleWebgl2Context(page)

  mkdirSync(dirname(GRID_SCREENSHOT), { recursive: true })
  mkdirSync(dirname(WALKTHROUGH_SCREENSHOT), { recursive: true })
  await page.screenshot({ path: GRID_SCREENSHOT, fullPage: false })
  await page.screenshot({ path: WALKTHROUGH_SCREENSHOT, fullPage: false })

  await page.getByTestId('contact-sheet-select-cinema-warm').click()
  await expect(page.getByTestId('contact-sheet-tile-cinema-warm')).toHaveAttribute(
    'data-active',
    'true',
  )
  await expect(page.getByTestId('sample-lut-cinema-warm')).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(async () => (await tileStats(page, 'classic-chrome')).checksum)
    .toBe(chrome.checksum)
  await expectSingleWebgl2Context(page)

  await page.getByTestId('contact-sheet-star-cinema-warm').click()
  await expect(page.getByTestId('contact-sheet-star-cinema-warm')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByTestId('lut-star-cinema-warm')).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(async () => (await tileStats(page, 'cinema-warm')).checksum)
    .toBe(cinema.checksum)
  await expectSingleWebgl2Context(page)

  await page.getByTestId('blind-compare-toggle').click()
  await expect(page.getByTestId('contact-sheet-title-cinema-warm')).toHaveText('Look')
  await page.getByTestId('blind-compare-reveal').click()
  await expect(page.getByTestId('contact-sheet-title-cinema-warm')).toHaveText('Cinema Warm')
  await page.getByTestId('blind-compare-toggle').click()

  await page.getByTestId('lut-file-input').setInputFiles(LUT_FIXTURE)
  await expect(page.getByTestId('sample-lut-imported-1-import-look')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-page')).toHaveText('2/2')
  await page.getByTestId('contact-sheet-prev').click()
  await expect(page.getByTestId('contact-sheet-page')).toHaveText('1/2')
  await page.getByTestId('contact-sheet-next').click()
  await expect(page.getByTestId('contact-sheet-canvas-original')).toHaveCount(0)
  await expect(page.getByTestId('contact-sheet-canvas-imported-1-import-look')).toBeVisible()
  await expect
    .poll(async () => (await tileStats(page, 'imported-1-import-look')).nonBlack)
    .toBeGreaterThan(50)
  await expectSingleWebgl2Context(page)

  await page.getByTestId('grid-size-3').click()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveAttribute('data-grid-size', '3')
  await expect(page.getByTestId('contact-sheet-canvas-original')).toBeVisible()
  await expect
    .poll(async () => (await tileStats(page, 'original')).nonBlack, { timeout: 4000 })
    .toBeGreaterThan(50)
  const grid3Original = await tileStats(page, 'original')
  const grid3Chrome = await tileStats(page, 'classic-chrome')
  const grid3Cinema = await tileStats(page, 'cinema-warm')
  expect(grid3Chrome.nonBlack).toBeGreaterThan(50)
  expect(grid3Cinema.nonBlack).toBeGreaterThan(50)
  expect(
    new Set([grid3Original.checksum, grid3Chrome.checksum, grid3Cinema.checksum]).size,
  ).toBe(3)
  await expectSingleWebgl2Context(page)

  await page.getByTestId('contact-sheet-select-baryta-mono').dblclick()
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('sample-lut-baryta-mono')).toHaveAttribute('aria-pressed', 'true')
  await expectSingleWebgl2Context(page)

  await page.keyboard.press('g')
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
  await expectSingleWebgl2Context(page)

  await page.getByTestId('contact-sheet-open-split').click()
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expectSingleWebgl2Context(page)

  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
})
