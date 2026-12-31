import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const PHOTO_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/import-photo.jpg')
const PHOTO_BYTES = readFileSync(PHOTO_FIXTURE)

type CanvasStats = {
  width: number
  height: number
  checksum: number
}

async function splitCanvasStats(page: Page): Promise<CanvasStats> {
  return page.getByTestId('webgl-canvas').evaluate((element) => {
    const source = element as HTMLCanvasElement
    const copy = document.createElement('canvas')
    copy.width = source.width
    copy.height = source.height
    const context = copy.getContext('2d')
    if (!context) {
      throw new Error('Unable to read WebGL canvas pixels.')
    }
    context.drawImage(source, 0, 0)
    const pixels = context.getImageData(0, 0, copy.width, copy.height).data
    let checksum = 0
    for (let index = 0; index < pixels.length; index += 16) {
      const r = pixels[index] ?? 0
      const g = pixels[index + 1] ?? 0
      const b = pixels[index + 2] ?? 0
      checksum = (checksum + r * 3 + g * 5 + b * 7) >>> 0
    }
    return {
      width: source.width,
      height: source.height,
      checksum,
    }
  })
}

async function tileStats(page: Page, key: string): Promise<CanvasStats> {
  return page.getByTestId(`contact-sheet-canvas-${key}`).evaluate((element) => {
    const source = element as HTMLCanvasElement
    const context = source.getContext('2d')
    if (!context) {
      throw new Error('Unable to read contact sheet tile pixels.')
    }
    const pixels = context.getImageData(0, 0, source.width, source.height).data
    let checksum = 0
    for (let index = 0; index < pixels.length; index += 16) {
      const r = pixels[index] ?? 0
      const g = pixels[index + 1] ?? 0
      const b = pixels[index + 2] ?? 0
      checksum = (checksum + r * 3 + g * 5 + b * 7) >>> 0
    }
    return {
      width: source.width,
      height: source.height,
      checksum,
    }
  })
}

async function dropPhotograph(
  page: Page,
  name: string,
  mimeType: string,
  bytes: Buffer,
): Promise<void> {
  const dataTransfer = await page.evaluateHandle(
    ({ fileBytes, fileName, fileType }) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File([Uint8Array.from(fileBytes)], fileName, { type: fileType }))
      return transfer
    },
    { fileBytes: Array.from(bytes), fileName: name, fileType: mimeType },
  )

  await page.dispatchEvent('html', 'dragenter', { dataTransfer })
  await page.dispatchEvent('html', 'dragover', { dataTransfer })
  await page.dispatchEvent('html', 'drop', { dataTransfer })
}

async function waitForImportedSplitPhoto(page: Page): Promise<CanvasStats> {
  await expect
    .poll(async () => (await splitCanvasStats(page)).width, { timeout: 4000 })
    .toBe(640)
  await expect
    .poll(async () => (await splitCanvasStats(page)).height, { timeout: 4000 })
    .toBe(400)
  return splitCanvasStats(page)
}

test('opens, replaces, and reopens a local photograph from the toolbar', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 4000 })
  await expect
    .poll(async () => (await splitCanvasStats(page)).width, { timeout: 4000 })
    .toBe(1280)

  const sample = await splitCanvasStats(page)

  await page.getByTestId('photo-file-input').setInputFiles(PHOTO_FIXTURE)
  const imported = await waitForImportedSplitPhoto(page)
  expect(imported.checksum).not.toBe(sample.checksum)
  await expect(page.getByTestId('open-photo-button')).toHaveText('Replace Photo')

  await page.getByTestId('photo-file-input').setInputFiles({
    name: 'REPLACE.JPG',
    mimeType: '',
    buffer: PHOTO_BYTES,
  })
  const replaced = await waitForImportedSplitPhoto(page)
  expect(replaced.checksum).toBe(imported.checksum)

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByTestId('open-photo-button').click(),
  ])
  await chooser.setFiles({
    name: 'VACATION.JPEG',
    mimeType: '',
    buffer: PHOTO_BYTES,
  })
  await waitForImportedSplitPhoto(page)
  await expect(page.getByTestId('darkroom-error')).toHaveCount(0)
})

test('imports a dropped photograph in split view and contact sheet view', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 4000 })
  await expect
    .poll(async () => (await splitCanvasStats(page)).width, { timeout: 4000 })
    .toBe(1280)
  const sampleSplit = await splitCanvasStats(page)

  await dropPhotograph(page, 'DROP.JPG', '', PHOTO_BYTES)
  const droppedSplit = await waitForImportedSplitPhoto(page)
  expect(droppedSplit.checksum).not.toBe(sampleSplit.checksum)

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 4000 })
  await page.getByTestId('view-mode-grid').click()
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
  await expect
    .poll(async () => (await tileStats(page, 'original')).width, { timeout: 4000 })
    .toBe(1280)
  const sampleTile = await tileStats(page, 'original')

  await dropPhotograph(page, 'GRID.PNG', '', PHOTO_BYTES)
  await expect
    .poll(async () => (await tileStats(page, 'original')).width, { timeout: 4000 })
    .toBe(640)
  const droppedTile = await tileStats(page, 'original')
  expect(droppedTile.height).toBe(400)
  expect(droppedTile.checksum).not.toBe(sampleTile.checksum)
})

test('shows a clear error for an undecodable HEIC photograph without blanking the darkroom', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 4000 })
  await expect
    .poll(async () => (await splitCanvasStats(page)).width, { timeout: 4000 })
    .toBe(1280)
  const sample = await splitCanvasStats(page)

  await page.getByTestId('photo-file-input').setInputFiles({
    name: 'IMG_1234.HEIC',
    mimeType: 'image/heic',
    buffer: Buffer.from('not-a-real-heic-file'),
  })

  await expect(page.getByTestId('darkroom-error')).toBeVisible()
  await expect(page.getByTestId('darkroom-error')).toContainText('HEIC/HEIF')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect
    .poll(async () => (await splitCanvasStats(page)).width)
    .toBe(sample.width)
  expect((await splitCanvasStats(page)).checksum).toBe(sample.checksum)
  await expect(page.getByTestId('darkroom-shell')).toBeVisible()
})

test.describe('vite dev server', () => {
  test.use({ baseURL: 'http://127.0.0.1:5173' })

  test('paints the sample photograph and a replaced photo under React Strict Mode', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 4000 })
    await expect
      .poll(async () => (await splitCanvasStats(page)).width, { timeout: 4000 })
      .toBe(1280)

    await page.getByTestId('photo-file-input').setInputFiles(PHOTO_FIXTURE)
    await waitForImportedSplitPhoto(page)
  })
})
