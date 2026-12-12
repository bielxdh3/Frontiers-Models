import {build} from 'esbuild'
import sharp from 'sharp'
import fs from 'node:fs'
import {browser,open} from './browser.mjs'
import {serve} from './serve.mjs'
import {compare,preview} from './compare.mjs'
await build({entryPoints:['scripts/stage.js'],bundle:true,format:'esm',outfile:'output/stage.js'})
fs.writeFileSync('output/stage.html','<!doctype html><head><base href="/"><link rel="icon" href="data:,"><style>canvas{width:100vw;height:100vh;display:block}body{margin:0}</style></head><body><script type="module" src="output/stage.js"></script>')
const b=await browser(),server=await serve()
try{
 const p=await open(b,server.url+'/output/stage.html')
 await Promise.race([p.waitForFunction(()=>!!window.stage,undefined,{timeout:60000}),new Promise((_,fail)=>p.once('pageerror',fail))])
 console.log(await p.evaluate(()=>stage.validation))
 const shots=process.argv.slice(2)
 for(let name of shots){
   const [tag,...options]=name.split('-')
   let type=+options.includes('rs'),night=options.includes('night'),full=options.includes('full')
   let detail=await p.evaluate(([tag,params])=>window.frame(tag,params),[tag,{type,night,...(full?{steer:.529}:{})}])
   console.log(name,JSON.stringify(detail))
   let path='verification/gates/'+name+'.png'
   await p.screenshot({path})
   await preview(path,'output/'+name+'.png',1120)
 }
 if(shots.length>0){
 const comps=[]
 for(const [i,n] of shots.entries())comps.push({input:await sharp('output/'+n+'.png').resize(800,450).png().toBuffer(),top:450*Math.floor(i/2),left:800*(i%2)})
 await sharp({create:{width:1600,height:Math.ceil(shots.length/2)*450,channels:3,background:'#111'}}).composite(comps).png().toFile('output/sheet.png')
 }
 if(shots.includes('shore')&&shots.includes('chase')){
  await compare(['verification/gates/chase.png','verification/gates/shore.png','verification/gates/shore.png'],[1,2,4],'verification/gates/p3-compare.png',800)
  fs.writeFileSync('verification/gates/p3-stats.json',JSON.stringify(await p.evaluate(()=>stage.validation),null,2))
 }
 if(shots.includes('hero')&&shots.includes('hero-rs')){
  const stats=await p.evaluate(()=>({world:stage.validation,cars:clearanceTest()}))
  fs.writeFileSync('verification/gates/p2-stats.json',JSON.stringify(stats,null,2))
  for(let car of stats.cars){console.log(car.model,car.minGap);if(car.minGap<.004)throw Error('wheel tub clearance')}
  await compare(['verification/gates/hero.png','verification/gates/hero-rs.png'],[11,11],'verification/gates/p2-compare.png',960)
 }
 if(shots.includes('town-night')&&shots.includes('bridge')){
   const v=await p.evaluate(()=>({validation:stage.validation,tiers:stage.w.buildings.reduce((a,b)=>(a[b.tier]=(a[b.tier]||0)+1,a),{}),lampCount:stage.pipe.lamps.length,projectors:stage.pipe.nightRig.spots.map(s=>s.intensity),props:stage.w.props.length}))
   console.log(v)
   fs.writeFileSync('verification/gates/p4-stats.json',JSON.stringify(v,null,2))
   await compare(['cliff','town','woods','bridge'].map(n=>'verification/gates/'+n+'.png'),[2,5,10,14],'verification/gates/p4-compare.png',720)
 }
 if(p.errors.some(line=>line.startsWith('error')||line.startsWith('exception')))throw Error('Browser errors, see above')
}finally{await b.close();server.close()}
