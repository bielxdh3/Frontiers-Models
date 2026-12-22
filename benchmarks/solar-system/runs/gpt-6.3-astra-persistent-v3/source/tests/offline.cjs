const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),http=require('node:http')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 const session=await browser.newBrowserCDPSession()
 const {gpu}=await session.send('SystemInfo.getInfo')
 const platform={browser:'Chrome '+browser.version(),devices:gpu.devices.map(d=>d.deviceString),webgpu:gpu.featureStatus.webgpu}
 console.log(platform)
 fs.mkdirSync('output/playwright',{recursive:true})
 const server=http.createServer((req,res)=>{
   res.setHeader('content-type','text/html; charset=utf-8')
   if(req.url==='/nested/orbit/index.html')fs.createReadStream('dist/index.html').pipe(res)
   else{res.statusCode=404;res.end()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const file=pathToFileURL(path.resolve('dist/index.html')).href
 const urls=[file,'http://127.0.0.1:'+server.address().port+'/nested/orbit/index.html']
 try{
  for(const [i,url] of urls.entries()){
   const context=await browser.newContext({viewport:i?{width:1280,height:720}:{width:1920,height:1080},locale:i?'pt-BR':'en-US'})
   const page=await context.newPage()
   const errors=[]
   page.on('pageerror',e=>{errors.push(e);console.error(e)})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,300))})
   page.on('request',r=>{console.log(r.url().slice(0,140));if(r.url()!==url&&!r.url().startsWith('data:'))errors.push(r.url())})
   if(!i)await context.setOffline(true)
   await page.goto(url)
   await page.locator('#load.done').waitFor({timeout:16000})
   await page.waitForTimeout(565)
   await context.setOffline(true)
   if(i)await page.keyboard.press('Escape')
   else{
     await page.locator('#enter').waitFor({state:'visible',timeout:14500})
     await page.waitForTimeout(1330)
     const overview=await page.evaluate(()=>new Promise(resolve=>{
       const times=[]
       let start,previous
       function frame(t){
         if(!start)start=t
         if(previous)times.push(t-previous)
         previous=t
         if(t-start<3500)return requestAnimationFrame(frame)
         times.sort((a,b)=>a-b)
         resolve({n:times.length,fps:times.length*1000/(t-start),p95:times[Math.floor(times.length*.95)],max:times.at(-1)})
       }
       requestAnimationFrame(frame)
     }))
     console.log('Overview',overview)
     fs.writeFileSync('output/playwright/overview-fps.json',JSON.stringify(overview,null,2))
     fs.writeFileSync('output/playwright/platform.json',JSON.stringify(platform,null,2))
   }
   await page.locator('#enter').click()
   await page.locator('#skip').click()
   await page.locator('#scenarios').click()
   await page.locator('#scene-grazing').click()
   await page.waitForTimeout(1700)
   console.log(await page.locator('#dock').innerText())
   const check=await page.evaluate(()=>({lang:document.documentElement.lang,font:document.fonts.check('14px Manrope'),imgs:document.querySelectorAll('script[type="application/octet-stream"]').length}))
   console.log(check)
   if(errors.length||!check.font||check.imgs!==22||!check.lang.startsWith(i?'pt':'en'))throw Error(JSON.stringify(errors))
   await context.close()
  }
 }finally{await browser.close();server.close()}
})()