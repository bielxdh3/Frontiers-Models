import {browser,open} from './browser.mjs'
import {serve} from './serve.mjs'
import sharp from 'sharp'
const server=await serve('dist'),b=await browser(),shots=[]
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('console',m=>console.log(m.text().slice(0,860)))
 p.on('pageerror',e=>console.error(e.stack))
 p.on('response',r=>{if(!r.ok())console.error(r.status(),r.url())})
 await p.addInitScript(()=>{window.__ALBA_TEST__=g=>{window.game=g;g.manual=true}})
 await p.goto(server.url)
 await p.waitForFunction(()=>window.game?.pipe!==undefined||document.getElementById('phase').textContent.includes('failed'),undefined,{timeout:90000})
 if(!await p.evaluate(()=>!!window.game.pipe))throw Error(await p.locator('#phase').textContent())
 const snap=async name=>{
  console.log(name,await p.evaluate(()=>{game.render(.016);return [game.phase,game.gpu.info.render.calls]}))
  await p.waitForTimeout(250)
  const png=await p.screenshot({path:'output/'+name+'.png'})
  const i=shots.length
  shots.push({input:await sharp(png).resize(768).png().toBuffer(),left:768*(i%2),top:432*Math.floor(i/2)})
 }
 await snap('main')
 await p.locator('[data-go="garage"]').click()
 await snap('garage')
 await p.locator('[data-go="setup"]').click()
 await snap('setup')
 await p.locator('[data-go="start"]').click()
 await p.evaluate(()=>game.advance(6,game.input.read()))
 await snap('count')
 await p.keyboard.down('w')
 await p.evaluate(()=>game.advance(5,game.input.read()))
 await snap('race')
 await p.keyboard.press('c')
 await snap('driver')
 console.log(await p.evaluate(()=>({sound:game.audio.stats().loops,speed:game.race.me.v,phase:game.phase})))
 console.log('frame sample',await p.evaluate(async ()=>{
   let frames=[]
   for(let i=0;i<34;i++){let t=performance.now();game.advance(.016,game.input.read());game.render(.016);await new Promise(done=>requestAnimationFrame(done));frames.push(Math.round(performance.now()-t))}
   return frames
 }))
}finally{
 if(shots.length)await sharp({create:{width:1536,height:432*Math.ceil(shots.length/2),channels:3,background:'#111'}}).composite(shots).png().toFile('output/smoke.png')
 await b.close();server.close()
}
