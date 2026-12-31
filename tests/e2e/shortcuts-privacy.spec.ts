import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { trackOutboundRequests } from './network'

const PHOTO_FIXTURE = join(process.cwd(), 'tests/e2e/fixtures/import-photo.jpg')

test('ignores global shortcuts while typing or holding modifiers', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('view-mode-single')).toHaveAttribute('aria-selected', 'true')

  await page.getByTestId('intensity-slider').focus()
  await page.keyboard.press('g')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveCount(0)

  await page.getByTestId('starred-only-filter').focus()
  await page.keyboard.press('2')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveCount(0)

  await page.getByTestId('darkroom-shell').click()
  await page.keyboard.press('Control+g')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveCount(0)

  await page.keyboard.press('Meta+g')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveCount(0)

  await page.keyboard.press('Alt+g')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible()
  await expect(page.getByTestId('contact-sheet-grid')).toHaveCount(0)

  await page.keyboard.press('g')
  await expect(page.getByTestId('contact-sheet-grid')).toBeVisible()
})

test('loads, edits, and exports photographs without outbound network requests', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const outboundRequests = await trackOutboundRequests(page)

  await page.goto('/')
  await expect(page.getByTestId('webgl-canvas')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('palette-swatch-0')).toBeVisible({ timeout: 4000 })

  await page.getByTestId('sample-lut-cinema-warm').click()
  await page.getByTestId('intensity-slider').fill('40')
  await expect(page.getByTestId('intensity-value')).toHaveText('40%')

  await page.getByTestId('photo-file-input').setInputFiles(PHOTO_FIXTURE)
  await expect(page.getByTestId('open-photo-button')).toHaveText('Replace Photo')
  await expect(page.getByTestId('palette-swatch-0')).toBeVisible({ timeout: 4000 })

  await page.getByTestId('export-button').click()
  await expect(page.getByTestId('export-modal')).toBeVisible()
  await expect(page.getByTestId('export-preview-image')).toBeVisible({ timeout: 8000 })

  const downloadPromise = page.waitForEvent('download')
  await page.getByTestId('export-download-button').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^baryta-graded\.(png|jpg)$/)

  expect(outboundRequests, outboundRequests.join('\n')).toEqual([])
})
