import {launch,write,raceStart,grid} from './runner.mjs'
import assert from 'node:assert/strict'
const {p,issues,close}=await launch()
try{
 await p.evaluate(()=>app.render())
 await p.screenshot({path:'output/menu.png'})
 await raceStart(p);await grid(p)
 let v=await p.evaluate(()=>({cars:bench.carAudit(),world:bench.validation(),engine:app.audio.stats().loops}))
 assert(v.cars.length===6&&v.engine===28)
 await p.keyboard.press('c')
 await p.evaluate(()=>app.render())
 console.log('single scene',v.cars.length,v.engine,'loops')
 assert.deepEqual(issues,[])
 write('gates/p5-console.json',issues)
}finally{await close()}
