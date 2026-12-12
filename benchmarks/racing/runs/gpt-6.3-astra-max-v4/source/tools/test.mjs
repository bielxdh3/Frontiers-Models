import data from '../track.json' with {type:'json'};
import {circuit,angle} from '../src/track.js';
import {dt,drive,start,pilot} from '../src/drive.js';
import assert from 'node:assert/strict';
export function handling(){
 const t=circuit(data),world=t.validateWorld();
 const control=(steer,nitro=false)=>{
  let c=start(t,10,0);
  for(let i=0;i<450;i++)drive(t,c,{gas:1,steer:i>=378?steer:0,nitro:nitro&&i>=378});
  return {lane:c.lane,yaw:angle(c.h-c.p.h),speed:c.v,charge:c.nitro}
 };
 const tests={D:control(1),A:control(-1),W:control(0),Shift:control(0,true)};
 assert(tests.D.lane>.5&&tests.D.yaw>0&&tests.A.lane<-.5&&tests.A.yaw<0);
 assert(tests.Shift.charge<1&&tests.Shift.speed>tests.W.speed);
 let c=start(t,0,0),time=0,error=0,tight=[];
 while(c.s<t.L&&time<180){
  drive(t,c,pilot(t,c,0,1.04));time+=dt;
  error=Math.max(error,Math.abs(c.lane));
  if(Math.abs(c.p.k)>1/40)tight.push(c.v*3.6)
 }
 const result={world,tests,time,progress:c.s,maxDeviation:error,cornerKmh:[Math.min(...tight),Math.max(...tight)],resets:c.violations};
 console.log(result);
 assert(c.s>=t.L&&time>105&&time<150&&error<4.5&&!c.violations.length&&Math.min(...tight)>=75&&Math.max(...tight)<=95);
 return result
}
if(process.argv[1]?.endsWith('test.mjs'))handling();
