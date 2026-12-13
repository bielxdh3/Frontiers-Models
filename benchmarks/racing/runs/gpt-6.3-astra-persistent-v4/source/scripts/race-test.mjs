import fs from 'node:fs'
import {createWorld,validateWorld} from '../src/ground.js'
import {Race} from '../src/competition.js'
import {pilot} from './pilot.mjs'
import {clamp} from '../src/route.js'
const w=createWorld(JSON.parse(fs.readFileSync('track.json')))
console.log(validateWorld(w))
for(let difficulty of [1,2,0]){
 const race=new Race(w,{type:difficulty===2?1:0,difficulty,livery:0,laps:3})
 for(let n=0;n<120*480&&!race.me.finished;n++){
    let c=race.me
    const inputs=pilot(w,c,0,.99)
    if(c.v>20&&race.time<11)inputs.boost=true
    race.step(inputs)
 }
 const a=race.audit()
 fs.writeFileSync('output/test-'+difficulty+'.json',JSON.stringify(a,null,2))
 console.log(difficulty,a.time,a.passes.filter(x=>x.by&&x.of).length,'AI passes',a.cars.map(c=>[c.id,Math.round(c.odo),c.barriers,c.contacts,c.resets.length,c.minimumClearance.toFixed(3),c.maxStuck.toFixed(1),c.lapTimes.length,c.checkpoint]))
}
