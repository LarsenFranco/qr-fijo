import QRCode from 'qrcode'
import jsQR from 'jsqr'

export interface Options {
  ecc: 'H' | 'Q' | 'M' | 'L'
  margin: number
  color: string
}

export function isWebLink(value: string) {
  if (!/^https?:\/\/[^/]/i.test(value) || /[\s\\\u0000-\u001f\u007f]/u.test(value)) return false
  try {
    const url = new URL(value)
    return Boolean(url.hostname && !url.username && !url.password)
  } catch {
    return false
  }
}

// WCAG relative luminance against a fixed white background.
export function contrast(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

export function generate(text: string, { ecc, margin, color }: Options) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: ecc })
  const side = modules.size + 2 * margin
  const segments: [number, number, number][] = []
  for (let row = 0; row < modules.size; row++) {
    let col = 0
    while (col < modules.size) {
      const start = col
      while (col < modules.size && modules.get(row, col)) col++
      if (col > start) segments.push([start + margin, row + margin, col - start])
      col++
    }
  }

  const path = segments.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}Z`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${side * 16}" height="${side * 16}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="${color}" d="${path}"/></svg>`

  function raster(pixels: number) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = pixels
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, pixels, pixels)
    // Keep an integer module pitch, centering the remainder in the quiet zone.
    const unit = Math.floor(pixels / side)
    const offset = Math.floor((pixels - unit * side) / 2)
    ctx.fillStyle = color
    for (const [x, y, w] of segments) {
      ctx.fillRect(offset + x * unit, offset + y * unit, unit * w, unit)
    }
    return ctx
  }

  const size = side * 6
  const image = raster(size).getImageData(0, 0, size, size)
  const decoded = jsQR(image.data, size, size, { inversionAttempts: 'dontInvert' })
  return { svg, raster, verified: decoded?.data === text }
}
