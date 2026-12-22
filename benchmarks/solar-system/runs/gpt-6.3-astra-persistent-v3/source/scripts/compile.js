import { serve } from './serve.js'
import { chromium } from 'playwright'
const { url, server } = await serve()
const browser = await chromium.launch({ channel: 'chrome', headless: false })
try {
  const page = await browser.newPage()
  await page.goto(url + 'src/math.js')
  console.log(
    await page.evaluate(async () => {
      const g = await (
        await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
      ).requestDevice()
      const src = async (k) => (await fetch('/src/shaders/' + k + '.wgsl')).text()
      const shared = await src('common'),
        surface = await src('surfaces')
      const files = ['reduce', 'sky', 'planet']
      const log = []
      for (let file of files) {
        const code =
          (file === 'reduce' ? '' : shared + '\n') +
          (file === 'planet' ? surface + '\n' : '') +
          (await src(file))
        const info = await g.createShaderModule({ code }).getCompilationInfo()
        for (let e of info.messages) log.push([file, e.lineNum, code.split('\n')[e.lineNum - 1], e.message])
      }
      return log
    }),
  )
} finally {
  await browser.close()
  server.close()
}
