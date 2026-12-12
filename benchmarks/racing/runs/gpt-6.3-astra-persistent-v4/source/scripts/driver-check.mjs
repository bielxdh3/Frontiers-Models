import {robot} from './test-driver.js'
import {createWorld} from '../src/ground.js'
import {Race} from '../src/competition.js'
import fs from 'node:fs'
let w=createWorld(JSON.parse(fs.readFileSync('track.json')))
let race=new Race(w,{type:0,livery:0,difficulty:1,laps:3})
let events=[],c=race.me,maxSlip=0,prev=0
for(let i=0;i<120*155&&!c.lapTimes.length;i++){
 race.step(robot(race))
 maxSlip=Math.max(c.slip,maxSlip)
 if(c.impact||c.slip>.24&&race.time>prev+4){
   events.push({time:race.time,slip:c.slip,impact:c.impact,forward:c.v,s:c.s});prev=race.time
 }
}
console.log({lap:c.lapTimes,events:events.slice(0,9),maxSlip,barriers:c.barriers,contacts:c.contacts,off:c.maxOff,passes:race.passes.length,resets:c.events})
