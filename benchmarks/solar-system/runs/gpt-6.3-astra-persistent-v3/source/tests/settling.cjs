const {chromium}=require('playwright'), fs=require('node:fs')
fs.mkdirSync('output/playwright',{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
   const page=await browser.newPage()
   let fail
   const error=new Promise((resolve,reject)=>{fail=reject})
   page.on('console',m=>{console.log(m.text());if(m.type()==='error')fail(Error(m.text()))})
   page.on('pageerror',e=>fail(e))
   await page.goto('http://localhost:5173/tests/settling.html')
   await Promise.race([error,page.waitForSelector('body[data-done]',{timeout:90000})])
   fs.writeFileSync('output/playwright/outcomes.json',await page.locator('body').innerText())
 }finally{await browser.close()}
})()