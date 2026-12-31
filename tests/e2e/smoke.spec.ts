import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from '@playwright/test'

const ARTIFACT_PATH = join(process.cwd(), 'test-results', 'baryta-darkroom-shell.png')

test('boots the 4-zone darkroom shell with zero page errors and no vertical scroll', async ({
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
  await expect(page.getByTestId('darkroom-shell')).toBeVisible()

  const toolbar = page.getByTestId('zone-toolbar')
  const lutRail = page.getByTestId('zone-lut-rail')
  const canvas = page.getByTestId('zone-canvas')
  const palette = page.getByTestId('zone-palette')

  await expect(toolbar).toBeVisible()
  await expect(lutRail).toBeVisible()
  await expect(canvas).toBeVisible()
  await expect(palette).toBeVisible()

  await expect(page.getByTestId('zone-toolbar').getByText('BARYTA', { exact: true })).toBeVisible()
  await expect(page.getByTestId('privacy-badge')).toHaveText('本地运行 · 零上传')
  await expect(page.getByTestId('copy-tokens')).toBeVisible()
  await expect(page.getByTestId('lut-dropzone')).toBeVisible()
  const originalRow = await page.getByTestId('original-lut').boundingBox()
  const chromeRow = await page.getByTestId('sample-lut-classic-chrome').boundingBox()
  expect(originalRow?.height).toBe(34)
  expect(chromeRow?.height).toBe(34)
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('intensity-slider')).toBeVisible()
  await expect(page.getByTestId('export-button')).toBeEnabled()
  await expect(page.getByTestId('palette-swatch-0')).toBeVisible({ timeout: 4000 })

  const toolbarBox = await toolbar.boundingBox()
  const railBox = await lutRail.boundingBox()
  const paletteBox = await palette.boundingBox()
  const canvasBox = await canvas.boundingBox()

  expect(toolbarBox?.height).toBe(44)
  expect(railBox?.width).toBe(220)
  expect(paletteBox?.height).toBe(52)
  expect(canvasBox).not.toBeNull()

  const breathingRoom = await canvas.evaluate((element) => {
    const style = window.getComputedStyle(element)
    return {
      paddingTop: Number.parseFloat(style.paddingTop),
      paddingRight: Number.parseFloat(style.paddingRight),
      paddingBottom: Number.parseFloat(style.paddingBottom),
      paddingLeft: Number.parseFloat(style.paddingLeft),
    }
  })

  expect(breathingRoom.paddingTop).toBeGreaterThanOrEqual(32)
  expect(breathingRoom.paddingRight).toBeGreaterThanOrEqual(32)
  expect(breathingRoom.paddingBottom).toBeGreaterThanOrEqual(32)
  expect(breathingRoom.paddingLeft).toBeGreaterThanOrEqual(32)

  const scrollMetrics = await page.evaluate(() => {
    const root = document.documentElement
    const body = document.body
    return {
      documentScrollHeight: root.scrollHeight,
      documentClientHeight: root.clientHeight,
      bodyScrollHeight: body.scrollHeight,
      bodyClientHeight: body.clientHeight,
      overflowY: window.getComputedStyle(body).overflowY,
    }
  })

  expect(scrollMetrics.documentScrollHeight).toBeLessThanOrEqual(
    scrollMetrics.documentClientHeight,
  )
  expect(scrollMetrics.bodyScrollHeight).toBeLessThanOrEqual(scrollMetrics.bodyClientHeight)
  expect(scrollMetrics.overflowY).toBe('hidden')

  expect(pageErrors, pageErrors.join('\n')).toEqual([])
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([])

  mkdirSync(dirname(ARTIFACT_PATH), { recursive: true })
  await page.screenshot({ path: ARTIFACT_PATH, fullPage: false })
})
