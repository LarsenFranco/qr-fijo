import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'

const site = process.env.SITE_URL || pathToFileURL('dist/index.html').href
const drive =
  'https://drive.google.com/file/d/1Example_-0AaBbCcDdEeFfGgHhIiJjKkLl/view?usp=sharing&resourcekey=0-Example#page=2'

test.beforeEach(async ({ page }) => {
  await page.goto(site)
  await expect(page.locator('#code svg')).toBeVisible()
})

async function download(page: Page, type: 'png' | 'svg') {
  const downloaded = page.waitForEvent('download')
  await page.locator('#' + type).click()
  const file = await downloaded
  expect(file.suggestedFilename()).toBe('qr-fijo.' + type)
  return readFile(await file.path())
}

function decode(data: Buffer, width: number, height: number) {
  return jsQR(new Uint8ClampedArray(data), width, height)?.data
}

test('PNG y SVG preservan la URL completa sin solicitudes de red', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith('http')) requests.push(request.url())
  })
  await page.locator('#url').fill(drive)
  await expect(page.locator('#status')).toHaveText('Lectura verificada')
  const png = PNG.sync.read(await download(page, 'png'))
  expect(png.width).toBe(2048)
  expect(decode(png.data, png.width, png.height)).toBe(drive)
  await page.getByRole('button', { name: 'Azul' }).click()
  const svg = await download(page, 'svg')
  expect(svg.toString()).toContain('#2255ec')
  const pixels = await page.evaluate(async (encoded) => {
    const img = new Image()
    img.src = 'data:image/svg+xml;base64,' + encoded
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 640
    canvas.getContext('2d')!.drawImage(img, 0, 0, 640, 640)
    return canvas.toDataURL().split(',')[1]
  }, svg.toString('base64'))
  const raster = PNG.sync.read(Buffer.from(pixels, 'base64'))
  expect(decode(raster.data, raster.width, raster.height)).toBe(drive)
  expect(requests).toEqual([])
})

test('Rechaza datos inválidos, ejemplos y bajo contraste', async ({ page }) => {
  const downloads: string[] = []
  page.on('download', (d) => downloads.push(d.suggestedFilename()))
  for (const value of [
    '',
    'http://',
    'javascript:alert(1)',
    'https://user:pw@example.org',
    'https://example.org/' + 'x'.repeat(2000),
  ]) {
    await page.locator('#url').fill(value)
    await page.locator('#svg').click()
    await expect(page.locator('#url')).toHaveAttribute('aria-invalid', 'true')
  }
  await page.locator('#url').fill(drive)
  await page.locator('#custom').fill('#eeeedd')
  await page.locator('#png').click()
  await expect(page.locator('#color-error')).toBeVisible()
  await expect(page.locator('#code')).toBeHidden()
  expect(downloads).toEqual([])
})

test('Opciones avanzadas y cambio inmediato de destino', async ({ page }) => {
  await page.locator('summary').click()
  await page.locator('#ecc').selectOption('Q')
  await page.locator('#margin').selectOption('8')
  await page.locator('#size').selectOption('1024')
  await page.locator('#url').fill(drive)
  await expect(page.locator('#status')).toHaveText('Lectura verificada')
  const value = 'https://example.org/guía?tema=impresión&dato=%2B'
  await page.locator('#url').fill(value)
  const png = PNG.sync.read(await download(page, 'png'))
  expect(png.width).toBe(1024)
  expect(decode(png.data, png.width, png.height)).toBe(value)
  await page.locator('#clear').click()
  await expect(page.locator('#status')).toHaveText('Vista previa de ejemplo')
})

test('Diseño móvil, ayuda y enlace de carpeta', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.locator('#help').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#url').fill('https://drive.google.com/drive/folders/1Example?usp=sharing')
  await expect(page.locator('#status')).toHaveText('Lectura verificada')
  await download(page, 'svg')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(360)
})
