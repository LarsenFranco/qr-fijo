import { readFile, writeFile } from 'node:fs/promises'

// Keep attribution with the stand-alone HTML, including when copied offline.
const licenses = [
  'qrcode/license',
  'dijkstrajs/LICENSE.md',
  'jsqr/LICENSE',
  'lucide/LICENSE',
  '@fontsource-variable/manrope/LICENSE',
]
const notices = await Promise.all(
  licenses.map(async (name) => name + '\n' + (await readFile('node_modules/' + name, 'utf8'))),
)
const file = 'dist/index.html'
const html = await readFile(file, 'utf8')
const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`
await writeFile(
  file,
  html
    .replace('<head>', '<head>' + csp)
    .replace(
      '</body>',
      () => '<!--\n' + notices.join('\n\n').replaceAll('-->', '-- >') + '\n-->\n</body>',
    ),
)
