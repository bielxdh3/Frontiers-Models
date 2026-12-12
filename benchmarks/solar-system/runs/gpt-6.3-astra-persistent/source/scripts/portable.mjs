import { build } from 'esbuild'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Repack the exact production entry point into a local, zero-server HTML document.
const html = await readFile('dist/index.html', 'utf8')
const entry = html.match(/<script [^>]*?src="([^"]+\.js)"/)[1]
const bundle = await build({
  entryPoints: ['dist' + entry],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  legalComments: 'inline',
  target: 'es2022',
})
const types = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain;charset=utf-8',
}
const items = {}
async function bytes(key) {
  return [types[path.extname(key)], (await readFile('dist' + key)).toString('base64')]
}
async function dataUrl(key) {
  const [mime, data] = await bytes(key)
  return 'data:' + mime + ';base64,' + data
}
for (const key of [
  '/mark.svg',
  '/asset-manifest.json',
  '/third-party.txt',
  ...(await readdir('dist/maps')).map(n => '/maps/' + n),
]) {
  items[key] = await bytes(key)
}
let css = ''
for (const [, file] of html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"/g)) {
  css += (await readFile('dist' + file, 'utf8')) + '\n'
}
for (const [, key] of [...css.matchAll(/url\(["']?(\/[^"')]+)["']?\)/g)]) {
  if (!types[path.extname(key)]) throw Error('Unknown CSS asset ' + key)
  css = css.replaceAll(key, await dataUrl(key))
}
const doc = html
  .replace(/\s*<link [^>]+>/g, '')
  .replace(/\s*<script [^>]+><\/script>/g, '')
  .replace(
    '</head>',
    () =>
      '<link rel="icon" href="' +
      ('data:image/svg+xml;base64,' + items['/mark.svg'][1]) +
      '"><style>' +
      css +
      '</style></head>',
  )
  .replace(
    '</body>',
    () =>
      '<script type="application/json" id="local-assets">' +
      JSON.stringify(items) +
      '</script>\n<script>' +
      bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
await writeFile('Observatorio.html', doc)
console.log(
  'Observatorio.html',
  Buffer.byteLength(doc),
  'bytes,',
  Object.keys(items).length,
  'embedded map and credit files',
)
