import { mkdir, cp, copyFile, readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
const dist = new URL('../dist/', import.meta.url)
const source = new URL('../', import.meta.url)
await mkdir(dist, { recursive: true })
for (const name of ['index.html', 'ASSET-LICENSES.md'])
  await copyFile(new URL(name, source), new URL(name, dist))
for (const name of ['assets', 'src'])
  await cp(new URL(name, source), new URL(name, dist), { recursive: true })
const files = await readdir(dist, { recursive: true })
let count = 0,
  bytes = 0
for (const file of files) {
  const abs = path.join(new URL(dist).pathname, file)
  const url = new URL(file.replaceAll('\\', '/'), dist)
  const info = await stat(url)
  if (info.isDirectory()) continue
  if (!/^(index\.html|ASSET-LICENSES\.md|assets[\\/]|src[\\/])/.test(file))
    throw Error('Unexpected build output ' + file)
  if (/\.(?:js|css|html|wgsl)$/.test(abs) && /https?:\/\//.test(await readFile(url, 'utf8')))
    throw Error('Nonlocal URL in ' + file)
  count++
  bytes += info.size
}
console.log('Static site in dist/ •', count, 'files •', (bytes / 1048576).toFixed(2), 'MiB')
