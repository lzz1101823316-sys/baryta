import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const ARTIFACT_PATH = join(process.cwd(), 'test-results', 'baryta-graded-darkroom.png')
const WALKTHROUGH_PATH = '/opt/cursor/artifacts/baryta_graded_darkroom.png'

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

test('boots with a graded sample photo and switches LUTs without WebGL errors', async ({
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

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('sample-lut-classic-chrome')).toBeVisible()
  await expect(page.getByTestId('intensity-slider')).toBeVisible()

  await expect
    .poll(async () => (await canvasStats(page)).nonBlack, { timeout: 3000 })
    .toBeGreaterThan(100)

  const orientation = await page.getByTestId('webgl-canvas').evaluate((element) => {
    const source = element as HTMLCanvasElement
    const copy = document.createElement('canvas')
    copy.width = source.width
    copy.height = source.height
    const context = copy.getContext('2d')
    if (!context) {
      throw new Error('Unable to sample canvas orientation.')
    }
    context.drawImage(source, 0, 0)

    const variance = (x: number, y: number, size: number) => {
      const pixels = context.getImageData(x, y, size, size).data
      let sum = 0
      let sumSq = 0
      let count = 0
      for (let index = 0; index < pixels.length; index += 4) {
        const luma = (pixels[index] ?? 0) * 0.2126 + (pixels[index + 1] ?? 0) * 0.7152 + (pixels[index + 2] ?? 0) * 0.0722
        sum += luma
        sumSq += luma * luma
        count += 1
      }
      const mean = sum / count
      return sumSq / count - mean * mean
    }

    return {
      topVariance: variance(48, 48, 80),
      bottomVariance: variance(48, source.height - 128, 80),
    }
  })

  expect(orientation.topVariance).toBeGreaterThan(orientation.bottomVariance)

  mkdirSync(dirname(ARTIFACT_PATH), { recursive: true })
  mkdirSync(dirname(WALKTHROUGH_PATH), { recursive: true })
  await page.screenshot({ path: ARTIFACT_PATH, fullPage: false })
  await page.screenshot({ path: WALKTHROUGH_PATH, fullPage: false })

  const initial = await canvasStats(page)
  expect(initial.width).toBeGreaterThan(0)
  expect(initial.height).toBeGreaterThan(0)

  await page.getByTestId('sample-lut-cinema-warm').click()
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(initial.checksum)

  const cinema = await canvasStats(page)
  await page.getByTestId('sample-lut-baryta-mono').click()
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(cinema.checksum)

  await page.getByTestId('intensity-slider').fill('35')
  await expect(page.getByTestId('intensity-value')).toHaveText('35%')
  await expect
    .poll(async () => (await canvasStats(page)).checksum)
    .not.toBe(cinema.checksum)

  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
})
