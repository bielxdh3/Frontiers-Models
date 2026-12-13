import {write} from './runner.mjs'
import {compare,labels,shot,references,preview} from './compare.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
export async function images(p,final=true){
 const poses={},items=[]
 fs.mkdirSync('verification/compare',{recursive:true})
 const order=[1,2,3,4,5,6,7,8,9,11,12,15,13,14,10]
 let stats
 for(let n of order){
    poses[n]=await p.evaluate(n=>bench.shot(n),n)
    const out=final?shot(n):'output/still'+n+'.png'
    let png=await p.screenshot({path:out,animations:'disabled'})
    const meta=await sharp(png).metadata()
    assert.equal(meta.width,1920);assert.equal(meta.height,1080)
    const size=576
    items.push({input:await sharp(png).resize(size).png().toBuffer(),top:Math.floor((n-1)/3)*324,left:(n-1)%3*size})
    if(n===14){
       stats=await p.evaluate(()=>bench.scene())
       write(final?'scene-stats.json':'gates/render-audit.json',stats)
       console.log('linked features',stats.high,'geometry',stats.renderer.invalid.slice(0,5),'materials',stats.materials.length)
    }
 }
 await sharp({create:{width:1728,height:1620,channels:3,background:'#111'}}).composite(items).png().toFile(final?'verification/gallery.png':'output/stills.png')
 assert.deepEqual(poses[5].pose,poses[10].pose)
 assert.deepEqual(poses[5].direction,poses[10].direction)
 if(final){
   write('camera-poses.json',poses)
   for(const [n,refs] of Object.entries(references))await compare([shot(n)],refs,'verification/compare/s'+n+'.png')
 }
 return stats
}
export function enforce(stats){
 const {cars,materials,flora,village,high,audio,renderer,lighting,world}=stats
 assert.equal(cars.length,6)
 assert.equal(new Set(cars.map(c=>c.model)).size,2)
 for(let c of cars)assert(c.triangles>=15000&&c.materials>=6&&c.wheelHubs.length===4&&c.steeringNode&&c.interiorMeshes>3)
 assert(world.poke<=.02&&world.edgeStep<=.15&&world.grade<=.14&&world.minRadius>=25&&world.bank<=12)
 assert.equal(renderer.invalid.length,0)
 assert(high.active&&high.csm.length>=3&&high.csm.every(o=>o.active&&Math.min(...o.size)>=2048))
 assert(high.renderSteps.every(p=>p.draws>0))
 assert(high.roadAnisotropy>=8&&high.samples>=2&&high.depth&&high.normalProjection&&high.toneMapping===4)
 for(const k of ['cliff','translucency','ao','tone','csm','wind','waves','blur','bloom'])assert(high.compiled.includes(k),'missing active shader '+k)
 assert(lighting.spotlights.every(o=>o.isSpot&&o.intensity>0))
 assert(village.units>=60&&Object.keys(village.types).length>=5&&Object.keys(village.tiers).length>=2)
 for(let s of ['canopy','shrub','cover'])assert(Object.values(flora).filter(o=>o.stratum===s&&o.z4>0&&o.alpha.file).length>=(s==='canopy'?4:1))
 for(let m of materials)for(let tex of [m.albedo,m.normal,m.rough]){
    assert(tex?.file&&Math.min(tex.width,tex.height)>=(m.source==='road'?2048:1024),'non-file or small texture on '+m.name)
 }
 assert(audio.bands.filter(b=>b.buffer&&b.loop&&b.mode==='load').length>=4&&audio.ai===5)
}
export async function sweep(p){
 const rows=[],sheets=[],length=await p.evaluate(()=>app.w.r.length)
 fs.mkdirSync('verification/sweep',{recursive:true})
 const stride=25,w=256,h=144,count=Math.ceil(length/stride)
 for(let l of [false,true]){
   const tiles=[]
   for(let i=0,s=0;s<length;i++,s+=stride){
     let {zone,height,image}=await p.evaluate(([s,l])=>bench.sweep(s,l),[s,l])
     let path='sweep/'+(l?'low':'high')+'-'+String(s).padStart(4,'0')+'.jpg'
     let raw=Buffer.from(image,'base64')
     fs.writeFileSync('verification/'+path,raw)
     const label=Buffer.from('<svg width="256" height="144"><rect x="0" y="121" width="113" height="23" fill="#071921cc"/><text x="6" y="137" style="font: 13px Arial" fill="white">'+(l?'L':'H')+'  Z'+zone+'   '+s+' m</text></svg>')
     const out=await sharp(raw).resize(w,h).composite([{input:label}]).jpeg({quality:92}).toBuffer()
     tiles.push({input:out,top:Math.floor(i/10)*h,left:(i%10)*w})
     rows.push({path,s,zone,height})
   }
   const height=h*Math.ceil(count/10)
   let input=await sharp({create:{width:w*10,height,channels:3,background:'#111'}}).composite(tiles).png().toBuffer()
   sheets.push({input,top:l?height:0,left:0})
   console.log('sweep',l?'low':'high',count)
 }
 await sharp({create:{width:w*10,height:2*h*Math.ceil(count/10),channels:3,background:'#111'}}).composite(sheets).png().toFile('verification/sweep-sheet.png')
 write('sweep.json',rows)
 assert(rows.length===2*count)
}
