import {clamp,mix,smooth} from './route.js'

const bands=[['idle',945],['sportIdle',1145],['low',1560],['cruise',2270],['mid',3370],['load',4750],['red',6830]]
const coast=[['idleOff',945],['rollOff',2270],['highOff',3770],['sportOff',6050]]
const beds=['surf','wind','rush','birds','insect','stone','gravel','dirt','slip','scrub','metal','hiss']
const hits=['gull','induction','chime','impact','thump','clank','crackle']
const names=[...bands,...coast].map(b=>b[0]).concat(beds,hits)
const power=(v)=>clamp(v)**1.38
function amplitude(x,list,i){
 const rpm=list[i][1],lo=list[i-1]?.[1],hi=list[i+1]?.[1]
 let t=x<rpm?lo===undefined?1:(x-lo)/(rpm-lo):hi===undefined?1:(hi-x)/(hi-rpm)
 return Math.sin(clamp(t)*Math.PI*.5)
}
export class Mixer {
 constructor(){
   this.volumes={master:.86,sfx:.84,music:.54};this.values={};this.active=new Set();this.rack=[];this.last={};this.events=[]
   this.maximum=0;this.gather=false;this.ready=false
 }
 async preload(update){
   let complete=0
   await Promise.all(names.map(async name=>{
     let r=await fetch('assets/audio/'+name+'.wav')
     if(!r.ok)throw Error('missing sound '+name)
     this.values[name]=await r.arrayBuffer()
     update(++complete/names.length,name)
   }))
 }
 unlock(){
   if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return this.unlocking}
   let a=this.ctx=new AudioContext({latencyHint:'interactive',sampleRate:48000})
   a.resume()
   let output=this.output=a.createGain(),comp=a.createDynamicsCompressor()
   comp.threshold.value=-8;comp.knee.value=5;comp.ratio.value=10;comp.attack.value=.004;comp.release.value=.147
   let limiter=this.limiter=a.createWaveShaper()
   limiter.curve=Float32Array.from({length:8193},(_,i)=>.865*Math.tanh(((i/4096)-1)*1.27))
   output.connect(comp).connect(limiter).connect(a.destination)
   this.buses={}
   for(let name of ['player','ai','sfx','ambience','ui','music']){
     let g=this.buses[name]=a.createGain()
     if(name==='player'){
       const eq=this.eq=a.createBiquadFilter()
       eq.type='lowshelf';eq.frequency.value=211
       g.connect(eq).connect(output)
     }else g.connect(output)
   }
   this.adjust()
   this.unlocking=Promise.all(names.map(async name=>this.values[name]=await a.decodeAudioData(this.values[name]))).then(()=>{
      this.ready=true
      for(let label of ['load','off']){
        let list=label==='load'?bands:coast
        for(let [key] of list)this.rack.push({...this.play(key,'player',0,1,true),band:label})
      }
      this.world=Object.fromEntries(beds.map(k=>[k,this.play(k,['surf','birds','insect','wind'].includes(k)?'ambience':'sfx',0,1,true)]))
      this.traffic=Array.from({length:5},(_,i)=>this.play(i%2?'mid':'load','ai',0,1,true,true))
      this.bedCount=this.active.size
      this.signature()
   })
   return this.unlocking
 }
 adjust(volumes={}){
   Object.assign(this.volumes,volumes)
   if(!this.ctx)return
   let a=this.ctx.currentTime
   this.output.gain.setTargetAtTime(power(this.volumes.master),a,.027)
   for(let [key,node] of Object.entries(this.buses)){
     const v=key==='music'?this.volumes.music:this.volumes.sfx
     let base={ui:.39,player:1,ai:.67,sfx:.81,ambience:.34,music:.45}[key]
     node.gain.setTargetAtTime(power(v)*base*(this.paused&&!['ui','music'].includes(key)?.015:1),a,.039)
   }
 }
 play(key,bus,gain,rate=1,loop=false,positional=false,delay=0){
   const a=this.ctx,source=a.createBufferSource(),volume=a.createGain(),ref={key,source,volume,bus}
   source.buffer=this.values[key];source.loop=loop
   source.playbackRate.value=rate;volume.gain.value=gain
   source.connect(volume)
   if(positional){
     const pan=ref.pan=a.createPanner()
     pan.panningModel='equalpower';pan.distanceModel='inverse';pan.refDistance=4.5;pan.rolloffFactor=1.13
     volume.connect(pan).connect(this.buses[bus])
   }else volume.connect(this.buses[bus])
   this.active.add(ref);this.maximum=Math.max(this.maximum,this.active.size)
   source.onended=()=>{this.active.delete(ref);source.disconnect();volume.disconnect();ref.pan?.disconnect()}
   source.start(a.currentTime+delay)
   return ref
 }
 blip(freq=620,length=.08,gain=.28,delay=0){
   if(!this.ctx)return
   const ctx=this.ctx,osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay
   osc.type='sine';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.974,t+length)
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+.007);env.gain.exponentialRampToValueAtTime(.0001,t+length)
   osc.connect(env).connect(this.buses.ui)
   const ref={source:osc,volume:env,bus:'ui'}
   this.active.add(ref);this.maximum=Math.max(this.maximum,this.active.size)
   osc.onended=()=>{this.active.delete(ref);osc.disconnect();env.disconnect()}
   osc.start(t);osc.stop(t+length)
 }
 signature(){
   if(!this.ready)return
   ;[.665,.997,1.185,1.331].forEach((v,i)=>this.play('chime','music',.128,v,false,false,i*.16))
 }
 navigate(confirm=false){this.blip(confirm?750:514,confirm?.145:.053,.146);if(confirm)this.blip(1130,.12,.12,.047)}
 pausedMode(on){this.paused=on;this.adjust()}
 event(name,extra={}){
   if(this.gather)this.events.push({name,t:this.ctx.currentTime-this.origin,...extra})
 }
 clear(){
   if(!this.ready)return
   this.last={}
   const t=this.ctx.currentTime
   for(const ref of this.active){
     if(ref.source.loop)ref.volume.gain.setTargetAtTime(0,t,.042)
     else if(ref.bus!=='ui'){
        ref.volume.gain.cancelScheduledValues(t);ref.volume.gain.setTargetAtTime(0,t,.015);ref.source.stop(t+.078)
     }
   }
   this.pausedMode(false)
 }
 adjustVoice(v,gain,rate=1,time=.029){
   const t=this.ctx.currentTime
   v.volume.gain.setTargetAtTime(Math.max(0,gain),t,time)
   v.source.playbackRate.setTargetAtTime(clamp(rate,.3,2.5),t,.026)
 }
 update(race,phase,night){
   if(!this.ready||!race||this.paused)return
   const {w,cars,me:c}=race,r=w.r,last=this.last,t=this.ctx.currentTime
   const fast=clamp(Math.abs(c.v)/46),sport=c.type===1,rpm=c.rpm
   const throttle=smooth(0,.74,c.throttle),cut=c.shift>.044?.56:1
   const idle=phase!=='race'
   if(last.type!==c.type){this.eq.gain.setTargetAtTime(sport?-2.61:3.67,t,.07);last.type=c.type}
   for(let i=0;i<this.rack.length;i++){
     const isOff=i>=bands.length,list=isOff?coast:bands,j=isOff?i-bands.length:i
     let [name,hz]=list[j],v=this.rack[i],x=rpm*(sport?1.116:.954)
     const amp=amplitude(x,list,j),blend=isOff?(.16+.71*(1-throttle)):(.46+.54*throttle)
     let level=amp*blend*cut*(idle?.47:.862)*(sport?.919:1)
     if(!isOff&&j===0&&sport)level*=.51
     if(name==='red'&&rpm>7980)level*=.72+.25*Math.sin(37*t)
     this.adjustVoice(v,level,clamp(x/hz,.61,1.651)*(sport?1.17:.89))
   }
   if(last.gear!==undefined&&last.gear!==c.gear&&!idle){
     this.event('shift',{gear:c.gear})
     this.play('thump','sfx',.335,.98)
     if(throttle>.48)this.play('crackle','sfx',.139,1.518)
   }
   if(!last.boost&&c.boost>.22&&!idle){
     this.event('nitro');this.play('induction','sfx',.6,1.61);this.play('crackle','sfx',.36,1.3)
   }
   if(c.hit>.13&&(!last.hit||last.hit<=0)){
     this.event('impact');this.play('impact','sfx',.679+Math.min(.63,c.impact*.036),.73)
     this.play('clank','sfx',.41,.77)
   }
   if(c.slip>.24&&!last.slip&&fast>.21)this.event('slip',{slip:c.slip})
   const bridge=1.-smooth(r.span/2-4,r.span/2+5,Math.abs(c.s-r.bridge))
   if(bridge>.5&&!last.bridge)this.event('bridge')
   const n2=smooth(r.z2-36,r.z2+36,c.s),n3=smooth(r.z3-32,r.z3+32,c.s),n4=smooth(r.z4-35,r.z4+35,c.s),n1=smooth(r.length-125,r.length-67,c.s)
   const sea=1-n2+n1,forest=n4-n1,city=n3-n4
   const voice=(name,gain,rate)=>this.adjustVoice(this.world[name],gain,rate,.052)
   voice('surf',.486*sea*(night?.54:1),.98)
   voice('birds',forest*(night?.042:.39),.96)
   voice('insect',(.028+.46*forest+.041*city)*(night?1:.28),1.04)
   voice('wind',.128+.474*(n2-n3)+.316*fast*fast,.66+.32*fast)
   voice('rush',.046+.207*fast*fast,.53+.71*fast)
   if(city>.72&&(!(last.bell>0)||t-last.bell>12)){
     this.play('chime','ambience',.289,.376);last.bell=t
   }
   if(sea>.77&&(!(last.gull>0)||t-last.gull>14)){
     this.play('gull','ambience',night?.034:.184,.782);last.gull=t
   }
   voice('stone',fast*(c.ground==='curb'?.216:.053)+bridge*.181,.421+.604*fast)
   voice('dirt',(c.ground==='dirt'?.424:.0)*fast,.631+.613*fast)
   voice('gravel',(.029+(c.ground==='sand'?.672:0))*fast,.491+.713*fast)
   voice('slip',.674*c.slip,.341+.144*fast+.087*c.slip)
   voice('scrub',.316*c.slip,.541+.138*c.slip)
   voice('metal',.65*c.scrape+bridge*.077,.42+.312*fast)
   voice('hiss',.383*c.boost,.781+.918*c.boost+.251*fast)
   const rx=Math.cos(c.h),rz=Math.sin(c.h)
   for(let j=0;j<5;j++){
     const v=this.traffic[j],o=cars[j+1],x=o.x-c.x,z=o.z-c.z,dist=Math.hypot(x,z),forward=rz*x-rx*z
     let dx=Math.sin(o.h)*o.v-rz*c.v,dz=-Math.cos(o.h)*o.v+rx*c.v
     let closing=-(dx*x+dz*z)/Math.max(1.,dist)
     if(last['f'+j]*forward<0&&dist<12&&Math.abs(closing)>.16&&!idle)this.event('pass-by',{ai:o.id,distance:dist})
     last['f'+j]=forward
     v.pan.positionX.setTargetAtTime(x*rx+z*rz,t,.045)
     v.pan.positionY.setTargetAtTime(o.y-c.y,t,.045)
     v.pan.positionZ.setTargetAtTime(-forward,t,.045)
     this.adjustVoice(v,(o.finished?0:.244)*(1-smooth(46,79,dist))*(idle?.28:1),(.331+o.rpm/6660)*(1+clamp(closing/338,-.119,.119)),.044)
   }
   Object.assign(last,{gear:c.gear,boost:c.boost>.22,hit:c.hit,slip:c.slip>.24,bridge:bridge>.5})
 }
 stats(){
   return {rate:this.ctx?.sampleRate,active:this.active.size,peakVoices:this.maximum,buses:Object.keys(this.buses||{}),loops:[...this.active].filter(r=>r.source.loop).length,ai:this.traffic?.length||0,bands:this.rack.map(v=>({name:v.key,mode:v.band,length:v.source.buffer?.duration,loop:v.source.loop,buffer:v.source.buffer instanceof AudioBuffer})),events:this.events}
 }
}
