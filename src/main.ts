import './style.css'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  Clipboard,
  Download,
  Eye,
  Infinity as InfinityIcon,
  Link2,
  Pipette,
  QrCode,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  X,
  createElement,
  createIcons,
} from 'lucide'
import { contrast, generate, isWebLink, type Options } from './qr'

createIcons({
  icons: {
    ArrowUpRight,
    ChevronDown,
    CircleHelp,
    Clipboard,
    Download,
    Eye,
    Infinity: InfinityIcon,
    Link2,
    Pipette,
    QrCode,
    ScanLine,
    ShieldCheck,
    SlidersHorizontal,
    X,
  },
  attrs: { 'aria-hidden': 'true' },
})

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const url = byId<HTMLInputElement>('url')
const custom = byId<HTMLInputElement>('custom')
const hint = byId('hint')
const defaultHint = hint.textContent
const code = byId('code')
const status = byId('status')
const dialog = document.querySelector('dialog')!
const palette = [
  ['Negro', '#000000'],
  ['Azul', '#2255ec'],
  ['Verde petróleo', '#00766b'],
  ['Violeta', '#7138cf'],
  ['Bordó', '#a91948'],
]

let notification: number
function notify(message: string) {
  const notice = byId('notice')
  notice.textContent = message
  notice.hidden = false
  clearTimeout(notification)
  notification = window.setTimeout(() => {
    notice.hidden = true
  }, 3500)
}

const swatches = palette.map(([name, color]) => {
  const button = document.createElement('button')
  button.style.setProperty('--swatch', color)
  button.title = name
  button.setAttribute('aria-label', name)
  button.append(createElement(Check, { class: 'lucide', 'aria-hidden': 'true' }))
  button.onclick = () => {
    custom.value = color
    render()
  }
  byId('swatches').append(button)
  return button
})

function render(requireLink = false) {
  const value = url.value.trim()
  const color = custom.value
  const readable = contrast(color) >= 4.5
  byId('color-error').hidden = readable
  byId('hex').textContent = color.toUpperCase()
  swatches.forEach((button, i) =>
    button.setAttribute('aria-pressed', String(palette[i][1] === color)),
  )
  byId('paste').hidden = !!value
  byId('clear').hidden = !value
  let error = ''
  if (!value && requireLink) error = 'Pegá el enlace que querés convertir en QR.'
  if (value && !isWebLink(value))
    error = 'Ingresá una URL válida con https:// o http://, sin credenciales.'
  if (value.length > 7100) error = 'El enlace es demasiado largo para un QR.'
  let qr: ReturnType<typeof generate> | undefined
  if ((!value || !error) && readable) {
    try {
      qr = generate(value || 'QR Fijo - Vista previa de ejemplo', {
        ecc: byId<HTMLSelectElement>('ecc').value as Options['ecc'],
        margin: Number(byId<HTMLSelectElement>('margin').value),
        color,
      })
      if (!qr.verified) {
        qr = undefined
        error = 'No se pudo verificar la lectura. Probá otro nivel de corrección.'
      }
    } catch {
      error = 'No se pudo generar el QR. Probá con un enlace más corto.'
    }
  }
  url.setAttribute('aria-invalid', String(Boolean(error)))
  hint.classList.toggle('error', Boolean(error))
  hint.textContent = error || defaultHint
  const verified = Boolean(value && qr)
  code.hidden = !qr
  byId('empty').hidden = !!qr
  // The SVG contains only numeric geometry and a browser-provided hex color.
  code.innerHTML = qr?.svg ?? ''
  status.textContent = verified
    ? 'Lectura verificada'
    : qr
      ? 'Vista previa de ejemplo'
      : 'Sin vista previa'
  status.parentElement!.classList.toggle('ok', verified)
  status
    .parentElement!.querySelector('svg')!
    .replaceWith(
      createElement(verified ? CircleCheck : Eye, { class: 'lucide', 'aria-hidden': 'true' }),
    )
  return verified ? qr : undefined
}

let timer: number
url.oninput = () => {
  clearTimeout(timer)
  code.hidden = true
  status.textContent = 'Actualizando…'
  timer = window.setTimeout(render, 140)
}
custom.oninput = () => render()
for (const id of ['ecc', 'margin']) byId(id).onchange = () => render()

byId('paste').onclick = async () => {
  try {
    url.value = (await navigator.clipboard.readText()).trim()
    render(true)
  } catch {
    notify('Pegá el enlace directamente en el campo de destino.')
  }
  url.focus()
}
byId('clear').onclick = () => {
  url.value = ''
  render()
  url.focus()
}
byId('help').onclick = () => dialog.showModal()
byId('close').onclick = () => dialog.close()

function save(blob: Blob | null, format: string) {
  if (!blob) return notify('No se pudo exportar el archivo.')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'qr-fijo.' + format
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

function download(format: 'png' | 'svg') {
  clearTimeout(timer)
  const qr = render(true)
  if (!qr) {
    if (!byId('color-error').hidden) custom.focus()
    else url.focus()
    return
  }
  if (format === 'svg') {
    save(new Blob([qr.svg], { type: 'image/svg+xml' }), format)
  } else {
    const size = Number(byId<HTMLSelectElement>('size').value)
    qr.raster(size).canvas.toBlob((blob) => save(blob, format), 'image/png')
  }
}

byId('png').onclick = () => download('png')
byId('svg').onclick = () => download('svg')
render()
