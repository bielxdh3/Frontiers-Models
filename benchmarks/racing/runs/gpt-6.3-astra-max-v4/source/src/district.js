import * as T from 'three';
import {V} from './render.js';
import {box,rod,mesh,patch,batch} from './model.js';
const {cos,sin,abs,PI,hypot}=Math;
export function district(t,scene,A,P,night){
 const {rng,place,instance,finish,anchor,stone,wood,metal,teal,red,ivory,concrete,bulb,sprout,rockMesh}=P;
 const houses=[],lamps=[],lightWindows=[],asphalt=A.pbr('curb',.48),roof=A.pbr('roof',1.84,{side:T.DoubleSide}),brick=A.pbr('brick',1.34);
 const blue=new T.MeshStandardMaterial({color:0x37677a}),lampPost=new T.MeshStandardMaterial({color:0x243335,metalness:.56});
 function block(n){
  // Local +Z faces the street. Deep plinths support the facade across the slope.
  let unit=new T.Group(),floors=[2,3,2,3,2,3][n],eave=floors*3+.37,W=[9.1,9.7,9.4,8.9,9.6,9.55][n],D=7.31;
  const shutter=[teal,blue,wood,teal,red,blue][n];
  const wall=A.pbr(n===2?'brick':'plaster',2.5,{color:[0xffd294,0xffa683,0xfff7dd,0xebdec8,0xf9c763,0xe5f4ef][n]});
  wall.customProgramCacheKey=()=> 'dado';wall.onBeforeCompile=s=>{
   s.vertexShader='varying float ht;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nht=position.y;');
   s.fragmentShader='varying float ht;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.56+.44*smoothstep(.0,1.4,ht);')
  };
  const dark=new T.MeshStandardMaterial({color:0x263941,roughness:.21,metalness:.34});
  const lit=dark.clone();lightWindows.push(lit);
  box(unit,brick,0,-1.57,0,W+.16,3.69,D+.09);
  box(unit,wall,0,eave*.5,0,W,eave,D);
  for(let d of [-1,1]){
   box(unit,ivory,0,eave,d*D*.5,W+.46,.19,.38);
   for(let j=0;j<3;j++){
    const x=(j-1)*W*.305,z=d*D*.5;
    for(let f=0;f<floors;f++){
     let door=f===0&&j===1,h=door?2.16:1.42,y=door?1.41:f*3+1.68,w=door?1.41:1.04;
     box(unit,door?wood:(f+j+n)%3?lit:dark,x,y,z+d*.032,w,h,.058);
     for(let k of [-1,1]){
      box(unit,ivory,x+k*(w*.5+.069),y,z+d*.116,.136,h+.18,.22);
      box(unit,ivory,x,y+k*(h/2+.079),z+d*.13,w+.4,.155,.29);
      if(!door){
       box(unit,shutter,x+k*.917,y,z+d*.132,.44,h+.041,.105);
       for(let b=0;b<4;b++)box(unit,shutter,x+k*.917,y-.48+.316*b,z+d*.203,.421,.049,.051)
      }
     }
     if(door){
      for(let a=0;a<3;a++)box(unit,stone,x,.12-a*.155,z+d*(.281+.267*a),2.08,.34,.36);
      box(unit,metal,.486,y,z+d*.09,.063,.25,.069);
     }else{
      box(unit,ivory,x,y,z+d*.094,.045,h,.059);
      box(unit,ivory,x,y+.189,z+d*.093,w,.049,.068);
     }
     if(f===1&&(n%2||j===1)){
      box(unit,concrete,x,y-.982,z+d*.57,2.37,.187,1.17);
      box(unit,lampPost,x,y-.14,z+d*1.082,2.31,.065,.056);
      for(let a=-5;a<=5;a++)box(unit,lampPost,x+a*.22,y-.543,z+d*1.082,.029,.84,.031);
      for(let a of [-1,1])box(unit,lampPost,x+a*1.11,y-.14,z+d*.615,.042,.049,.944)
     }
    }
   }
   if(n===1||n===4||n===0){
    for(let a=-7;a<=7;a++)box(unit,a%2===0?(n?red:teal):ivory,a*.522,2.957,d*4.287,.524,.088,1.55).rotation.x=d*.32;
   }
   // Trim and windows continue around the returns.
   for(let f=0;f<floors;f++)for(let a of [-1,1]){
    box(unit,ivory,d*(W/2+.055),1.7+3*f,a*1.7,.128,1.77,1.27);
    box(unit,(f+n)%2?lit:dark,d*(W/2+.14),1.7+3*f,a*1.7,.057,1.54,1.09);
    box(unit,shutter,d*(W/2+.15),1.7+3*f,a*1.7+.794,.08,1.57,.451)
   }
   const e=D/2+.352,rise=n===2?1.84:1.316;
   patch(unit,roof,[[[-W/2-.42,eave,d*e],[W/2+.42,eave,d*e]],[[-W/2-.42,eave+rise,0],[W/2+.42,eave+rise,0]]]);
   const tri=new T.Shape();tri.moveTo(-D*.5,0);tri.lineTo(0,rise);tri.lineTo(D*.5,0);
   mesh(unit,wall,new T.ShapeGeometry(tri),d*W*.5,eave,0).rotation.y=d*PI/2
  }
  box(unit,stone,2.91,eave+1.23,-1.35,.699,2.67,.699);
  box(unit,ivory,2.91,eave+2.53,-1.35,.928,.133,.928);
  return batch(unit)
 }
 const designs=Array.from({length:6},(_,i)=>block(i));
 const square=1328;
 for(let tier=0;tier<2;tier++)for(let side of [-1,1])for(let s=1129+tier*6;s<1764;s+=13.17){
  if(!tier&&side===-1&&abs(s-square)<32)continue;
  if((abs(s-1234)<9||abs(s-1545)<9)&&tier===0)continue;
  let d=side*(15.04+tier*13.8+rng()*.58),p=t.at(s,d),radius=6.14,n=Math.floor(rng()*6);
  if(houses.some(a=>hypot(p.x-a.x,p.z-a.z)<a.radius+radius+.07))continue;
  let ob=place(s,d,'house',radius,1,true);if(!ob)continue;
  ob.tier=tier;ob.style=n;houses.push(ob);
  instance(ob,designs[n],-side*PI/2)
 }
 const towerBase=place(square,-17.5,'lighthouse',3.9,1,true),tower=anchor(towerBase);
 const pale=A.pbr('plaster',2.2,{color:0xfff5de});
 rod(tower,pale,[0,-4,0],[0,18,0],3.51,2.056,24);
 for(let [y,r] of [[8,2.76],[15.5,2.35],[17.6,2.67]])rod(tower,red,[0,y,0],[0,y+.71,0],r,r,24);
 rod(tower,bulb,[0,18,0],[0,21,0],1.59,1.59,16);
 for(let j=0;j<16;j++){
  let x=2.55*sin(j*PI/8),z=2.55*cos(j*PI/8);
  rod(tower,lampPost,[x,18,z],[x,19.18,z],.044);rod(tower,lampPost,[x*.63,18,z*.63],[x*.63,21,z*.63],.088)
 }
 rod(tower,red,[0,21,0],[0,23,0],2.17,.22,24);
 for(let i=1;i<6;i++)box(tower,blue,2.92-.162*i,2.49*i,0,.41,1.24,.75);
 batch(tower);
 for(let a of [-1,1]){
  for(let j=0;j<3;j++)sprout(square+15*a,-10-j*5.7,j%2?'palm':'olive',.83+rng()*.33);
 }
 // Continuous verge ribbons, rail posts and bridge abutments.
 function strip(a,b,side,offset,w,low,h,mat,deck=false){
  const parent=new T.Group(),rows=[];
  for(let j=0,count=Math.ceil((b-a)/1.65);j<=count;j++){
   const s=a+(b-a)*j/count,p=t.at(s),d=side*(p.w+offset),q=t.at(s,d),r=t.at(s,d+side*w);
   const y=deck?q.y:t.ray(q.x,q.z,s);let far=deck?r.y:t.ray(r.x,r.z,s);
   rows.push([[q.x,y+low,q.z],[q.x,y+h,q.z],[r.x,far+h,r.z],[r.x,far+low,r.z]])
  }
  mat.side=T.DoubleSide;
  let geo=patch(parent,mat,rows).geometry,uv=geo.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setY(k,(k>>2)*.57);
  P.root.add(parent)
 }
 const barrier=new T.Group();
 box(barrier,metal,0,.437,0,.126,.928,.138);box(barrier,concrete,0,.085,0,.37,.244,.46);
 box(barrier,ivory,0,.915,0,.17,.21,.146);box(barrier,red,0,.921,0,.187,.098,.162);batch(barrier);
 const street=new T.Group();
 rod(street,lampPost,[0,-.14,0],[0,5.29,0],.098,.056);
 rod(street,lampPost,[0,4.94,0],[1.27,5.43,0],.065,.057);
 box(street,lampPost,1.38,5.41,0,.81,.186,.421);box(street,bulb,1.38,5.303,0,.661,.074,.338);
 box(street,lampPost,0,.32,0,.293,.876,.293);batch(street);
 const bench=new T.Group();
 for(let j=0;j<4;j++)box(bench,wood,-.21+.14*j,.504,0,.13,.088,1.87);
 for(let a of [-1,1])box(bench,lampPost,0,.228,a*.743,.471,.66,.1);
 box(bench,wood,-.26,.783,0,.08,.4,1.87);batch(bench);
 const [a,b]=t.bridges;
 for(let side of [-1,1]){
  strip(1118,1772,side,0,3.54,-.48,.147,asphalt,true);
  strip(1118,1772,side,0,.275,-.05,.178,concrete,true);
  strip(1118,1772,side,3.51,.33,-.912,.212,stone,true);
  strip(282,1120,side,1.24,.19,.477,.813,metal);
  strip(1773,2888,side,1.24,.19,.477,.813,metal,true);
  strip(a-1,b+1,side,0,1.894,-1.49,.086,concrete,true);
  strip(a,b,side,1.62,.316,-1.83,.49,stone,true);
  for(let s=285;s<2888;s+=4.1){
   if(t.zone(s)===3)continue;
   let ob=place(s,side*(t.at(s).w+1.415),'rail');
   if(ob&&t.bridge(s)){ob.y=t.at(s,ob.d).y;ob.sunk=true}
   instance(ob,barrier)
  }
  for(let s=1125+(side+1)*5;s<1770;s+=21.5){
   const ob=place(s,side*7.61,'lamp');lamps.push(ob);instance(ob,street,side===1?PI:0);
   if(s<1310||s>1340)instance(place(s+4,side*8.29,'bench'),bench,side===1?PI:0);
   sprout(s+5.48,side*9.82,'cypress',.713+rng()*.27);
   for(let j=0;j<5;j++)sprout(s+6.7+j,side*9.61,'bush',.42+rng()*.5)
  }
  for(let s=300;s<1120;s+=2.26){
   let size=.45+rng()*1.79;
   instance(place(s,side*(9.68+size+rng()*5),'boulder',size,size,true),rockMesh,rng()*5.2);
   if(side<0&&s%5<2)instance(place(s,-17-rng()*6,'boulder',5,4+rng()*2,true),rockMesh,rng()*6.2);
   if(rng()<.75)sprout(s,side*(7.54+rng()*2.77),'bush',rng()*.86+.41);
   sprout(s,side*(6.13+rng()*1.279),'grass',.53+rng()*.7)
  }
  for(let s=1774;s<2890;s+=1.28){
   if(s>a-5&&s<b+4)continue;
   let d=side*(10.43+rng()*5.52);
   if(rng()<.54)sprout(s,d,['olive','pine','cypress','pine','palm'][Math.floor(rng()*5)],.78+rng()*.61);
   if(rng()<.72)sprout(s,side*(18+rng()*13),rng()<.7?'pine':'cypress',1.03+rng()*.55);
   for(let j=0;j<2;j++)sprout(s+rng()*2,side*(8+rng()*5.6),'bush',.74+rng()*1.31);
   for(let j=0;j<4;j++)sprout(s+rng()*2,side*(5.75+rng()*2.2),'grass',.52+rng()*.87)
  }
 }
 const piers=new T.Group();
 for(let s=a+3;s<b;s+=15.4){
  for(let side of [-1,1]){
   let p=t.at(s,side*4.467);
   box(piers,stone,p.x,p.y-9,p.z,2.4,17.91,2.91).rotation.y=-p.h;
   box(piers,concrete,p.x,p.y-1.28,p.z,5.95,1.17,4.11).rotation.y=-p.h
  }
 }
 const chalk=A.pbr('curb',1,{color:0xffe8bc});
 for(let side of [-1,1]){
  const arch=(u,y)=>{let p=t.at(a+(b-a)*u,side*6.759);return [p.x,p.y+y,p.z]};
  const h=u=>.14+8.57*Math.sin(u*PI);
  for(let i=0;i<32;i++){
   let u=i/32,v=(i+1)/32;
   rod(piers,chalk,arch(u,h(u)),arch(v,h(v)),.389,.389,9);
   if(i%2===1)rod(piers,metal,arch(u,.42),arch(u,h(u)),.062);
   if(i%8===4&&side===1&&i>4&&i<28){let [x,y,z]=arch(u,h(u)),p=t.at(a+(b-a)*u,-side*6.759);rod(piers,chalk,[x,y,z],[p.x,p.y+h(u),p.z],.197)}
  }
  for(let s of [a,b]){
   let p=t.at(s,side*6.89);
   box(piers,stone,p.x,p.y+.091,p.z,1.12,3.83,1.81).rotation.y=-p.h;
   box(piers,chalk,p.x,p.y+2,p.z,1.27,.18,1.961).rotation.y=-p.h;
  }
 }
 batch(piers);scene.add(piers);
 finish();
 return {houses,lamps,lightWindows,towerBase}
}
export function lighting(scene,t,P,D){
 const beams=[],pools=[],tails=[];
 for(let i=0;i<6;i++){
  let beam=new T.SpotLight(0xe4f5ff,0,72,.427,.56,1.6);
  let tail=new T.PointLight(0xff1605,0,4.6,2);
  scene.add(beam,beam.target,tail);beams.push(beam);tails.push(tail)
 }
 for(let i=0;i<6;i++){let l=new T.PointLight(0xffad55,0,23,1.83);scene.add(l);pools.push(l)}
 const fixed=new T.PointLight(0xffd08a,0,35);scene.add(fixed);
 const lampPositions=[...D.lamps.map(ob=>t.at(ob.s,ob.d*.74)),t.at(0,5),t.at(-12,-5),t.at(12,-5)];
 let previous;
 function update(cars,night){
  if(night!==previous){
   previous=night;
   D.lightWindows.forEach((m,i)=>{m.emissive.set(0xffa44b);m.emissiveIntensity=night?1.61+(i%3)*.71:0});
   P.bulb.color.set(0xffdda1).multiplyScalar(night?6:1);
   fixed.position.copy(D.towerBase);fixed.position.x+=2.57;fixed.position.y+=16;fixed.intensity=night?116:0
  }
  let player=cars[0];
  const dist=p=>(p.x-player.x)**2+(p.z-player.z)**2;
  if(night)lampPositions.sort((a,b)=>dist(a)-dist(b));
  beams.forEach((l,i)=>{
   const c=cars[i],tail=tails[i],p=pools[i],ob=lampPositions[i];
   p.position.set(ob.x,ob.y+5.18,ob.z);p.intensity=night?79:0;
   if(!night||!c||dist(c)>115*115){l.intensity=tail.intensity=0;return}
   l.position.set(c.x+2.23*sin(c.h),c.y+.734+2*c.grade,c.z-2.23*cos(c.h));
   l.target.position.set(c.x+26*sin(c.h),c.y-.69+26*c.grade,c.z-26*cos(c.h));
   l.intensity=i?1100:2970;
   tail.position.set(c.x-2.47*sin(c.h),c.y+.53-2*c.grade,c.z+2.47*cos(c.h));tail.intensity=c.acc<-2?2.3:.77
  })
 }
 return {beams,pools,tails,update}
}
