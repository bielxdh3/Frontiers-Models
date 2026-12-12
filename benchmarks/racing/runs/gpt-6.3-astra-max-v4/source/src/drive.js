import {mix,wrap,clamp,angle,smooth} from './track.js';
const {min,max,abs,sin,cos,atan2,hypot,sqrt,tan,sign}=Math;
export const dt=1/120,base=2.68, mounts=[[-.81,-1.34],[.81,-1.34],[-.81,1.34],[.81,1.34]];
export function start(t,s=-26,lane=-1.85,id=0){
 const p=t.at(s,lane);
 const car={id,s,lane,x:p.x,z:p.z,y:t.surface(p.x,p.z,s),h:p.h,steer:0,v:0,spin:0,slip:0,nitro:1,boost:false,yaw:0,roll:0,pitch:0,acc:0,p,off:0,stuck:0,violations:[],gear:1,rpm:1100,shift:0,hit:0,side:0,dist:s,contacts:[],surface:'road',valid:s,wall:0};
 contact(t,car);return car
}
function contact(t,c){
 let H=c.contacts;
 for(let i=0;i<4;i++){
  const [x,z]=mounts[i];
  H[i]=t.surface(c.x+x*cos(c.h)-z*sin(c.h),c.z+x*sin(c.h)+z*cos(c.h),c.s-z);
 }
 let y=(H[0]+H[1]+H[2]+H[3])*.25;
 c.y=max(y,t.surface(c.x,c.z,c.s));
 c.grade=Math.atan((H[0]+H[1]-H[2]-H[3])/(2*base));
 c.bank=Math.atan((H[1]+H[3]-H[0]-H[2])/3.24);
 return Number.isFinite(c.y)&&H.every(a=>abs(a-c.y)<1.5)
}
export function lock(v){return min(.54,Math.atan(2.68*16/max(64,v*v))+.012)}
export function drive(t,c,input){
 let {gas=0,brake=0,steer=0,nitro=false}=input;
 const v=c.v,speed=abs(v),limit=c.p.w+1.28,off=abs(c.lane)>c.p.w;
 c.hit*=.94;c.wall=max(0,c.wall-dt);
 c.surface=off?(t.zone(c.s)===1?'sand':'dirt'):abs(c.lane)>c.p.w-.42?'curb':'road';
 c.boost=nitro&&gas>.1&&c.nitro>.002&&v>2;
 c.nitro=clamp(c.nitro+dt*(c.boost?-.216:speed>17&&!off&&!nitro?.023+abs(c.slip)*.24:0),0,1);
 c.steer+=((steer*lock(speed))-c.steer)*dt*mix(9,6,smooth(15,32,speed));
 const gearSpeed=[0,11,19,26,33,39,46];
 let old=c.gear;
 if(v>gearSpeed[c.gear]&&c.gear<6)c.gear++;
 if(v<gearSpeed[c.gear-1]-2&&c.gear>1)c.gear--;
 if(old!==c.gear)c.shift=.105;
 c.shift=max(0,c.shift-dt);
 c.rpm+=dt*21*(min(8290,max(1030+gas*800,8100*speed/gearSpeed[c.gear]))-c.rpm);
 const top=c.boost?46.8:42;
 c.acc=gas*(c.shift>0?1:1-.37*smooth(8,42,v))*(c.boost?8.64:7.2)*(1-smooth(top-2,top,v))-brake*(v>.4?12.5:3.1*smooth(-9,-5,v))-.00125*v*speed-9.81*c.grade-(off?.47:.016)*v;
 c.v=clamp(v+c.acc*dt,-9,46.8);
 if(!gas&&!brake&&abs(c.v)<.5)c.v=0;
 const demand=v*v*tan(c.steer)/base;
 const drift=smooth(8,14,abs(demand))*(brake*.8+gas*.22);
 const grip=(off?7.8:15.6)-drift*2.1;
 const lateral=clamp(demand,-grip,grip);
 c.slip+=(sign(demand)*smooth(9,17,abs(demand))*(.022+.19*drift)-c.slip)*dt*4.6;
 // Bicycle with a rolling rear contact. Front slip limits the path curvature.
 const omega=speed>.02?lateral/v:0;
 c.yaw+=(omega-c.yaw)*dt*(13-4*drift);
 let h=c.h, newH=h+c.yaw*dt;
 c.side*=.971;
 const dx=sin(h-c.slip)*v*dt+cos(h)*c.side*dt,dz=-cos(h-c.slip)*v*dt+sin(h)*c.side*dt;
 c.x+=dx+(sin(newH)-sin(h))*base*.5;
 c.z+=dz-(cos(newH)-cos(h))*base*.5;c.h=newH;
 c.spin+=v*dt/.342;
 c.roll+=(lateral*.00295-c.roll)*dt*7;c.pitch+=(-c.acc*.004-c.pitch)*dt*6;
 let p=t.nearest(c.x,c.z,c.s);c.p=p;c.s=p.s;
 const rel=angle(c.h-p.h),bound=limit-.92-1.2*abs(sin(rel));
 c.lane=p.d;
 if(abs(p.d)>limit+1.7){reset(t,c,'tunnel');return}
 if(abs(p.d)>bound){
  const side=sign(p.d),impact=max(0,side*(v*sin(rel)+c.side));
  let delta=side*bound-p.d;
  c.x+=cos(p.h)*delta;c.z+=sin(p.h)*delta;c.lane=side*bound;
  c.v*=1-min(.55,impact*.018+.002);
  c.hit=max(c.hit,impact);c.wall=.1;
  c.side=-side*min(4,impact*.26+.65);c.h-=rel*.32;c.yaw*=.63;
 }
 c.off=off?c.off+dt:0;c.stuck=(speed<1&&gas>.5)?c.stuck+dt:0;
 if(!contact(t,c))reset(t,c,'surface');
 else if(c.off>3||c.stuck>3)reset(t,c,'stuck');
 else if(!off)c.valid=c.s
}
function reset(t,c,why){
 c.violations.push({why,s:c.s});
 let last=start(t,c.valid,0,c.id);delete last.violations;Object.assign(c,last)
}
export function pilot(t,c,lane=0,pace=1,boost=false) {
 const v=max(0,c.v),look=clamp(5+.39*v,6,20),p=t.at(c.s+look,lane),
 target=atan2(p.x-c.x,c.z-p.z),err=angle(target-c.h),
 wanted=Math.atan(2*base*sin(err)/look)+.25*angle(t.at(c.s+look*.42).h-c.h);
 let speed=27.15*pace;
 for(let u=0;u<=92;u+=6){
  let r=t.row(Math.round((c.s+u)/t.ds));
  speed=min(speed,sqrt((13.4*pace*pace)/max(.0001,abs(r.k))+max(0,u-12)*16));
 }
 return {steer:clamp(wanted/lock(v),-1,1),gas:clamp((speed-v)*.7,0,1),brake:clamp((v-speed)*.52,0,1),nitro:boost}
}

