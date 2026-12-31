import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test, type Page, type Request } from '@playwright/test'

const PHOTO_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/import-photo.jpg')
const LUT_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/import-look.cube')
const SPLIT_SCREENSHOT = join(process.cwd(), 'test-results', 'baryta-split-compare.png')
const WALKTHROUGH_SCREENSHOT = '/opt/cursor/artifacts/baryta_split_compare.png'

async function canvasStats(page: Page) {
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

test('imports local photo and LUT, splits compare, and never uploads off localhost', async ({
  page,
}) => {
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
  await expect(page.getByTestId('open-photo-button')).toHaveText('Replace Photo')
  await expect(page.getByTestId('split-handle')).toBeVisible()
  await expect
    .poll(async () => (await canvasStats(page)).width, { timeout: 3000 })
    .toBeGreaterThan(0)

  const sampleStats = await canvasStats(page)

  await page.getByTestId('lut-file-input').setInputFiles(LUT_FIXTURE)
  await expect(page.getByText('Import Look', { exact: true })).toBeVisible()
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(sampleStats.checksum)
  await expect(page.getByTestId('badge-graded')).toContainText('Import Look')

  await page.getByTestId('photo-file-input').setInputFiles(PHOTO_FIXTURE)
  await expect
    .poll(async () => (await canvasStats(page)).width)
    .toBe(640)
  await expect
    .poll(async () => (await canvasStats(page)).height)
    .toBe(400)
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()

  const importedStats = await canvasStats(page)

  const stage = page.getByTestId('split-stage')
  const stageBox = await stage.boundingBox()
  expect(stageBox).not.toBeNull()
  if (!stageBox) {
    throw new Error('Split stage was not measurable.')
  }

  const handle = page.getByTestId('split-handle')
  const handleBox = await handle.boundingBox()
  expect(handleBox).not.toBeNull()
  if (!handleBox) {
    throw new Error('Split handle was not measurable.')
  }

  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(stageBox.x + stageBox.width * 0.22, stageBox.y + stageBox.height / 2, {
    steps: 24,
  })
  await page.mouse.up()

  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(importedStats.checksum)
  await expect(page.getByTestId('badge-original')).toBeVisible()

  const splitStats = await canvasStats(page)
  await page.keyboard.down('Space')
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(splitStats.checksum)
  await page.waitForTimeout(700)
  await page.keyboard.up('Space')
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .toBe(splitStats.checksum)

  mkdirSync(dirname(SPLIT_SCREENSHOT), { recursive: true })
  mkdirSync(dirname(WALKTHROUGH_SCREENSHOT), { recursive: true })
  await page.screenshot({ path: SPLIT_SCREENSHOT, fullPage: false })
  await page.screenshot({ path: WALKTHROUGH_SCREENSHOT, fullPage: false })

  expect(outboundRequests, outboundRequests.join('\n')).toEqual([])
  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
})
