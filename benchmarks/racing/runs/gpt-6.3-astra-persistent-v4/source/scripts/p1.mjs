import {build} from 'esbuild'
import fs from 'node:fs'
import {browser,open} from './browser.mjs'
import {serve} from './serve.mjs'
import {compare,preview} from './compare.mjs'
await build({entryPoints:['scripts/p1.js'],bundle:true,format:'esm',outfile:'output/p1.js'})
fs.writeFileSync('output/p1.html','<!doctype html><head><link rel="icon" href="data:,"></head><body style="margin:0"><script type="module" src="p1.js"></script>')
const b=await browser(),server=await serve()
try{
 const p=await open(b,server.url+'/output/p1.html')
 await p.waitForFunction(()=>!!window.p1)
 console.log(await p.evaluate(()=>p1))
 await p.screenshot({path:'verification/gates/p1-drive.png'})
 await p.evaluate(()=>window.map())
 let path='verification/gates/p1-s12.png'
 await p.screenshot({path})
 await compare([path],[2],'verification/gates/p1-compare.png',960)
 await preview('verification/gates/p1-compare.png','output/map.png',1600)
}finally{await b.close();server.close()}
