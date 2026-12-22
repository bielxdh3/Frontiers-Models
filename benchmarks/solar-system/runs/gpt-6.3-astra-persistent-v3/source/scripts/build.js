import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile, copyFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { maps } from '../src/textures.js'
const out = process.argv.includes('--compare') ? 'output/playwright/compare' : 'dist'
await mkdir(out + '/assets', { recursive: true })
const read = (path) => readFile(path, 'utf8')
const write = (path, content) => writeFile(out + '/' + path, content)
const programs = {},
  thumbs = {}
for (const file of await readdir('src/shaders')) {
  if (file.endsWith('.wgsl')) programs[file.slice(0, -5)] = await read('src/shaders/' + file)
}
for (const [key, [name]] of Object.entries(maps)) {
  const bytes = await readFile('assets/' + name)
  // Classic scripts are readable by Chrome from a file: URL, even when
  // local fetch and cross-origin image upload are unavailable.
  const file = out + '/assets/' + name + '.js'
  const body = 'globalThis.orbitariumImages[' + JSON.stringify(name) + ']("' + bytes.toString('base64') + '")'
  await writeFile(file, body)
  if (['earth', 'mars', 'mercury', 'moon', 'jupiter', 'saturn', 'sun', 'vesta'].includes(key)) {
    const thumb = await sharp(bytes).resize(170, 85).jpeg({ quality: 88 }).toBuffer()
    thumbs[name] = 'data:image/jpeg;base64,' + thumb.toString('base64')
  }
}
const resources = `
  const programs=${JSON.stringify(programs)},thumbs=${JSON.stringify(thumbs)}
  export const preview=name=>thumbs[name]||''
  export const program=name=>Promise.resolve(programs[name])
  const callbacks=globalThis.orbitariumImages=Object.create(null)
  export function textureFile(name){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      function finish(){delete callbacks[name];script.remove()}
      script.onerror=()=>{finish();reject(Error('Missing '+name))}
      callbacks[name]=raw=>{
        const data=Uint8Array.fromBase64?Uint8Array.fromBase64(raw):Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
        finish()
        resolve(new Blob([data],{type:name.endsWith('.png')?'image/png':'image/jpeg'}))
      }
      script.src='./assets/'+name+'.js'
      document.head.appendChild(script)
    })
  }
`
await build({
  entryPoints: ['src/main.js'],
  format: 'iife',
  platform: 'browser',
  bundle: true,
  target: 'es2022',
  charset: 'utf8',
  outfile: out + '/orbitarium.js',
  legalComments: 'none',
  minify: true,
  plugins: [
    {
      name: 'local-bundle',
      setup(builder) {
        builder.onLoad({ filter: /[\\/]resources\.js$/ }, (args) => {
          if (args.path === resolve('src/resources.js')) return { contents: resources, loader: 'js' }
        })
      },
    },
  ],
})
const font = 'data:font/woff2;base64,' + (await readFile('assets/manrope.woff2')).toString('base64')
const css = (await read('src/style.css')).replaceAll('../assets/manrope.woff2', font)
let html = await read('index.html')
html = html
  .replace('<link rel="stylesheet" href="./src/style.css">', '<style>' + css + '</style>')
  .replace(/<script data-entry>[\s\S]*?<\/script>/, '<script src="./orbitarium.js"></script>')
if (!html.includes('<script src="./orbitarium.js"></script>') || html.includes('./src/')) {
  throw Error('The source entry or stylesheet was not bundled')
}
await write('index.html', html)
await copyFile('assets/mark.svg', out + '/assets/mark.svg')
await copyFile('assets/OFL.txt', out + '/assets/OFL.txt')
if (await stat('ASSET-LICENSES.md').catch(() => false))
  await copyFile('ASSET-LICENSES.md', out + '/ASSET-LICENSES.md')
console.log(
  'Built ' +
    out +
    '/index.html with ' +
    Object.keys(programs).length +
    ' shader sources and ' +
    Object.keys(maps).length +
    ' local maps.',
)

if (out !== 'dist') {
  const list = async (dir) =>
    (await readdir(dir, { recursive: true, withFileTypes: true }))
      .filter((f) => f.isFile())
      .map((f) => resolve(f.parentPath, f.name).slice(resolve(dir).length + 1))
      .sort()
  const paths = await list('dist')
  assert.deepEqual(await list(out), paths)
  for (const path of paths)
    assert.ok((await readFile(out + '/' + path)).equals(await readFile('dist/' + path)), path)
  console.log('Verified ' + paths.length + ' identical production files')
}
