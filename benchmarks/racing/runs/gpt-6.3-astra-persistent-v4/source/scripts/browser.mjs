import {chromium} from 'playwright'
import {resolve,dirname} from 'node:path'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
export async function browser(){
 if(!existsSync(chromium.executablePath())){
   const cli=resolve(dirname(createRequire(import.meta.url).resolve('playwright/package.json')),'cli.js')
   execFileSync(process.execPath,[cli,'install','chromium'],{stdio:'inherit'})
 }
 return chromium.launch({channel:'chromium',headless:true,args:['--ignore-gpu-blocklist','--enable-gpu','--disable-frame-rate-limit','--disable-gpu-vsync','--force_high_performance_gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--autoplay-policy=user-gesture-required','--enable-precise-memory-info','--js-flags=--expose-gc',...(process.platform==='win32'?['--use-angle=d3d11']:[])]})
}
export async function open(b,url,width=1920,height=1080){
 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1})
 const log=[]
 page.on('pageerror',error=>{log.push('exception '+error.stack);console.error(log.at(-1))})
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')log.push(m.type()+' '+m.text());if(m.type()!=='debug')console.log(m.text().slice(0,3600))})
 page.on('response',r=>{if(r.status()>=400)console.error(r.url(),r.status())})
 page.on('requestfailed',r=>log.push('request '+r.url()))
 page.errors=log
 await page.goto(url)
 return page
}
