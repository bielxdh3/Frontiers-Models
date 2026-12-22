const { chromium } = require('playwright')
const fs = require('node:fs'), path=require('node:path')
const host = require('node:http').createServer((req,res)=>{
 const filename = decodeURIComponent(req.url.slice(1))
 if(/^brief\/refs\/(open|ui)\/[\w.-]+$/.test(filename))return fs.createReadStream(filename).pipe(res)
 res.setHeader('Content-Type','text/html');res.end('<title>WebGPU adapter check</title>')
})
host.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
 const page=await browser.newPage({viewport:{width:1620,height:1000}})
 await page.goto('http://127.0.0.1:'+host.address().port)
 console.log(await page.title(),browser.version(),await page.evaluate(async()=>{
  const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if(!a)return null;
  const d=await a.requestDevice()
  const {vendor,architecture,device,description,isFallbackAdapter}=a.info
  const result={vendor,architecture,device,description,isFallbackAdapter,features:[...a.features],maxBuffer:a.limits.maxBufferSize,device:!!d};d.destroy();return result
 }))
 const session = await browser.newBrowserCDPSession()
 const {gpu}=await session.send('SystemInfo.getInfo')
 console.log(gpu.devices.map(d=>d.deviceString),gpu.featureStatus.webgpu)
 const open=fs.readdirSync('brief/refs/open')
 for(let i=0;i<open.length;i+=6){
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(3,540px);background:#16161a;color:#fff;font:17px Arial;text-align:center}img{display:block;width:538px;height:470px;object-fit:contain;background:black;margin:1px auto}</style>'+open.slice(i,i+6).map(f=>'<div><img src="/brief/refs/open/'+f+'">'+f+'</div>').join(''))
 await page.screenshot({path:'output/playwright/study-'+i+'.png'})
 }
 }finally{await browser.close();host.close()}
})