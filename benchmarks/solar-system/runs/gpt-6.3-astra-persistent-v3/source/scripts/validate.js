import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { maps } from '../src/textures.js'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const files = await readdir('verification')
const proof = {}
for (let i = 1; i <= 26; i++) {
  const matches = files.filter((f) => f.startsWith(String(i).padStart(2, '0') + '-') && f.endsWith('.png'))
  assert.equal(matches.length, 1, 'Screenshot ' + i)
  const pathname = 'verification/' + matches[0]
  const meta = await sharp(pathname).metadata()
  const [width, height] = i === 20 ? [1280, 720] : i === 21 ? [2560, 1440] : [1920, 1080]
  assert.equal(meta.width, width)
  assert.equal(meta.height, height)
  const reduced = await sharp(pathname).resize(160, 90).greyscale().raw().toBuffer()
  assert.ok(Math.max(...reduced) > 55 && Math.min(...reduced) < 25, 'Empty capture ' + i)
  proof[matches[0]] = { width, height }
}
for (const [movie, min, max] of [
  ['free-throw', 25, 36],
  ['toolbox', 120, 180],
]) {
  const video = 'verification/' + movie + '.webm'
  const details = spawnSync(ffmpeg.path, ['-hide_banner', '-i', video, '-f', 'null', '-'], {
    encoding: 'utf8',
  })
  assert.equal(details.status, 0)
  const report = details.stderr
  const durationLine =
    report.match(/Duration: 00:(\d+):([.\d]+)/) ?? [...report.matchAll(/time=00:(\d+):([.\d]+)/g)].at(-1)
  assert.ok(durationLine, report.slice(0, 400))
  const [, m, s] = durationLine
  const duration = Number(m) * 60 + Number(s)
  assert.ok(duration >= min && duration <= max, report.slice(0, 420))
  assert.match(report, /1920x1080/)
  assert.doesNotMatch(report, /corrupt|invalid data|error while decoding/i)
  proof[movie + '.webm'] = { width: 1920, height: 1080, duration }
}
const events = JSON.parse(await readFile('verification/toolbox-events.json', 'utf8'))
assert.equal(
  new Set(events.filter((e) => e.action !== 'P' && e.action !== 'finished').map((e) => e.action)).size,
  20,
)
const dots = events.filter((e) => e.action === 'P')
assert.equal(dots.length, 7)
assert.ok(dots.every((d) => d.extra.match(/[1-9][0-9,]* particles/)))
const views = []
let selected
for (const event of events) {
  if (event.action === 'P') views.push(selected)
  else selected = event.action
}
assert.deepEqual(views, ['ring', 'sculpt', 'laser', 'slice', 'bomb', 'supernova', 'anti'])
const throwLog = JSON.parse(await readFile('verification/free-throw-events.json', 'utf8'))
assert.deepEqual(
  throwLog.map((e) => e.action),
  ['pause and place Earth', 'place Mars', 'hand', 'release Mars', 'P', 'finished'],
)
for (const name of ['moon', 'earth', 'jupiter', 'fragments']) {
  const rows = JSON.parse(await readFile('verification/targets-' + name + '.json', 'utf8'))
  assert.equal(new Set(rows.map((r) => r.name)).size, 20)
}
const allowed = new Set(Object.values(maps).map(([file]) => file + '.js'))
allowed.add('mark.svg')
allowed.add('OFL.txt')
const assets = await readdir('dist/assets')
assert.deepEqual(assets.sort(), [...allowed].sort())
assert.deepEqual((await readdir('dist')).sort(), [
  'ASSET-LICENSES.md',
  'assets',
  'index.html',
  'orbitarium.js',
])
const manifest = {}
for (const source of [
  'dist/index.html',
  'dist/orbitarium.js',
  ...assets.map((n) => 'dist/assets/' + n),
  'dist/ASSET-LICENSES.md',
  ...files.filter((n) => n !== 'manifest.json').map((n) => 'verification/' + n),
]) {
  const bytes = await readFile(source)
  manifest[source] = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}
const code = await readFile('dist/orbitarium.js', 'utf8')
assert.doesNotMatch(code, /refs\/(inspiration|ui)|\/brief\/|\bWebGL\b/)
assert.match(code, /requestAdapter/)
const html = await readFile('dist/index.html', 'utf8')
assert.doesNotMatch(html, /(?:src|href)="(?:https?:|\/)/)
assert.ok((await stat('verification/NOTES.md')).size > 600)
await writeFile('verification/manifest.json', JSON.stringify({ captures: proof, manifest }, null, 2))
console.log(
  'Verified all 26 stills, decoded both movies, 20 tools, 7 P events, 25 maps and a local-only distribution.',
)
