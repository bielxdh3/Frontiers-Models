import * as T from 'three'
import {Batch,group,geometry,flat} from './kit.js'
import {clamp,mix} from './route.js'
const tau=2*Math.PI,driver=-.372
// The LCD is an instrument, updated from the same telemetry as the HUD.
function instruments(parent,rs,y,z){
 const screen=document.createElement('canvas')
 screen.width=768;screen.height=288
 const ctx=screen.getContext('2d'),tex=new T.CanvasTexture(screen)
 tex.colorSpace=T.SRGBColorSpace
 tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const mat=flat('Instrument OLED',0xffffff,1.85,{map:tex})
 const lcd=geometry(parent,new T.PlaneGeometry(.30,.1125),mat,'Live instrument cluster',driver,y,z)
 lcd.rotation.x=-.106
 const tint=rs?'#ff9b3e':'#46ffe3'
 function arc(x,y,r,from,to,w,color){
   ctx.beginPath();ctx.arc(x,y,r,from,to);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 function label(str,x,y,h,c='#fff',weight=800){
   ctx.font=weight+' '+h+'px Arial, sans-serif';ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(str,x,y)
 }
 let prior
 function update(c){
   let v=Math.round(Math.abs(c.v)*3.6),g=c.v<-.35?'R':c.gear,rpm=Math.round(c.rpm/60),tank=Math.round(100*c.tank)
   let id=[v,g,rpm,tank].join()
   if(id===prior)return
   prior=id
   ctx.fillStyle='#031018';ctx.fillRect(0,0,768,288)
   const fraction=clamp(c.rpm/8200)
   for(let i=0;i<40;i++){
     const angle=mix(.85,2.14,i/40)*Math.PI
     arc(382,201,187,angle,angle+.084,i%5?9:18,i/40<fraction?(i>33?'#ff5543':tint):'#304456')
   }
   for(let i=1;i<=8;i++){
     let a=mix(.85,2.14,i/8)*Math.PI
     label(i,382+153*Math.cos(a),212+153*Math.sin(a),22,i>6?'#ff7359':'#b4cdd9')
   }
   label(v,379,197,104);label('KM/H',382,233,24,'#b7ddea')
   label('GEAR',119,115,22,'#9ab5cf');label(g,119,195,79,tint)
   label('RPM',644,111,22,'#9ab5cf');label(Math.round(c.rpm),644,160,39)
   label('N₂O',635,216,24,tint)
   ctx.fillStyle='#203649';ctx.fillRect(563,232,145,12);ctx.fillStyle=tint;ctx.fillRect(563,232,tank*1.45,12)
   ctx.fillStyle='#ffab5c';ctx.fillRect(58,221,122,4)
   tex.needsUpdate=true
 }
 return {update,tex}
}
export function interior(parent,d,k,player){
 const {rs,roof}=d,body=group(parent,'Cockpit'),b=new Batch(),sy=rs?.061:0
 const dash=.798+sy,cy=dash+.112,cz=rs?-.353:-.329
 b.box(k.hide,0,dash-.078,-.59,1.66,.267,.452,.071)
 b.box(k.trim,0,dash-.018,-.431,1.655,.095,.184,.037)
 b.box(k.rim,0,dash-.065,-.335,1.566,.016,.029,.005)
 b.box(k.day,0,dash-.048,-.339,1.425,.0017,.032,.0008)
 b.box(k.hide,0,.505,-.221,.361,.53,.53,.043,[-.297,0,0])
 b.box(k.shadow,0,.486,.25,.333,.25,.821,.047)
 b.box(k.rim,0,.625,.241,.286,.024,.587,.012)
 b.box(k.trim,0,.637,.241,.264,.018,.56,.008)
 for(let i=0;i<6;i++)b.box(i===2?k.amber:k.rim,.086,.65,.115+i*.046,.038,.008,.028,.004)
 b.beam(k.chrome,[0,.644,.223],[0,.754,.213],.016)
 b.ball(k.hide,0,.75,.214,.044,.053,.045)
 for(let s of [-1,1]){
   let x=-driver*s
   b.box(k.hide,x,.555,.57,.534,.132,.561,.053)
   b.box(k.hide,x,.81,.799,.526,.678,.156,.065,[-.142,0,0])
   b.box(k.trim,x,1.081+sy,.847,.315,.226,.127,.055)
   for(let t of [-1,1]){
     b.box(k.shadow,x+.22*t,.764,.686,.112,.462,.216,.047,[-.244,0,.063*t])
     b.box(k.stripe,x+.103*t,.864,.683,.068,.378,.037,.013,[-.14,0,.037*t])
   }
   b.box(k.hide,s*.797,.664,0,.128,.389,1.452,.05)
   b.box(k.rim,s*.721,.794,.019,.031,.043,.297,.015)
   b.box(k.trim,s*.721,.795,.021,.019,.026,.252,.009)
   // Deep perimeter vents with adjustable vanes.
   for(let x of [.596*s,.109*s]){
     b.beam(k.rim,[x,dash-.007,-.406],[x,dash-.007,-.285],.052,.048,24)
     b.beam(k.shadow,[x,dash-.007,-.319],[x,dash-.007,-.282],.041,.041,24)
     for(let n=-2;n<=2;n++)b.box(k.rim,x,dash-.007+.012*n,-.281,.064,.004,.006,.001)
   }
   for(let i=0;i<4;i++)b.box(k.trim,s*(.015+.032*i),dash-.149,-.275,.023,.024,.032,.005)
 }
 b.box(k.trim,driver,cy-.017,cz-.076,.374,.191,.149,.041,[-.132,0,0])
 b.box(k.shadow,driver,cy,cz-.009,.311,.136,.036,.017,[-.106,0,0])
 // The cowl wraps the panel, leaving a clean view of the digits.
 b.patch(k.hide,28,8,(u,v)=>{
   let a=u*Math.PI
   return [driver+.209*Math.cos(a),cy-.048+ .13*Math.sin(a)-v*v*.061,cz+.042-v*.295]
 },true)
 b.tube(k.rim,Array.from({length:24},(_,i)=>[driver+.21*Math.cos(i*Math.PI/23),cy-.048+.144*Math.sin(i*Math.PI/23),cz+.043]),.006)
 b.beam(k.trim,[driver,dash-.039,-.292],[driver,dash-.028,-.107],.061,.047)
 b.box(k.shadow,0,dash-.031,-.297,.093,.042,.032,.008)
 b.box(k.amber,0,dash-.026,-.279,.021,.005,.003,.001)
 b.box(k.trim,.103,roof-.117,rs?-.418:-.219,.263,.079,.056,.019,[.066,-.18,0])
 b.box(k.mirror,.1,roof-.118,rs?-.393:-.194,.237,.055,.02,.01,[.066,-.18,0])
 b.beam(k.trim,[.098,roof-.03,rs?-.452:-.259],[.106,roof-.11,rs?-.421:-.226],.013)
 for(let s of [-1,1]){
   const p=[.784*s,.85+sy,d.glassFront+.154],q=[.636*s,roof-.063,d.topFront+.092]
   b.beam(k.hide,p,q,.038,.031)
   const blade=[s*.63,dash+.003,d.glassFront+.145]
   b.beam(k.trim,[s*.11,dash-.013,d.glassFront+.04],blade,.011,.007)
 }
 b.build(body,'Upholstery')
 let display=player?instruments(body,rs,cy,cz+.013):null
 // D-shaped wheel, padded centre, paddles, individual switches and 12 o'clock mark.
 const carrier=group(body,'Column',driver,dash-.037,rs?-.069:-.053)
 carrier.rotation.x=-.22
 const steering=group(carrier,'Steering wheel')
 const wheel=new Batch()
 const rim=(u,v)=>{
   const a=u*tau,t=v*tau,r=.169+.006*Math.cos(2*a)
   const thickness=.016+.006*Math.cos(a)**6
   return [(r+thickness*Math.cos(t))*Math.cos(a),Math.max(-.146,r*Math.sin(a))+thickness*Math.cos(t)*Math.sin(a),thickness*Math.sin(t)+.005*Math.cos(a*3)]
 }
 wheel.patch(k.hide,72,12,rim)
 wheel.patch(k.accent,4,12,(u,v)=>rim(.236+.028*u,v))
 wheel.box(k.rim,0,-.018,.002,.107,.123,.019,.009)
 wheel.box(k.hide,0,-.001,.016,.138,.087,.044,.018)
 for(let s of [-1,1]){
   wheel.box(k.rim,s*.102,-.012,.002,.107,.034,.019,.008,[0,0,.094*s])
   wheel.box(k.shadow,s*.101,-.009,.015,.06,.042,.016,.008)
   for(let j of [-1,1])wheel.box(j>0?k.day:k.amber,s*.103+j*.012,-.008,.025,.012,.008,.003,.001)
   wheel.beam(k.chrome,[0,.013,.041],[s*.028,-.002,.041],.003)
   wheel.beam(k.chrome,[0,.003,.041],[s*.018,-.006,.041],.002)
   wheel.beam(k.rim,[s*.024,-.03,0],[s*.012,-.144,0],.009)
   wheel.box(k.trim,s*.126,.026,-.024,.031,.101,.014,.006,[0,0,.147*s])
 }
 wheel.build(steering,'Steering')
 const driverGroup=group(body,'Driver')
 const driverParts=new Batch()
 driverParts.ball(k.trim,driver,.841+sy,.509,.198,.235,.141)
 driverParts.ball(k.stripe,driver,1.079+sy,.487,.117,.141,.136)
 driverParts.ball(k.lens,driver,1.096+sy,.452,.119,.065,.124)
 for(let s of [-1,1]){
   driverParts.beam(k.hide,[driver+s*.163,.884+sy,.435],[driver+s*.179,.72+sy,.234],.069,.047)
   driverParts.beam(k.hide,[driver+s*.179,.72+sy,.234],[driver+s*.151,.858+sy,-.044],.051,.037)
   driverParts.ball(k.trim,driver+s*.153,.864+sy,-.064,.043,.061,.046)
 }
 driverParts.build(driverGroup,'Helmet and suit')
 return {body,steering,display,driverGroup}
}
