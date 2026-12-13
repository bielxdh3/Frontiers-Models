import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const context=await browser.newContext({offline:true,viewport:{width:1280,height:800},reducedMotion:'reduce'})
const p=await context.newPage()
p.setDefaultTimeout(5500)
const result={errors:[],network:[]}
p.on('pageerror',e=>{console.error(e.message);result.errors.push(e.message)})
p.on('request',r=>{if(/^https?:/.test(r.url()))result.network.push(r.url())})
await p.goto(pathToFileURL(resolve('Observatorio.html')).href)
await p.locator('.welcome button.soft').click()
await p.focus('#hud');await p.keyboard.press('/');await p.keyboard.type('saturn');await p.keyboard.press('Enter')
await p.locator('[data-act=focus]').first().click()
await p.waitForTimeout(900)
result.title=await p.locator('.inspectorHead h2').innerText()
await p.screenshot({path:'validation/standalone.jpg',quality:93})
await p.locator('.panel [data-act=photo]').click()
await p.locator('[data-act=capture]').click()
await p.locator('img.captured').waitFor()
result.png=await p.locator('.captured').evaluate(img=>[img.naturalWidth,img.naturalHeight])
assert.equal(result.title,'Saturno')
assert.deepEqual(result.errors,[]);assert.deepEqual(result.network,[])
console.log(result)
writeFileSync('validation/standalone.json',JSON.stringify(result,null,2))
await browser.close()
