import {clamp,angle} from './route.js'
export const clock=(time)=>{
 if(!Number.isFinite(time))return '--:--.---'
 const ticks=Math.round(Math.max(0,time)*1000)
 return Math.floor(ticks/60000)+':'+String(Math.floor(ticks/1000)%60).padStart(2,'0')+'.'+String(ticks%1000).padStart(3,'0')
}
export function mapLine(r){
 const points=r.points,xs=points.map(p=>p.x),zs=points.map(p=>p.z)
 // Travelling north on the coast goes right on the landscape map.
 const left=Math.min(...zs),top=Math.min(...xs)
 const k=Math.min(236/(Math.max(...zs)-left),163/(Math.max(...xs)-top))
 const z1=Math.max(...zs)
 const coord=p=>[(z1-p.z)*k+2,(p.x-top)*k+2]
 const path=points.filter((p,i)=>i%6===0).map((p,i)=>(i?'L':'M')+coord(p).map(x=>x.toFixed(2)).join(' ')).join('')+'Z'
 return {path,coord,origin:coord(r.pose(r.cfg.finish))}
}
const tau=Math.PI*2
const amber='#ff6030',ice='#70ffea',white='#fffaf5'
export class Instruments {
 constructor(canvas,r){
   this.canvas=canvas;this.ctx=canvas.getContext('2d')
   this.map=mapLine(r);this.trace=new Path2D(this.map.path)
   this.size()
 }
 size(){
   const ratio=Math.min(devicePixelRatio,2)
   this.canvas.width=Math.round(innerWidth*ratio);this.canvas.height=Math.round(innerHeight*ratio)
   this.scale=Math.min(this.canvas.width/1920,this.canvas.height/1080)
   this.w=this.canvas.width/this.scale;this.h=this.canvas.height/this.scale
 }
 label(text,x,y,size=20,align='left',tint=white,bold=false){
   const ctx=this.ctx
   ctx.font=(bold?'italic 900 ':'750 ')+size+'px '+(bold?'"Arial Black","Segoe UI",Arial':'"Segoe UI",Arial')+',sans-serif'
   ctx.fillStyle=tint;ctx.textAlign=align;ctx.fillText(text,x,y)
 }
 line(x,y,u,v,color,width){
   let ctx=this.ctx
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 halo(x,y,w,h,color){
   const c=this.ctx
   c.save();c.translate(x,y);c.scale(w,h)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,color);g.addColorStop(.63,'#0412204c');g.addColorStop(1,'#07131e00')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 speed(car){
    const c=this.ctx
    c.save();c.translate(this.w-206,this.h-181)
    this.halo(18,23,243,213,'#031123b9')
    const a=2.586,b=6.689
    const arc=(from,to,r,w,color)=>{
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,from,to);c.stroke()
    }
    c.shadowColor='#030a16a5';c.shadowBlur=6;c.shadowOffsetY=3
    const rpm=clamp(car.rpm/8150)
    arc(a,b,132,11,'#071620be')
    c.shadowBlur=c.shadowOffsetY=0
    for(let i=0;i<48;i++){
      let u=a+(b-a)*i/48
      arc(u,u+(b-a)*.017,132,11,i/48<rpm?(i>39?'#ff4931':white):i>39?'#ff59457c':'#d3dce658')
      if(!(i%6)){
         let n=i/6
         this.label(n,111*Math.cos(u),111*Math.sin(u)+6,16,'center',i>36?'#ff7856':'#e5ebf4',true)
      }
    }
    arc(a,a+(b-a)*rpm,145,3,car.boost>.19?ice:amber)
    const edge=a+(b-a)*rpm
    this.line(119*Math.cos(edge),119*Math.sin(edge),151*Math.cos(edge),151*Math.sin(edge),amber,5)
    c.shadowColor='#03101dbc';c.shadowBlur=7;c.shadowOffsetY=3
    this.label(Math.round(Math.abs(car.v)*3.6),-2,26,79,'center',white,true)
    this.label('KM/H',-11,57,16,'center','#e4eaef')
    c.fillStyle=amber;c.beginPath();c.roundRect(33,35,37,32,5);c.fill()
    this.label(car.v<-.27?'R':car.gear,51,60,25,'center',white,true)
    c.shadowBlur=c.shadowOffsetY=0
    this.label('MINI-NITRO',-115,97,15,'left',ice)
    this.label(Math.round(car.tank*100)+'%',116,97,16,'right',white,true)
    c.transform(1,0,-.35,1,37,0)
    for(let i=0;i<22;i++){
       let ratio=clamp(car.tank*22-i)
       c.fillStyle='#132d39c1';c.fillRect(-115+i*10.55,107,8.9,11)
       c.fillStyle=car.boost>.25?'#fff':ice;c.fillRect(-115+i*10.55,107,8.9*ratio,11)
    }
    c.restore()
 }
 mapDraw(cars){
   let c=this.ctx
   c.save();c.translate(76,this.h-246);c.lineJoin='round'
   this.halo(99,89,213,176,'#051220c0')
   c.shadowColor='#06111ecc';c.shadowBlur=7;c.shadowOffsetY=2
   c.strokeStyle='#02111cbb';c.lineWidth=10;c.stroke(this.trace)
   c.strokeStyle='#fffcefce';c.lineWidth=5;c.stroke(this.trace)
   c.shadowBlur=c.shadowOffsetY=0
   const [x,y]=this.map.origin
   for(let i=0;i<3;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#12202b':'white';c.fillRect(x-5+i*4,y-10+j*4,4,4)}
   for(let i=cars.length-1;i>=0;i--){
     let p=cars[i],[a,b]=this.map.coord(p)
     c.save();c.translate(a,b)
     c.beginPath()
     if(i===0){
       c.rotate(p.h)
       c.moveTo(16,0);c.lineTo(-11,-10);c.lineTo(-7,0);c.lineTo(-11,10);c.closePath()
       c.strokeStyle='#071723';c.lineWidth=5;c.stroke();c.fillStyle=ice;c.fill()
     }else{
       c.arc(0,0,6.5,0,tau);c.fillStyle='#ff592e';c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke()
     }
     c.restore()
   }
   c.restore()
 }
 draw(game){
   const {race,phase}=game,c=this.ctx
   c.setTransform(this.scale,0,0,this.scale,0,0)
   c.clearRect(0,0,this.w,this.h)
   if(!race)return
   const {cars,me:p,cfg}=race,w=this.w,h=this.h
   if(phase==='intro'){
     this.halo(171,h-82,482,225,'#041523dd')
     this.line(74,h-143,153,h-143,amber,6)
     this.label('CALA D’ORO',71,h-77,56,'left',white,true)
     this.label(cfg.laps+' LAPS    /    '+(cfg.night?'NIGHT':'GOLDEN HOUR'),75,h-44,20)
     return
   }
   if(!['countdown','race'].includes(phase))return
   this.halo(40,20,463,214,'#0412209b')
   this.halo(w-62,0,494,221,'#041220a5')
   c.save();c.shadowColor='#08121ed9';c.shadowBlur=6;c.shadowOffsetY=3
   this.line(62,49,49,113,amber,7)
   this.label('POSITION',78,56,17)
   this.label(race.position,74,118,66,'left',white,true)
   this.label('/ 6',124,116,30,'left','#ffffffe0',true)
   this.label('LAP',207,56,17)
   this.label(Math.min(cfg.laps,p.lapTimes.length+1),203,118,63,'left',white,true)
   this.label('/ '+cfg.laps,254,116,30,'left','#ffffffe0',true)
   this.label('LAP TIME',w-247,67,17,'right')
   this.label(clock(race.time-p.lapStart),w-64,71,32,'right',white,true)
   this.label('BEST',w-247,106,17,'right',ice)
   this.label(clock(p.best),w-65,109,27,'right',ice,true)
   if(p.missed)this.label('RETURN TO CHECKPOINT',w*.5,114,28,'center',amber,true)
   else if(Math.cos(angle(p.h-race.w.r.at(p.i).h))<-.4)this.label('WRONG WAY',w*.5,114,28,'center',amber,true)
   c.restore()
   this.speed(p);this.mapDraw(cars)
   if(phase==='countdown'||race.time<.673){
     const count=phase==='race'?0:Math.ceil(game.timer)
     this.halo(w/2,h*.346,232,221,'#08121e42')
     c.save();c.shadowColor='#09131db0';c.shadowBlur=17;c.shadowOffsetY=4
     this.label(count||'GO',w/2,h*.413,172,'center',count?white:ice,true)
     this.line(w/2-89,h*.443,w/2+89,h*.443,count?amber:ice,7)
     c.restore()
   }
 }
}
