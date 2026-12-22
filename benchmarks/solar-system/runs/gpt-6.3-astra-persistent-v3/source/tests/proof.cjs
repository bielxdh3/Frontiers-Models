const {chromium}=require('playwright'), fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const page=await browser.newPage({viewport:{width:1300,height:800}})
  let fail
  const error=new Promise((resolve,reject)=>{fail=reject})
  page.on('pageerror',e=>fail(e))
  page.on('console',m=>{console.log(m.text());if(m.type()==='error')fail(m.text())})
  await page.exposeFunction('frameReady',async(name,index)=>{
    if(index===5||name==='birth'&&index===2)await page.screenshot({path:'output/playwright/'+name+'-'+index+'.png'})
  })
  await page.goto('http://localhost:5173/tests/impact.html')
  await Promise.race([page.waitForSelector('body[data-ready]',{timeout:80000}),error])
  fs.writeFileSync('output/playwright/physics.json',await page.locator('pre').innerText())
 }finally{await browser.close()}
})()