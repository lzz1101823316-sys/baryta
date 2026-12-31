import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'

const PORTRAIT_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/portrait-photo.png')
const SPLIT_SCREENSHOT = '/opt/cursor/artifacts/portrait_split_fixed.png'
const GRID_SCREENSHOT = '/opt/cursor/artifacts/portrait_grid_fixed.png'
const RATIO_TOLERANCE = 0.03
const PORTRAIT_RATIO = 600 / 900

async function renderedRatio(locator: Locator): Promise<number> {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  if (!box || box.height <= 0) {
    throw new Error('Element was not measurable.')
  }
  return box.width / box.height
}

async function expectAspectRatio(locator: Locator, expected: number): Promise<void> {
  await expect
    .poll(async () => Math.abs((await renderedRatio(locator)) - expected))
    .toBeLessThan(RATIO_TOLERANCE)
}

async function canvasBackingRatio(page: Page, testId: string): Promise<number> {
  return page.getByTestId(testId).evaluate((element) => {
    const canvas = element as HTMLCanvasElement
    if (canvas.height <= 0) {
      throw new Error('Canvas backing store has no height.')
    }
    return canvas.width / canvas.height
  })
}

test('preserves portrait aspect ratio in split view, contact sheet, and export preview', async ({
  page,
}) => {
  test.setTimeout(60_000)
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

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await page.getByTestId('photo-file-input').setInputFiles(PORTRAIT_FIXTURE)

  const splitCanvas = page.getByTestId('webgl-canvas')
  await expect
    .poll(async () => canvasBackingRatio(page, 'webgl-canvas'), { timeout: 4000 })
    .toBeCloseTo(PORTRAIT_RATIO, 3)
  await expectAspectRatio(splitCanvas, PORTRAIT_RATIO)

  const splitBox = await splitCanvas.boundingBox()
  const stageBox = await page.getByTestId('canvas-stage').boundingBox()
  const handleBox = await page.getByTestId('split-handle').boundingBox()
  expect(splitBox).not.toBeNull()
  expect(stageBox).not.toBeNull()
  expect(handleBox).not.toBeNull()
  if (!splitBox || !stageBox || !handleBox) {
    throw new Error('Split view geometry was not measurable.')
  }

  expect(splitBox.width).toBeLessThan(stageBox.width - 8)
  expect(Math.abs(splitBox.x + splitBox.width / 2 - (stageBox.x + stageBox.width / 2))).toBeLessThan(3)
  expect(Math.abs(splitBox.y + splitBox.height / 2 - (stageBox.y + stageBox.height / 2))).toBeLessThan(
    3,
  )
  expect(Math.abs(handleBox.y - splitBox.y)).toBeLessThan(2)
  expect(Math.abs(handleBox.height - splitBox.height)).toBeLessThan(3)
  expect(handleBox.x + handleBox.width / 2).toBeGreaterThan(splitBox.x)
  expect(handleBox.x + handleBox.width / 2).toBeLessThan(splitBox.x + splitBox.width)

  mkdirSync(dirname(SPLIT_SCREENSHOT), { recursive: true })
  await page.screenshot({ path: SPLIT_SCREENSHOT, fullPage: false })

  await page.setViewportSize({ width: 980, height: 720 })
  await expectAspectRatio(splitCanvas, PORTRAIT_RATIO)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expectAspectRatio(splitCanvas, PORTRAIT_RATIO)

  await page.getByTestId('view-mode-grid').click()
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
  const originalTile = page.getByTestId('contact-sheet-canvas-original')
  await expect(originalTile).toBeVisible()
  await expect
    .poll(async () => canvasBackingRatio(page, 'contact-sheet-canvas-original'), { timeout: 4000 })
    .toBeCloseTo(PORTRAIT_RATIO, 3)
  await expectAspectRatio(originalTile, PORTRAIT_RATIO)
  await expectAspectRatio(page.getByTestId('contact-sheet-canvas-classic-chrome'), PORTRAIT_RATIO)

  mkdirSync(dirname(GRID_SCREENSHOT), { recursive: true })
  await page.screenshot({ path: GRID_SCREENSHOT, fullPage: false })

  await page.getByTestId('view-mode-single').click()
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await page.getByTestId('export-button').click()
  const preview = page.getByTestId('export-preview-image')
  await expect(preview).toBeVisible({ timeout: 8000 })
  await expect(preview).toHaveAttribute('data-preview-mode', 'photo')
  await expect(preview).toHaveAttribute('alt', '调色照片预览')
  await expect
    .poll(async () =>
      preview.evaluate((element) => {
        const image = element as HTMLImageElement
        return image.naturalWidth / image.naturalHeight
      }),
    )
    .toBeCloseTo(PORTRAIT_RATIO, 3)
  await expectAspectRatio(preview, PORTRAIT_RATIO)

  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
})
