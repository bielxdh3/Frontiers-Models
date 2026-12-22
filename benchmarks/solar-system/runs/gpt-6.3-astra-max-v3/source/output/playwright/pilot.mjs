import {chromium} from 'playwright'
const c=await chromium.launch({headless:false,channel:'chrome',args:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
try{
const p=await c.newPage({viewport:{width:1440,height:810}})
p.on("console",m=>console.log(m.text().slice(0,1700)))
p.on("pageerror",e=>console.log(e))
await p.goto('http://127.0.0.1:5173/output/playwright/pilot.html')
await p.waitForFunction(()=>window.shot||document.title==='fail')
if(await p.title()!=='fail')for(let k of ['home',-2.2,3,5,6,0,4,11,16]){
 await p.evaluate(k=>window.shot(k),k)
 await p.waitForTimeout(120)
 await p.screenshot({path:'output/playwright/test'+k+'.png'})
}
}finally{await c.close()}
