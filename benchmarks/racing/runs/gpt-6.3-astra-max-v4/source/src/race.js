import {clamp,mix,angle,wrap} from './track.js';
import {start,drive,pilot,dt} from './drive.js';
const {abs,min,max,sin,cos,hypot}=Math;
export const drivers=['You','M. Costa','F. Mori','S. Vega','A. Sena','L. Paz'];
export function inputs(keys,pad){
 const button=i=>pad?.buttons[i]?.value||0;
 let stick=pad?.axes[0]||0;
 if(abs(stick)<.09)stick=0;
 return {gas:max(+(keys.KeyW||keys.ArrowUp||0),button(7)),brake:max(+(keys.KeyS||keys.ArrowDown||0),button(6)),steer:clamp(+(keys.KeyD||keys.ArrowRight||0)- +(keys.KeyA||keys.ArrowLeft||0)+stick,-1,1),nitro:!!(keys.ShiftLeft||keys.ShiftRight||button(0)||button(2)||button(5))}
}
function forwardGap(t,a,b){return wrap(b.s-a.s+t.L/2,t.L)-t.L/2}
function navigate(t,c,others,level,time,pace,auto){
 let target=c.target,front=Infinity,free=Infinity,cap=Infinity;
 for(let b of others)if(b!==c){
  let d=forwardGap(t,c,b);
  if(abs(b.lane-target)<2.25&&d>0)front=min(front,d);
  if(abs(b.lane+target)<2.51)free=min(free,abs(d));
  if(d>0&&d<13&&abs(c.lane-b.lane)<2.23)cap=min(cap,b.v+(d-6.5)*1.5)
 }
 if(time>c.change&&front<17+level*2&&free>12&&time>1.5){
  c.target=-target;c.change=time+3.6;
 }
 c.aim+=clamp(c.target-c.aim,-dt*2.75,dt*2.75);
 const k=t.at(c.s+13).k;
 const desired=c.aim+clamp(k*24,-.67,.67);
 const u=pilot(t,c,desired,pace,auto&&(time<3||time>48&&time<51));
 if(c.v>cap){u.gas=0;u.brake=clamp((c.v-cap)*.36,0,1)}
 return u
}
function collision(t,c,d){
 if(abs(c.x-d.x)>5||abs(c.z-d.z)>5)return;
 let h=c.h+angle(d.h-c.h)*.5;
 let x=(d.x-c.x)*cos(h)+(d.z-c.z)*sin(h),z=(d.x-c.x)*sin(h)-(d.z-c.z)*cos(h);
 let dw=1.947-abs(x),dl=4.55-abs(z);if(dw<0||dl<0)return;
 const impulse=abs(c.v-d.v);
 if(dw<dl){
  let side=x<0?-1:1,bump=side*min((dw+.025)*10,3.6);
  c.side=min(4,max(-4,c.side-bump));d.side=min(4,max(-4,d.side+bump));
 }else{
  let q=(c.v-d.v)*.61;
  if(z*q>0){c.v-=q;d.v+=q}
  let correction=(z>0?1:-1)*min(.24,.51*dl);
  c.x-=sin(h)*correction;c.z+=cos(h)*correction;
  d.x+=sin(h)*correction;d.z-=cos(h)*correction
 }
 c.hit=max(c.hit,impulse,.62);d.hit=max(d.hit,impulse,.62)
}
export function progress(t,c,previous,now){
 if(c.finish)return;
 const count=t.checkpoints.length;
 if(abs(c.lane)>c.p.w+.1)c.dirty=true;
 const mark=c.next*t.L/count;
 if(previous<=mark&&c.s>mark){
  if(c.next%count===0){
   if(c.next===0||c.dirty){if(c.dirty)c.invalid++;c.dirty=false}
   else{
    const duration=now-c.lapStart;c.best=min(duration,c.best);c.lap++;
    if(c.lap===c.goal)c.finish=now
   }
   c.lapStart=now
  }
  c.next++
 }
 c.dist=c.s-c.invalid*t.L
}
export function race(t,config,s=0){
 let cars=[];
 for(let id=0;id<6;id++){
  const slot=id===0?5:id-1,side=slot%2===0?-1:1;
  const spawn=s-4-slot*4;
  let c=start(t,spawn,side*1.85,id);
  Object.assign(c,{aim:c.lane,target:c.lane,change:0,goal:config.laps,lap:0,lapStart:0,best:Infinity,next:0,dirty:false,invalid:0,finish:0,dist:spawn});
  cars.push(c)
 }
 let state={cars,time:0,passes:[],peakOff:0,boost:false,maxSlip:0,impacts:0};
 const order=new Map();
 function step(input,auto=false){
  state.time+=dt;
  let time=state.time;
  const before=cars.map(c=>c.s);
  for(let c of cars){
   const level=config.difficulty,pace=c.id?[.862,.973,1.041][level]*[1,.963,1.012,1.039,.995,1.061][c.id]:1.065;
   let u=!c.id&&!auto?input:navigate(t,c,cars,level,time,pace,auto&&!c.id);
   if(c.finish)u={brake:c.v>2?.2:0};
   c.gas=u.gas;
   drive(t,c,u);state.peakOff=max(state.peakOff,c.off,c.stuck);
   if(!c.id){
    if(c.hit>.25&&!state.touching)state.impacts++;
    state.touching=c.hit>.25;state.maxSlip=max(state.maxSlip,abs(c.slip));if(c.boost)state.boost=true
   }
  }
  for(let i=0;i<cars.length;i++){
   let c=cars[i];progress(t,c,before[i],time);
   for(let j=0;j<i;j++){
    let d=cars[j];if(!c.finish&&!d.finish)collision(t,c,d);
    const key=i*6+j,gap=c.s-d.s;
    if(abs(gap)>2.4){
     let prev=order.get(key);
     if(prev&&prev*gap<0&&time>1&&!c.finish&&!d.finish&&abs(gap)<5)
      state.passes.push({at:time,passer:gap>0?i:j,passed:gap>0?j:i});
     order.set(key,gap)
    }
   }
  }
 }
 function rank(){return cars.slice().sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.dist-a.dist)}
 function summary(){
  return {time:state.time,boost:state.boost,peakOff:state.peakOff,impacts:state.impacts,peakSlip:state.maxSlip,passes:state.passes,vehicles:cars.map(c=>({id:c.id,lap:c.lap,s:c.s,invalid:c.invalid,finish:c.finish,best:c.best,resets:c.violations}))}
 }
 return {state,step,rank,summary}
}
