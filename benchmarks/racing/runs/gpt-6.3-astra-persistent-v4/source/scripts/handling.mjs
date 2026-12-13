import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createWorld,validateWorld} from '../src/ground.js'
import {spawn,drive,STEP,keyAxes,chase} from '../src/drive.js'
import {pilot} from './pilot.mjs'
const world=createWorld(JSON.parse(fs.readFileSync('track.json'))),r=world.r
const report={world:validateWorld(world),directions:{},laps:[]}
for(let code of ['KeyD','KeyA','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Control']){
  let c=spawn(world,38,0)
  let keys=new Set(['KeyW'])
  for(let i=0;i<342;i++)drive(world,c,keyAxes(keys))
  const before=c.v
  keys.add(code)
  for(let i=0;i<72;i++)drive(world,c,keyAxes(keys))
  const yaw=c.h-r.pose(c.s).h
  let k=code==='KeyD'||code==='ArrowRight'?1:code==='KeyA'||code==='ArrowLeft'?-1:0
  if(k)assert(c.l*k>.35&&yaw*k>.03&&c.barriers===0)
  report.directions[code]={right:c.l,clockwise:yaw,speed:c.v,accel:(c.v-before)/.6,meter:c.tank}
}
for(let s of ['ShiftLeft','ShiftRight']){
  assert(report.directions[s].accel>report.directions.Control.accel*1.15)
  assert(report.directions[s].meter<.95)
}
for(let type of [0,1]){
  let c=spawn(world,0,0,0,type),time=0,shoulder=0,minCam=Infinity,cam={},bend=[],trace=[]
  for(let i=0;i<120*180&&c.odo<r.length;i++){
    const input=pilot(world,c)
    drive(world,c,input)
    time+=STEP
    if(i%4===0)minCam=Math.min(minCam,chase(world,c,cam,STEP*4).clearance)
    if(i%60===0)trace.push([c.s,c.l,c.v*3.6,input.axis,c.barriers,c.slip].map(n=>+n.toFixed(2)))
    if(Math.abs(r.at(c.i).k)>1/40)bend.push(c.v*3.6)
    shoulder=Math.max(Math.abs(c.l),shoulder)
  }
  fs.writeFileSync('output/line'+type+'.json',JSON.stringify(trace))
  const lap={type,time,meters:c.odo,maxLateral:shoulder,barriers:c.barriers,minCam,bendMin:Math.min(...bend),bendMax:Math.max(...bend),resets:c.events,wheelChecks:c.checks,maxWheelError:c.worst,minChassisGap:c.minClear}
  report.laps.push(lap)
  console.log(lap)
  assert(c.odo>=r.length&&c.barriers===0&&c.events.length===0&&shoulder<4.5)
  assert(lap.bendMin>=75&&lap.bendMax<=95&&time>=105&&time<=150)
}
report.boost=[]
for(const type of [0,1]){
  const top=[]
  for(const boost of [false,true]){
    const c=spawn(world,0,0,0,type)
    c.v=type?43:44
    c.gear=6
    for(let i=0;i<504;i++)drive(world,c,{axis:0,throttle:1,brake:0,boost})
    top.push(c.v*3.6)
    assert(c.barriers===0&&c.events.length===0)
    if(boost){
      const spent=c.tank
      for(let i=0;i<120;i++)drive(world,c,{axis:0,throttle:1,brake:0,boost:false})
      assert(c.tank>spent)
    }
  }
  const bonus=top[1]-top[0]
  assert(bonus>=15&&bonus<=20)
  // Drive into the continuous seaward barrier at boosted speed. Check the
  // swept half-width as well as the centre on every 1/120 second step.
  const test=spawn(world,15,0,0,type)
  test.v=top[1]/3.6;test.gear=6
  let worst=-Infinity,touched=false
  for(let i=0;i<164;i++){
    drive(world,test,{axis:touched?.62:-1,throttle:1,brake:0,boost:true})
    touched||=test.barriers>0
    const h=test.h-r.pose(test.s).h
    const extent=.963*Math.abs(Math.cos(h))+test.m.length/2*Math.abs(Math.sin(h))
    worst=Math.max(worst,Math.abs(test.l)+extent-world.limit(test.s,Math.sign(test.l)))
  }
  assert(touched&&test.events.length===0&&worst<.002)
  report.boost.push({type,cruise:top[0],boosted:top[1],bonus,wallTouches:test.barriers,maxRailOverlap:worst})
}
console.log(report.directions)
fs.mkdirSync('verification/gates',{recursive:true})
fs.writeFileSync('verification/gates/handling.json',JSON.stringify(report,null,2))
