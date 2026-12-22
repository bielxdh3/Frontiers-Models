// Review the real-time recordings in the local browser video player.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { stat } from 'node:fs/promises'
const which = process.argv[2],
  times = process.argv.slice(3).map(Number)
const file = resolve('verification/' + which + '.webm')
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await b.newPage({
    viewport: { width: 1500, height: Math.max(1, Math.ceil(times.length / 3)) * 282 },
  })
  await p.goto(pathToFileURL(file).href)
  await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  const meta = await p.evaluate(async () => {
    const v = document.querySelector('video')
    v.pause()
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e6
      await new Promise((resolve) => v.addEventListener('seeked', resolve, { once: true }))
    }
    return { duration: v.duration, width: v.videoWidth, height: v.videoHeight }
  })
  console.log(which, meta, 'bytes', (await stat(file)).size)
  await p.evaluate(async (times) => {
    const v = document.querySelector('video')
    v.hidden = true
    v.pause()
    v.controls = false
    document.body.style = 'margin:0;background:#000;display:grid;grid-template-columns:repeat(3,500px)'
    for (const t of times) {
      const c = document.createElement('canvas')
      c.width = 500
      c.height = 282
      await new Promise((resolve) => {
        v.addEventListener('seeked', resolve, { once: true })
        v.currentTime = Math.min(t, v.duration - 0.15)
      })
      c.getContext('2d').drawImage(v, 0, 0, 500, 282)
      document.body.appendChild(c)
    }
  }, times)
  await p.screenshot({ path: 'output/playwright/' + which + '-review.png' })
} finally {
  await b.close()
}
