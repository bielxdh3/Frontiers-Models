// Local side-by-side reference viewer for visual checks. No images go into the app.
import { chromium } from 'playwright'
import { readdir } from 'node:fs/promises'
import { serve } from './serve.js'
const names = process.argv.slice(2)
const width = +(process.env.CARD || 640),
  cols = +(process.env.COLS || 2)
const height = Math.round((width * 9) / 16)
const { url, server } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: width * cols, height: height * Math.ceil(names.length / cols) },
  })
  await page.goto(url + 'scripts/probe.js')
  const files = []
  for (const nm of names) {
    const dir = nm.startsWith('@') ? 'verification/' : nm.startsWith('~') ? 'brief/refs/open/' : null
    files.push(
      dir
        ? dir + (await readdir(dir)).find((f) => f.startsWith(nm.slice(1)))
        : nm.includes('/')
          ? nm
          : 'output/playwright/look-' + nm + '.png',
    )
  }
  await page.evaluate(
    async ({ files, cols, width, height }) => {
      document.body.style =
        'background:black;margin:0;display:grid;grid-template-columns:repeat(' + cols + ',1fr)'
      document.body.innerHTML = files
        .map(
          (f) =>
            '<img style="width:' + width + 'px;height:' + height + 'px;object-fit:contain" src="/' + f + '">',
        )
        .join('')
      await Promise.all(Array.from(document.images).map((i) => i.decode()))
    },
    { files, cols, width, height },
  )
  await page.screenshot({ path: 'output/playwright/contact.png' })
} finally {
  await browser.close()
  server.close()
}
