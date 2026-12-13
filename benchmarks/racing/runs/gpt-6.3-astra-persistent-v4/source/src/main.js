import * as T from 'three'
import {V} from './kit.js'
import {createWorld} from './ground.js'
import {spawn,interpolate,chase,STEP} from './drive.js'
import {mix,clamp,smooth,angle} from './route.js'
import {positionCam,overview} from './views.js'
import {Pipeline} from './render.js'
import {library} from './library.js'
import {makeCar,driverCam,carAudit} from './car.js'
import {scenery} from './trackside.js'
import {Mixer} from './sound.js'
import {Menu} from './menu.js'
import {Input} from './input.js'
import {Instruments} from './hud.js'
import {prepareScene,vehicleDetail,carDistance} from './lod.js'
import {Effects} from './fx.js'
import {Race} from './competition.js'
const el=id=>document.getElementById(id)
function progress(portion,label){
 const amount=Math.round(portion*100)
 el('percent').textContent=amount+'%';el('progress').style.width=amount+'%'
 el('phase').textContent=label
}
const paint=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
export class Game{
 constructor(){
   this.config={type:0,livery:0,night:false,low:false,laps:3,difficulty:1}
   this.phase='loading';this.time=0;this.menuTime=0;this.bank=new Map();this.shown=[]
   this.audio=new Mixer();this.input=new Input(this)
   this.gpu=new T.WebGLRenderer({canvas:el('game'),powerPreference:'high-performance',alpha:false})
   this.cameraStats={chase:0,cockpit:0,minGround:Infinity,clips:0}
   this.history=[]
 }
 async init(){
   const update=async (v,label)=>{progress(v,label);await paint()}
   await update(.027,'Surveying the coast')
   this.w=createWorld(await (await fetch('track.json')).json())
   this.hud=new Instruments(el('instruments'),this.w.r)
   this.menu=new Menu(this)
   let images=0,sounds=0
   const loaded=()=>progress(.074+.346*images+.132*sounds,'Loading scenery and sound')
   const [lib]=await Promise.all([library(this.gpu,v=>{images=v;loaded()}),this.audio.preload(v=>{sounds=v;loaded()})])
   this.lib=lib
   await update(.56,'Lighting the coast')
   const pipe=this.pipe=new Pipeline(this.gpu,lib,this.w)
   this.cam=pipe.camera
   await scenery(pipe,update);prepareScene(pipe)
   await update(.804,'Preparing the grid')
   this.fx=new Effects(pipe)
   for(let i=0;i<6;i++)this.actor(i%2,i)
   pipe.install()
   this.preview=spawn(this.w,73.5,0)
   this.preview.s=73.5
   this.show([this.actor(0,0)])
   await update(.861,'Warming up the renderer')
   this.showcase('main')
   await this.compile(update)
   await update(1,'Ready')
   this.command('main')
   window.addEventListener('resize',()=>{pipe.size(innerWidth,innerHeight);this.hud.size();this.offset=true;this.viewOffset(0)})
   el('loading').hidden=true
   this.last=performance.now()
   window.__ALBA_TEST__?.(this)
   requestAnimationFrame(t=>this.frame(t))
 }
 async compile(update){
   const {pipe,gpu,cam,w}=this
   const all=Array.from(this.bank.values())
   this.viewOffset(0)
   for(let sets of Object.values(this.lib.sets))for(let tex of Object.values(sets))gpu.initTexture(tex)
   this.show(all)
   let stage=0
   for(const [low,night] of [[true,true],[true,false],[false,true],[false,false]]){
      pipe.quality(low);pipe.timeOfDay(night)
      pipe.nightRig.objects.visible=night
      await gpu.compileAsync(pipe.scene,cam)
      for(const s of [80,785,1746,2638]){
        let player
        for(const [i,a] of all.entries()){
           const c=spawn(w,s+(i?i*6.2:0),i%2?2:-2,i,a.type)
           if(!i)player=c
           a.sync(c,w,s===785&&!i,night)
           carDistance(a,i*6.2,low,s===785&&!i)
        }
        if(s===785)driverCam(cam,all[0],player,0)
        else positionCam(cam,chase(w,player,{},0,true))
        pipe.nightRig.update(all);pipe.render(0,.56,s===785)
      }
      await update(.883+.032*stage++,'Preparing '+(low?'low':'high')+(night?' · night':' · golden hour'))
   }
   this.show([all[0]])
   this.showcase('main');pipe.render(this.time)
 }
 mapCam(){return overview(this.w)}
 carStats(){return this.shown.map(carAudit)}
 actor(type,livery){
   const key=type*6+livery
   if(!this.bank.has(key)){
      const car=makeCar(this.pipe.scene,this.lib,type,livery,true)
      vehicleDetail(car,false);this.bank.set(key,car)
      car.root.visible=car.patch.visible=false
      this.pipe.install(car.root)
   }
   return this.bank.get(key)
 }
 show(actors){
   for(let a of this.bank.values())a.root.visible=a.patch.visible=false
   for(let a of actors){a.root.visible=a.patch.visible=true;a.player=a===actors[0];carDistance(a,0,this.pipe.low,false)}
   this.shown=actors
 }
 change(key){
   if(key==='night')this.pipe.timeOfDay(this.config.night)
   if(key==='low')this.pipe.quality(this.config.low)
   if(key==='type'||key==='livery')this.show([this.actor(this.config.type,this.config.livery)])
   this.last=performance.now()
 }
 viewOffset(amount){
   if(this.offset===amount)return
   this.offset=amount
   if(amount)this.cam.setViewOffset(innerWidth,innerHeight,Math.round(-innerWidth*amount),0,innerWidth,innerHeight)
   else this.cam.clearViewOffset()
   this.pipe.fov=null
 }
 state(name){
   this.phase=name
   this.history.push(name);if(this.history.length>160)this.history.shift()
   this.menu.show(name)
   this.hud.draw(this)
   this.last=performance.now()
 }
 command(action){
   const c=this.config
   if(action==='back'){
     let go=({settings:this.beforeSettings,setup:'garage',garage:'main',pause:'resume',results:'main'})[this.phase]
     if(go)this.command(go)
     return
   }
   if(action==='main'){
     this.race=null;this.input.keys.clear();this.audio.clear();this.fx.clear()
     this.cockpit=false;this.timer=0;this.menuTime=0;this.acc=0
     this.show([this.actor(c.type,c.livery)])
     this.state('main')
   }else if(action==='start'||action==='restart'){
     this.audio.clear();this.input.keys.clear();this.fx.clear()
     this.race=new Race(this.w,c)
     this.show(this.race.cars.map(o=>this.actor(o.type,o.livery)))
     this.camState={};this.cameraStats={chase:0,cockpit:0,minGround:Infinity,clips:0}
     this.timer=4.92;this.acc=0;this.cockpit=false
     this.viewOffset(0)
     this.state('intro')
   }else if(action==='pause'){
     if(this.phase!=='settings')this.frozen=this.phase
     this.audio.pausedMode(true);this.input.keys.clear()
     this.state('pause')
   }else if(action==='resume'){
     this.audio.pausedMode(false);this.state(this.frozen)
   }else if(action==='settings'){
     this.beforeSettings=this.phase;this.state('settings')
   }else if(action==='garage'||action==='setup'){
     this.menuTime=0;this.state(action)
   }
 }
 toggle(){
   this.cockpit=!this.cockpit
   this.camState={}
   this.audio.blip(369,.086,.147)
 }
 fixed(input){
   if(this.phase==='intro'){
     this.timer-=STEP
     if(this.timer<=0){
       this.timer=3;this.state('countdown')
       this.audio.blip(438,.27,.534)
     }
   }else if(this.phase==='countdown'){
     const n=Math.ceil(this.timer)
     this.timer-=STEP
     if(this.timer<.000001){
       this.timer=0;this.state('race');this.audio.blip(925,.57,.59)
     }else if(n!==Math.ceil(this.timer))this.audio.blip(438,.27,.534)
   }else if(this.phase==='race'){
     this.race.step(input)
     if(this.race.me.finished){
       this.cockpit=false;this.camState={};this.audio.clear()
       this.audio.blip(890,.31,.4);this.audio.signature()
       this.state('results')
     }
   }
 }
 advance(dt,input){
   this.time+=dt
   if(!this.race){this.menuTime+=dt;return}
   this.acc+=dt
   while(this.acc>=STEP){this.fixed(typeof input==='function'?input(this):input);this.acc-=STEP}
 }
 pose(actor,x,y,z,fov,lookHeight=.624,lookZ=0){
   let p=actor.root.localToWorld(V(x,y,z)),t=actor.root.localToWorld(V(0,lookHeight,lookZ))
   positionCam(this.cam,{...p,fov,tx:t.x,ty:t.y,tz:t.z})
 }
 showcase(phase){
   const a=this.shown[0]
   this.viewOffset(.171)
   if(a.type!==this.preview.type)this.preview=spawn(this.w,73.5,0,0,a.type)
   a.sync(this.preview,this.w,false,this.config.night)
   let t=this.menuTime
   if(phase==='garage'){
     let u=.836+t*.227
     this.pose(a,5.93*Math.sin(u),1.326+.346*Math.sin(u*2),-5.93*Math.cos(u),42.1,.77)
   }else if(phase==='setup')this.pose(a,3.71+.46*Math.cos(.18*t),1.143,5.089,36.4,.73,.14)
   else this.pose(a,3.72+.522*Math.sin(t*.131),1.127+.091*Math.sin(t*.247),5.183+.31*Math.cos(.19*t),38.7,.745,.071)
   this.pipe.nightRig.update(this.shown)
 }
 trackCamera(c,dt,snap=false){
   this.viewOffset(0)
   const cam=this.cam
   if(this.cockpit){
     driverCam(cam,this.shown[0],c,this.time)
     this.cameraStats.cockpit++
     const local=this.shown[0].body.worldToLocal(cam.position.clone())
     if(Math.abs(local.x)>.61||local.y>=this.shown[0].design.roof-.06||local.y<.98||Math.abs(local.z)>.56)this.cameraStats.clips++
   }else{
     let p=chase(this.w,c,this.camState,dt,snap)
     positionCam(cam,p)
     const q=this.w.r.near(p.x,p.z,c.s-p.boom)
     if(p.clearance<.29||Math.abs(q.l)>this.w.limit(q.s,Math.sign(q.l))-.061)this.cameraStats.clips++
     this.cameraStats.minGround=Math.min(this.cameraStats.minGround,p.clearance);this.cameraStats.chase++
   }
 }
 racePose(dt){
   const {race,pipe}=this
   const live=race.cars.map(c=>interpolate(c.previous,c,clamp(this.acc/STEP)))
   const c=live[0]
   for(let i=0;i<6;i++){
     const actor=this.shown[i]
     const dist=Math.hypot(c.x-live[i].x,c.z-live[i].z)
     actor.root.visible=dist<376
     actor.patch.visible=dist<112
     if(!actor.root.visible)continue
     actor.sync(live[i],this.w,i===0&&this.cockpit,pipe.night)
     carDistance(actor,dist,pipe.low,i===0&&this.cockpit)
   }
   if(this.phase==='intro'){
     const u=smooth(0,4.92,4.92-this.timer),p=this.w.ground(mix(11,-30.59,u),mix(-4.84,2.35,u)),q=this.w.ground(mix(-3,-16,u),mix(-1.31,2.35,u))
     positionCam(this.cam,{...p,y:p.y+2.16+1.825*Math.sin(u*Math.PI),tx:q.x,ty:q.y+.79,tz:q.z,fov:57})
   }else this.trackCamera(c,dt)
   pipe.nightRig.update(this.shown)
   this.fx.update(live,dt,pipe)
   this.audio.update(race,this.phase,pipe.night)
   return c
 }
 render(dt=0){
   const frozen=this.phase==='pause'||this.phase==='settings'&&this.beforeSettings==='pause'
   if(frozen)return
   let c
   if(this.race)c=this.racePose(dt)
   else this.showcase(this.phase)
   this.pipe.render(this.time,c?clamp(Math.abs(c.v)/43):0,this.cockpit)
   this.hud.draw(this)
   this.afterFrame?.(this)
 }
 frame(now){
   const dt=Math.min(.25,Math.max(0,(now-this.last)*.001))
   this.last=now
   if(!this.manual){
     this.input.pad()
     const active=!['pause','settings','results'].includes(this.phase)
     if(active)this.advance(dt,this.control||this.input.read())
     this.render(dt)
   }
   requestAnimationFrame(t=>this.frame(t))
 }
}
const game=new Game()
game.init().catch(error=>{el('phase').textContent='Loading failed · '+error.message;console.error(error);throw error})
