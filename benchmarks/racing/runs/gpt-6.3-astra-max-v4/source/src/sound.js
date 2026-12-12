import {clamp,smooth} from './track.js';
const {abs,sin,cos,hypot,min,max}=Math;
const files=['rpm0','rpm1','rpm2','rpm3','rpm4','rpm5','load','coast','surf','hit','scrape','boost'];
export async function samples(){
 const encoded=await Promise.all(files.map(async name=>{
  const response=await fetch('assets/'+name+'.wav');
  if(!response.ok)throw Error('audio '+name);
  return response.arrayBuffer()
 }));
 return encoded
}
export function mixer(encoded,t,settings){
 const ctx=new AudioContext({sampleRate:48000});
 const gain=(target,value=0)=>{let g=ctx.createGain();g.gain.value=value;g.connect(target);return g};
 const curve=ctx.createWaveShaper();curve.curve=Float32Array.from({length:16385},(_,i)=>.871*Math.tanh((i/8192-1)*1.85));
 curve.connect(ctx.destination);
 const master=gain(curve,.75),mix=gain(master,1);
 const buses={ui:gain(master,.4),music:gain(master,0),player:gain(mix,.66),ai:gain(mix,.32),fx:gain(mix,.65),ambient:gain(mix,.23)};
 let loops=[],ones=0,maxVoices=0,events={},lastHit=-1,lastBoost=false,gear=1,prevBridge=false,lastPass=0,ready=false,buffers={};
 const ramp=(param,n,time=.047)=>param.setTargetAtTime(n,ctx.currentTime,time);
 function event(name){if(api.capture&&events[name]===undefined)events[name]=ctx.currentTime-api.capture.start}
 function count(){maxVoices=max(maxVoices,loops.length+ones)}
 function tone(freq=622,len=.075,amp=.12,bus=buses.ui){
  const o=ctx.createOscillator(),g=gain(bus),now=ctx.currentTime;o.frequency.value=freq;o.connect(g);
  g.gain.linearRampToValueAtTime(amp,now+.007);g.gain.exponentialRampToValueAtTime(.0001,now+len);
  o.start();o.stop(now+len);ones++;count();o.onended=()=>{ones--;g.disconnect()}
 }
 function voice(name,bus,filter=0,loop=true){
  let node=ctx.createBufferSource(),g=gain(bus),f=ctx.createBiquadFilter();
  node.buffer=buffers[name];node.loop=loop;
  if(filter){f.type=filter<0?'lowpass':'bandpass';f.frequency.value=abs(filter);f.Q.value=filter>0?2.1:.72;node.connect(f);f.connect(g)}else node.connect(g);
  node.start();const v={node,g,f,name,set:(volume,speed=1)=>{
   ramp(g.gain,volume,.032);ramp(node.playbackRate,clamp(speed,.29,4),.042)
  }};
  if(loop)loops.push(v);
  else{ones++;node.onended=()=>{ones--;g.disconnect()}}
  count();return v
 }
 const api={ctx,curve,buses,loops,tone,capture:null,resetPeak(){maxVoices=loops.length+ones;events={};lastBoost=false;lastPass=0;gear=1},stats:()=>({voices:loops.length+ones,loops:loops.length,maxVoices,events,bands:loops.filter(l=>l.name.startsWith('rpm')&&l.node.buffer instanceof AudioBuffer&&l.node.loop).length}),update:()=>{},volume(){
  ramp(master.gain,settings.master);ramp(mix.gain,settings.sfx);ramp(buses.music.gain,settings.music)
 }};
 api.loaded=Promise.all(files.map(async(n,i)=>buffers[n]=await ctx.decodeAudioData(encoded[i].slice(0)))).then(()=>{
  const rpm=files.slice(0,6).map(name=>voice(name,buses.player));
  const load=voice('load',buses.player,-1800),coast=voice('coast',buses.player,-940);
  const wind=voice('surf',buses.fx,510),rolling=voice('surf',buses.fx,-235),skid=voice('scrape',buses.fx,1970),rail=voice('scrape',buses.fx,1250),bridge=voice('load',buses.fx,110);
  skid.f.Q.value=17;
  const sea=voice('surf',buses.ambient),cliff=voice('surf',buses.ambient,840),nightAir=voice('surf',buses.ambient,4900);
  const boost=voice('boost',buses.fx,960);
  const bots=Array.from({length:5},(_,i)=>{
   let pan=ctx.createPanner();pan.distanceModel='inverse';pan.refDistance=6;pan.rolloffFactor=.76;pan.connect(buses.ai);
   return {v:voice(i%2?'load':'coast',pan),pan,dist:0}
  });
  let ambientTime=0;
  api.volume();
  api.update=(r,active)=>{
   ramp(mix.gain,active?settings.sfx:0);
   if(!active)return;
   const c=r.state.cars[0],hz=c.rpm,rev=hz/8200,v=abs(c.v),power=c.gas||0;
   const f=clamp((hz-1000)/1380,0,5),ratio=settings.model===1?1.29:.951;
   const level=(.21+.196*power)*(c.shift>0?.39:1)*(hz>8200?.72:1);
   rpm.forEach((layer,i)=>layer.set(level*max(0,1-abs(i-f))**.58,ratio*(.86+.94*rev+.125*(f-i))));
   if(c.gear!==gear){event('gear shift');gear=c.gear}
   load.set(level*power*(settings.model?.65:1.15),(.68+1.44*rev)*ratio);
   coast.set((1-power)*.236+.039,(.76+.94*rev)*ratio);
   wind.set(.162*(v/40)**2,.68+v*.023);
   rolling.set(v*.003*(c.surface==='road'?1:2.14),.67+v*.025);
   ramp(rolling.f.frequency,{road:321,sand:937,curb:153,dirt:585}[c.surface]);
   let slide=smooth(.006,.08,abs(c.slip));
   skid.set(.43*slide,1.41+abs(c.slip));rail.set(c.wall?.27:0,.49+.016*v);
   if(slide>.04)event('tire slip');
   if(c.hit>.35&&ctx.currentTime-lastHit>.36){
    event('impact');voice('hit',buses.fx,0,false).set(.19+min(.51,c.hit*.07),.76);
    lastHit=ctx.currentTime
   }
   boost.set(c.boost?.25:0,1.33+.4*rev);
   if(c.boost&&!lastBoost){
    voice('boost',buses.fx,0,false).set(.682,.64);
    voice('scrape',buses.fx,0,false).set(.146,1.81);event('nitro')
   }
   lastBoost=c.boost;
   const z=t.zone(c.s),onBridge=t.bridge(((c.s%t.L)+t.L)%t.L);
   if(onBridge&&!prevBridge)event('bridge');prevBridge=onBridge;
   bridge.set(onBridge?.143:0,.56+v*.02);
   const dark=settings.night;
   ramp(sea.g.gain,z===1?(dark?.37:.53):.042,.86);
   ramp(cliff.g.gain,z===2?.37:.043,.7);ramp(nightAir.g.gain,z===4?(dark?.28:.19):.026,.67);
   if(ctx.currentTime>ambientTime){
    ambientTime=ctx.currentTime+3.85;
    const freq=z===3?652:z===1?1380:dark?4400:2910;
    if(z!==2)tone(freq,z===3?1.51:.24,.071,buses.ambient)
   }
   bots.forEach(({v:layer,pan},i)=>{
    let b=r.state.cars[i+1],x=b.x-c.x,y=b.y-c.y,z=b.z-c.z,d=hypot(x,y,z),rel=x*sin(c.h)-z*cos(c.h);
    ramp(pan.positionX,x*cos(c.h)+z*sin(c.h));ramp(pan.positionZ,-rel);ramp(pan.positionY,y);
    let doppler=clamp(1+(c.v-b.v)*Math.sign(rel)/343,.9,1.1);
    layer.set((1-smooth(50,90,d))*.29,(.85+b.rpm/5300)*doppler);
   });
   if(r.state.passes.length!==lastPass){
    lastPass=r.state.passes.length;
    let e=r.state.passes.at(-1);if(e&&(!e.passed||!e.passer))event('AI pass-by')
   }
  };
  ready=true
 });
 return api
}
export async function record(api,canvas){
 const {ctx,curve}=api;
 const code=`class OutputTap extends AudioWorkletProcessor{
  constructor(){super();this.data=new Float32Array(16384);this.n=0;
  this.port.onmessage=()=>{this.port.postMessage(this.data.slice(0,this.n));this.port.postMessage(null)}}
  process(input){const a=input[0];if(!a.length)return true;
    for(let i=0;i<a[0].length;i++){
     this.data[this.n++]=a[0][i];this.data[this.n++]=(a[1]||a[0])[i];
     if(this.n===this.data.length){this.port.postMessage(this.data,[this.data.buffer]);this.n=0;this.data=new Float32Array(16384)}
    }return true
  }
 }registerProcessor('output-tap',OutputTap)`;
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));await ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
 const tap=new AudioWorkletNode(ctx,'output-tap',{numberOfOutputs:0}),audio=ctx.createMediaStreamDestination();
 const stream=canvas.captureStream(30);stream.addTrack(audio.stream.getAudioTracks()[0]);
 const rec=new MediaRecorder(stream,{mimeType:'video/webm; codecs=vp8,opus',videoBitsPerSecond:7900000});
 let data=[],pcm=[],done,flushed,peak=0;
 const video=new Promise(ok=>done=ok),wav=new Promise(ok=>flushed=ok);
 tap.port.onmessage=e=>{if(e.data===null){flushed();return}let b=e.data;for(let a of b)peak=max(peak,abs(a));pcm.push(Int16Array.from(b,s=>Math.round(32767*s)))};
 rec.ondataavailable=e=>data.push(e.data);rec.onstop=done;
 api.resetPeak();api.capture={start:ctx.currentTime};curve.connect(tap);curve.connect(audio);rec.start(2000);
 return async()=>{
  rec.stop();curve.disconnect(tap);curve.disconnect(audio);tap.port.postMessage('end');await Promise.all([video,wav]);
  stream.getTracks().forEach(t=>t.stop());
  const length=pcm.reduce((a,b)=>a+b.byteLength,0),header=new Uint8Array(44),v=new DataView(header.buffer);
  for(let [at,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])header.set(new TextEncoder().encode(s),at);
  for(let [at,n] of [[4,length+36],[16,16],[24,ctx.sampleRate],[28,4*ctx.sampleRate],[40,length]])v.setUint32(at,n,true);
  for(let [at,n] of [[20,1],[22,2],[32,4],[34,16]])v.setUint16(at,n,true);
  api.capture=null;
  return {peakDB:20*Math.log10(peak),seconds:length/4/ctx.sampleRate,wav:new Blob([header,...pcm]),video:new Blob(data)}
 }
}
