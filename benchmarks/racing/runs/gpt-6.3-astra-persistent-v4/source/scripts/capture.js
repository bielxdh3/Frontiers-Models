const processor=`
class RaceBusTap extends AudioWorkletProcessor{
 constructor(){
   super()
   this.i=0
   this.data=new Int16Array(32768)
   this.record=false
   this.port.onmessage=e=>{
     if(e.data==='start'){this.record=true;this.port.postMessage('start')}
     if(e.data==='finish'){this.record=false;this.chunk();this.port.postMessage('done')}
   }
 }
 chunk(){
   if(this.i>0){const buf=this.data.slice(0,this.i);this.port.postMessage(buf,[buf.buffer]);this.i=0}
 }
 process(inputs){
   const input=inputs[0]
   if(!this.record||!input.length)return true
   for(let i=0;i<input[0].length;i++){
     this.data[this.i++]=Math.round(32767*input[0][i])
     this.data[this.i++]=Math.round(32767*(input[1]||input[0])[i])
     if(this.i===this.data.length)this.chunk()
   }
   return true
 }
}
registerProcessor('race-bus-tap',RaceBusTap)`
function wav(parts,rate){
 const length=parts.reduce((a,b)=>a+b.byteLength,0),buf=new ArrayBuffer(44),view=new DataView(buf)
 function chars(i,t){for(let j=0;j<t.length;j++)view.setUint8(i+j,t.charCodeAt(j))}
 const w=(p,n)=>view.setUint32(p,n,true),s=(p,n)=>view.setUint16(p,n,true)
 chars(0,'RIFF');w(4,36+length);chars(8,'WAVEfmt ');w(16,16);s(20,1);s(22,2);w(24,rate);w(28,rate*4);s(32,4);s(34,16);chars(36,'data');w(40,length)
 return new Blob([buf,...parts],{type:'audio/wav'})
}
export async function prepare(g){
 const mix=g.audio,ctx=mix.ctx
 await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([processor],{type:'text/javascript'})))
 const tap=new AudioWorkletNode(ctx,'race-bus-tap',{channelCountMode:'explicit',channelCount:2,outputChannelCount:[2]})
 const audio=[],video=[]
 mix.limiter.connect(tap);tap.connect(ctx.destination)
 const destination=ctx.createMediaStreamDestination()
 mix.limiter.connect(destination)
 let output=document.createElement('canvas')
 output.width=g.gpu.domElement.width;output.height=g.gpu.domElement.height
 const c=output.getContext('2d',{alpha:false,desynchronized:true})
 const stream=output.captureStream(30)
 stream.addTrack(destination.stream.getAudioTracks()[0])
 const record=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',audioBitsPerSecond:160000,videoBitsPerSecond:11000000})
 record.ondataavailable=e=>{if(e.data.size)video.push(e.data)}
 let ended,pcmEnd
 const done=new Promise(res=>ended=res),flushed=new Promise(res=>pcmEnd=res)
 record.onstop=ended
 record.onerror=e=>{window.captureError=String(e.error);console.error(e.error)}
 tap.port.onmessage=e=>{
   if(e.data==='done')pcmEnd()
   else if(e.data==='start')mix.origin=ctx.currentTime
   else audio.push(e.data)
 }
 let last=-1000,frames=0,stopped=false,start
 async function finish(){
   stopped=true;g.manual=true;g.afterFrame=null;g.control=null;mix.gather=false
   tap.port.postMessage('finish')
   record.stop()
   await Promise.all([done,flushed])
   mix.limiter.disconnect(tap);tap.disconnect();mix.limiter.disconnect(destination)
   for(let tr of stream.getTracks())tr.stop()
   const sound=wav(audio,ctx.sampleRate)
   let peak=0,square=0,number=0
   for(let part of audio)for(let x of part){
     peak=Math.max(peak,Math.abs(x));square+=(x/32768)**2;number++
   }
   window.clips=[new Blob(video,{type:'video/webm'}),sound]
   window.recorded={events:mix.events,frames,rate:ctx.sampleRate,length:number/(2*ctx.sampleRate),wall:(performance.now()-start)/1000,
     lap:g.race.me.lapTimes[0],rmsDB:10*Math.log10(square/number),peakDB:20*Math.log10(peak/32768),bytes:window.clips.map(v=>v.size),voices:mix.maximum,passed:g.race.passes.length}
 }
 return ()=>{
   mix.origin=ctx.currentTime;mix.gather=true;mix.events=[];mix.maximum=mix.active.size
   start=performance.now();tap.port.postMessage('start');record.start(1000)
   g.afterFrame=()=>{
     if(stopped)return
     const now=performance.now()
     if(now-last>30){
        c.drawImage(g.gpu.domElement,0,0,output.width,output.height)
        c.drawImage(g.hud.canvas,0,0,output.width,output.height)
        frames++;last=now
     }
     if(g.race.me.lapTimes.length&&g.race.time-g.race.me.lapStart>.85)finish()
     else if(g.race.time>158){window.captureError='lap timeout';finish()}
   }
   g.last=performance.now();g.manual=false
 }
}
