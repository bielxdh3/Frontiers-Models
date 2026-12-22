const {chromium}=require('playwright')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:false})
  try{
    const page=await browser.newPage({viewport:{width:+process.env.WIDTH||1600,height:+process.env.HEIGHT||900}})
    let fail
    const error=new Promise((resolve,reject)=>{fail=reject})
    page.on('pageerror',e=>fail(e))
    page.on('console',m=>{console.log(m.text());if(m.type()==='error')fail(m.text())})
    await page.exposeFunction('readyView',async(view)=>{await page.screenshot({path:'output/playwright/mat-'+view+'.png'});console.log(view)})
    await page.goto('http://localhost:5173/tests/material.html?shots='+process.argv.slice(2).join(','))
    await Promise.race([page.waitForSelector('body[data-complete]',{timeout:60000}),error])
  }finally{await browser.close()}
})()
