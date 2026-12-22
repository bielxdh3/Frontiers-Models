const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const file=pathToFileURL(require('node:path').resolve('dist/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
   for(const missing of [true,false]){
     const page=await browser.newPage({locale:missing?'pt-BR':'en-US'})
     const errors=[]
     page.on('pageerror',e=>errors.push(e))
     page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
     await page.addInitScript(simulateMissing=>{
       if(simulateMissing)Object.defineProperty(navigator,'gpu',{get:()=>undefined})
       else{
         const request=GPUAdapter.prototype.requestDevice
         let first=true
         GPUAdapter.prototype.requestDevice=async function(...args){
           const gpuDevice=await request.apply(this,args)
           if(first){
             first=false
             let resolve
             const testLost=new Promise(next=>resolve=next)
             const genuine=gpuDevice.lost
             Object.defineProperty(gpuDevice,'lost',{get:()=>Promise.race([testLost,genuine])})
             // Drive the same recovery callback without resetting the user's GPU.
             window.addEventListener('test-simulate-loss',()=>resolve({reason:'unknown'}),{once:true})
           }
           return gpuDevice
         }
       }
     },missing)
     await page.goto(file)
     if(missing){
       await page.locator('#load.fault').waitFor()
       assert.match(await page.locator('h1').innerText(),/WebGPU/)
       console.log('Unsupported GPU message',await page.locator('#phase').innerText())
     }else{
       await page.locator('#load.done').waitFor()
       await page.waitForTimeout(550);await page.keyboard.press('Escape')
       await page.locator('#enter').click()
       await page.locator('#skip').click();await page.locator('#scenarios').click();await page.locator('#scene-birth').click()
       await page.waitForTimeout(2000)
       await page.evaluate(()=>window.dispatchEvent(new Event('test-simulate-loss')))
       await page.locator('#notice').filter({hasText:'Graphics reconnected'}).waitFor({timeout:13000})
       await page.locator('#leave').click()
       await page.locator('#enter').waitFor()
       console.log('Simulated loss callback returned to the initial scene')
     }
     assert.deepEqual(errors,[])
     await page.close()
   }
 }finally{await browser.close()}
})()