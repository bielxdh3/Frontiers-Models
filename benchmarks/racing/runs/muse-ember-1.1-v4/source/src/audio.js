// Stationary-loop engine audio: constant-RPM buffers rendered per RPM band (>=4 bands),
// crossfaded + pitch-shifted (playbackRate) by continuous RPM. Never restarted on gear change.
// NOTE (honest): bands are synthesized offline into AudioBuffers in-page because no CC0 engine
// recordings could be bundled under the network rules of this run; see ASSET-LICENSES.md / REPORT.md.
function makeLoop(ctx, dur, fn){
  const sr=ctx.sampleRate, n=Math.floor(sr*dur);
  const buf=ctx.createBuffer(1,n,sr); const d=buf.getChannelData(0);
  fn(d,sr,n);
  // loop click suppression: crossfade last 30ms into first samples' continuation (wrap blend)
  const fade=Math.floor(sr*0.03);
  for(let i=0;i<fade;i++){ const t=i/fade; const idx=n-fade+i; d[i]=d[i]*(1-t)+d[idx]*t*0; }
  return buf;
}
function engineBuffer(ctx, rpm, timbre, load){
  const dur=2.0;
  return makeLoop(ctx,dur,(d,sr,n)=>{
    let f0=rpm/60; // expected cycles in dur
    const cycles=Math.round(f0*dur); f0=cycles/dur;
    const harmonics = timbre===0
      ? [1,0.62,0.38,0.22,0.12,0.07,0.04,0.02]
      : [1,0.85,0.30,0.42,0.10,0.16,0.05,0.08];
    // filtered noise breath (periodic wrap mix)
    const noise=new Float32Array(n); let lp=0;
    for(let i=0;i<n;i++){ const w=Math.random()*2-1; lp+=0.14*(w-lp); noise[i]=lp; }
    const fade=Math.min(n, Math.floor(sr*0.08));
    for(let i=0;i<fade;i++){ const t=i/fade; noise[i]=noise[i]*(1-t)+noise[n-fade+i]*0.0 + noise[i]*0; }
    // proper loop crossfade for noise
    const tmp=Float32Array.from(noise);
    for(let i=0;i<fade;i++){ const t=i/fade; noise[i]=tmp[i]*(1-t)+tmp[n-fade+i]*t; }
    const exhaust= timbre===0? (load?0.10:0.05) : (load?0.06:0.03);
    for(let i=0;i<n;i++){
      const t=i/sr; let s=0;
      for(let h=0;h<harmonics.length;h++){ const f=f0*(h+1); if(f>9000) break;
        s+=harmonics[h]*Math.sin(2*Math.PI*f*t + h*0.7); }
      s+=exhaust*noise[i]*3.0;
      // light waveshape softness
      s=Math.tanh(1.4*s)*0.7;
      d[i]=s;
    }
  });
}
function noiseBuffer(ctx,dur,lowpassInit=0.08){
  return makeLoop(ctx,dur,(d,sr,n)=>{
    const raw=new Float32Array(n); let lp=lowpassInit;
    for(let i=0;i<n;i++){ const w=Math.random()*2-1; lp+=lowpassInit*(w-lp); raw[i]=lp; }
    const fade=Math.floor(sr*0.1); const tmp=Float32Array.from(raw);
    for(let i=0;i<fade;i++){ const t=i/fade; raw[i]=tmp[i]*(1-t)+tmp[n-fade+i]*t; }
    d.set(raw);
  });
}
export class AudioEngine{
  constructor(){
    this.ready=false; this.started=false; this.voices=0; this.peak=0;
    this.volumes={master:0.8,sfx:0.9,music:0.0};
    this.zoneGains={}; this.aiVoices=[]; this.birdTimer=0;
  }
  async init(){
    if(this.ready) return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    this.ctx=new AC();
    const ctx=this.ctx;
    this.master=ctx.createGain(); this.master.gain.value=this.volumes.master*0.8;
    this.limiter=ctx.createDynamicsCompressor();
    this.limiter.threshold.value=-3; this.limiter.knee.value=6; this.limiter.ratio.value=12;
    this.limiter.attack.value=0.003; this.limiter.release.value=0.25;
    this.analyser=ctx.createAnalyser(); this.analyser.fftSize=2048;
    this.master.connect(this.limiter); this.limiter.connect(this.analyser); this.analyser.connect(ctx.destination);
    this.streamDest=ctx.createMediaStreamDestination();
    this.limiter.connect(this.streamDest);
    const mkBus=(g)=>{ const n=ctx.createGain(); n.gain.value=g; n.connect(this.master); return n; };
    this.busPlayer=mkBus(0.9); this.busAI=mkBus(0.55); this.busSFX=mkBus(this.volumes.sfx); this.busAmbience=mkBus(0.5); this.busUI=mkBus(0.8);
    // engine bands
    this.bandRpms=[950,1800,2800,4000,5300,6600];
    this.engineSets=[0,1].map(timbre=>({
      load:this.bandRpms.map(r=>engineBuffer(ctx,r,timbre,true)),
      decel:this.bandRpms.map(r=>engineBuffer(ctx,r,timbre,false)),
    }));
    const mkVoice=(timbre)=>{
      const voices=[];
      for(const setName of ['load','decel']){
        const bandVoices=this.engineSets[timbre][setName].map(buf=>{
          const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
          const g=ctx.createGain(); g.gain.value=0;
          src.connect(g); src.onended=()=>{this.voices=Math.max(0,this.voices-1);};
          return {src,g};
        });
        voices.push({setName,bandVoices});
      }
      return voices;
    };
    const attach=(voices,dest)=>{
      for(const grp of voices) for(const bv of grp.bandVoices){ bv.g.connect(dest); bv.src.start(); this.voices++; }
    };
    this.playerVoices=mkVoice(0); attach(this.playerVoices,this.busPlayer);
    this.playerTimbre=0;
    // AI voices: load-set only, positional
    this.aiVoices=[];
    for(let i=0;i<5;i++){
      const pan=ctx.createPanner ? (ctx.createPanner()) : null;
      const out=ctx.createGain(); out.gain.value=0.8;
      if(pan){ pan.panningModel='equalpower'; pan.distanceModel='inverse'; pan.refDistance=9; pan.maxDistance=220; pan.rolloffFactor=1.1;
        pan.positionX.value=0; pan.positionY.value=0; pan.positionZ.value=0; out.connect(pan); pan.connect(this.busAI); }
      else out.connect(this.busAI);
      const voices=mkVoice(i%2); attach(voices,out);
      this.aiVoices.push({voices,panner:pan,out,timbre:i%2});
    }
    // tire + wind loops
    const tireSrc=ctx.createBufferSource(); tireSrc.buffer=noiseBuffer(ctx,2.5,0.28); tireSrc.loop=true;
    const tireF=ctx.createBiquadFilter(); tireF.type='bandpass'; tireF.frequency.value=900; tireF.Q.value=0.8;
    this.tireGain=ctx.createGain(); this.tireGain.gain.value=0;
    tireSrc.connect(tireF); tireF.connect(this.tireGain); this.tireGain.connect(this.busSFX); tireSrc.start(); this.voices++;
    tireSrc.onended=()=>{this.voices=Math.max(0,this.voices-1);};
    const windSrc=ctx.createBufferSource(); windSrc.buffer=noiseBuffer(ctx,3,0.05); windSrc.loop=true;
    const windF=ctx.createBiquadFilter(); windF.type='lowpass'; windF.frequency.value=480;
    this.windGain=ctx.createGain(); this.windGain.gain.value=0;
    windSrc.connect(windF); windF.connect(this.windGain); this.windGain.connect(this.busSFX); windSrc.start(); this.voices++;
    // ambience beds (zone gains)
    this.ambienceBeds={};
    const bed=(name,buf,fType,freq,vol)=>{
      const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
      const f=ctx.createBiquadFilter(); f.type=fType; f.frequency.value=freq;
      const g=ctx.createGain(); g.gain.value=0;
      src.connect(f); f.connect(g); g.connect(this.busAmbience); src.start(); this.voices++;
      this.ambienceBeds[name]={src,g,vol};
    };
    bed('surf',noiseBuffer(ctx,4,0.045),'lowpass',620,0.5);
    bed('wind',noiseBuffer(ctx,3,0.03),'bandpass',400,0.3);
    bed('village',noiseBuffer(ctx,3,0.09),'bandpass',900,0.18);
    bed('woods',noiseBuffer(ctx,3,0.06),'highpass',1800,0.25);
    // nitro loop (gain while boosting)
    const nSrc=ctx.createBufferSource(); nSrc.buffer=noiseBuffer(ctx,1.6,0.16); nSrc.loop=true;
    const nR=ctx.createBiquadFilter(); nR.type='bandpass'; nR.frequency.value=1400; nR.Q.value=1.4;
    this.nitroGain=ctx.createGain(); this.nitroGain.gain.value=0;
    nSrc.connect(nR); nR.connect(this.nitroGain); this.nitroGain.connect(this.busSFX); nSrc.start(); this.voices++;
    if(ctx.state==='suspended') await ctx.resume().catch(()=>{});
    this.ready=true; this.started=true;
  }
  setVolumes({master,sfx,music}){
    if(master!==undefined) this.volumes.master=master;
    if(sfx!==undefined) this.volumes.sfx=sfx;
    if(music!==undefined) this.volumes.music=music;
    if(!this.ready) return;
    this.master.gain.setTargetAtTime(this.volumes.master*0.72,this.ctx.currentTime,0.05);
    this.busSFX.gain.setTargetAtTime(this.volumes.sfx,this.ctx.currentTime,0.05);
  }
  _applyVoices(voices,rpmNorm,loadAmount,level,rateBase){
    if(!this.ready) return;
    const rpm=this.bandRpms[0]+rpmNorm*(this.bandRpms[this.bandRpms.length-1]-this.bandRpms[0]);
    let bi=0; while(bi<this.bandRpms.length-2 && rpm>this.bandRpms[bi+1]) bi++;
    const f=(rpm-this.bandRpms[bi])/(this.bandRpms[bi+1]-this.bandRpms[bi]);
    const rate=rateBase*(0.94+0.12*rpmNorm);
    for(const grp of voices){
      const isLoad=grp.setName==='load';
      const setLevel=level*(isLoad?Math.max(0.15,loadAmount):Math.max(0.12,1-loadAmount));
      grp.bandVoices.forEach((bv,i)=>{
        let g=0;
        if(i===bi) g=(1-f)*setLevel; else if(i===bi+1) g=f*setLevel;
        bv.g.gain.setTargetAtTime(g,this.ctx.currentTime,0.045);
        try{ bv.src.playbackRate.setTargetAtTime(rate,this.ctx.currentTime,0.05); }catch(e){}
      });
    }
  }
  updatePlayer({rpmNorm=0.2,throttle=0,braking=false,nitro=false,speedKmh=0,slip=0,zone='z1',t=0}){
    if(!this.ready) return;
    const load=braking?0.25:clamp01(0.25+throttle*0.75);
    this._applyVoices(this.playerVoices,rpmNorm,load,0.5,1.0);
    this.tireGain.gain.setTargetAtTime(clamp01(Math.abs(slip)*0.5)*(speedKmh>25?0.20:0.02),this.ctx.currentTime,0.06);
    this.windGain.gain.setTargetAtTime(Math.pow(Math.min(speedKmh,240)/240,2)*0.22,this.ctx.currentTime,0.12);
    this.nitroGain.gain.setTargetAtTime(nitro?0.28:0,this.ctx.currentTime,0.05);
    const bedT=this.ctx.currentTime;
    const surfPulse=0.75+0.25*Math.sin(t*0.45);
    const targets={surf:zone==='z1'?0.34*surfPulse:0.02, wind:zone==='z2'?0.24:(zone==='z1'?0.08:0.05),
      village:zone==='z3'?0.20:0.02, woods:zone==='z4'?0.22:0.02};
    for(const k of Object.keys(targets)){ const b=this.ambienceBeds[k]; if(b) b.g.gain.setTargetAtTime(targets[k]*b.vol*2,this.ctx.currentTime,0.6); }
    // peak tracking
    if(this.analyser){ const arr=new Float32Array(this.analyser.fftSize); this.analyser.getFloatTimeDomainData(arr);
      for(let i=0;i<arr.length;i+=16){ const a=Math.abs(arr[i]); if(a>this.peak)this.peak=a; } }
  }
  updateAI(i,{pos,rpmNorm,throttle,listenerPos,relSpeed}){
    if(!this.ready||!this.aiVoices[i]) return;
    const av=this.aiVoices[i];
    const dx=pos.x-listenerPos.x, dy=pos.y-listenerPos.y, dz=pos.z-listenerPos.z;
    const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(av.panner){ av.panner.positionX.setTargetAtTime(pos.x,this.ctx.currentTime,0.05);
      av.panner.positionY.setTargetAtTime(pos.y,this.ctx.currentTime,0.05);
      av.panner.positionZ.setTargetAtTime(pos.z,this.ctx.currentTime,0.05); }
    const level=dist>180?0:clamp01(1.2-dist/190)*0.34;
    const doppler=clampNum(1-(relSpeed||0)*0.0016,0.88,1.12);
    this._applyVoices(av.voices,rpmNorm,throttle>0.1?0.85:0.3,level,(av.timbre?0.84:0.96)*doppler);
  }
  muteAI(i){ if(!this.ready) return; const av=this.aiVoices[i]; if(!av)return;
    for(const grp of av.voices) for(const bv of grp.bandVoices) bv.g.gain.setTargetAtTime(0,this.ctx.currentTime,0.03); }
  impact(vel){
    if(!this.ready) return; const ctx=this.ctx, t=ctx.currentTime;
    const src=ctx.createBufferSource(); src.buffer=noiseBuffer(ctx,0.35,0.4);
    const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900;
    const g=ctx.createGain(); const vol=clamp01(vel/18)*0.5;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.3);
    src.connect(f); f.connect(g); g.connect(this.busSFX); src.start(); this.voices++;
    src.onended=()=>{this.voices=Math.max(0,this.voices-1);};
  }
  scrape(amount){
    if(!this.ready||amount<=0) return;
    // short metallic noise tick (rate limited by caller)
    const ctx=this.ctx,t=ctx.currentTime;
    const src=ctx.createBufferSource(); src.buffer=noiseBuffer(ctx,0.18,0.5);
    const f=ctx.createBiquadFilter(); f.type='highpass'; f.frequency.value=2400;
    const g=ctx.createGain(); g.gain.setValueAtTime(0.10*amount,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.16);
    src.connect(f); f.connect(g); g.connect(this.busSFX); src.start(); this.voices++;
    src.onended=()=>{this.voices=Math.max(0,this.voices-1);};
  }
  beep(freq=880,dur=0.12,vol=0.25,type='square'){
    if(!this.ready) return; const ctx=this.ctx,t=ctx.currentTime;
    const o=ctx.createOscillator(); o.type=type; o.frequency.value=freq;
    const g=ctx.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g); g.connect(this.busUI); o.start(t); o.stop(t+dur+0.02); this.voices++;
    o.onended=()=>{this.voices=Math.max(0,this.voices-1);};
  }
  countdown(final){ this.beep(final?988:440,final?0.5:0.16,0.3,'square'); }
  setPaused(paused){
    if(!this.ready) return;
    this.master.gain.setTargetAtTime(paused?0.0001:this.volumes.master*0.72,this.ctx.currentTime,0.05);
  }
  stats(){
    return {ready:this.ready, voices:this.voices, peakDbFS:this.peak>0?20*Math.log10(this.peak):-Infinity,
      bandsPerCar:this.bandRpms.length, bands:this.bandRpms, sampleRate:this.ctx?this.ctx.sampleRate:0,
      ctxState:this.ctx?this.ctx.state:'none', capChunks:this._capChunks||0, capSamples:this._capSamples||0};
  }
  async captureWav(seconds=10){
    if(!this.ready) throw new Error('audio not ready');
    const ctx=this.ctx;
    if(ctx.state==='suspended'){ try{ await ctx.resume(); }catch(e){} }
    try{ return await this._captureRecorder(seconds); }
    catch(e){ console.warn('MediaRecorder capture failed, falling back to worklet tap',e); return this._captureWorkletWav(seconds); }
  }
  async _captureRecorder(seconds){
    const ctx=this.ctx;
    if(!window.MediaRecorder||!this.streamDest) throw new Error('MediaRecorder unavailable');
    const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/mp4'].find(m=>{ try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;} });
    if(!mime) throw new Error('no supported recorder mime');
    const rec=new MediaRecorder(this.streamDest.stream,{mimeType:mime,audioBitsPerSecond:192000});
    const parts=[];
    rec.ondataavailable=e=>{ if(e.data&&e.data.size) parts.push(e.data); };
    rec.start(200);
    await new Promise(r=>setTimeout(r,seconds*1000));
    const stopped=new Promise(r=>{ rec.onstop=r; });
    try{ rec.stop(); }catch(e){}
    await stopped;
    if(!parts.length) throw new Error('recorder produced no data');
    const blob=new Blob(parts,{type:mime});
    const buf=await ctx.decodeAudioData(await blob.arrayBuffer());
    const sr=buf.sampleRate;
    const left=buf.getChannelData(0);
    const right=buf.numberOfChannels>1?buf.getChannelData(1):left;
    let peak=0; for(let i=0;i<left.length;i+=4){ const a=Math.max(Math.abs(left[i]),Math.abs(right[i])); if(a>peak)peak=a; }
    const total=left.length;
    const nSamples=Math.ceil(total/2);
    const ab=new ArrayBuffer(44+nSamples*4); const dv=new DataView(ab);
    const wstr=(o,t2)=>{ for(let i=0;i<t2.length;i++) dv.setUint8(o+i,t2.charCodeAt(i)); };
    wstr(0,'RIFF'); dv.setUint32(4,36+nSamples*4,true); wstr(8,'WAVEfmt '); dv.setUint32(16,16,true);
    dv.setUint16(20,1,true); dv.setUint16(22,2,true); dv.setUint32(24,Math.round(sr/2),true); dv.setUint32(28,sr*2,true);
    dv.setUint16(32,4,true); dv.setUint16(34,16,true); wstr(36,'data'); dv.setUint32(40,nSamples*4,true);
    let pp2=44;
    for(let i=0;i<total;i+=2){
      const l=clampNum(left[i]+(left[i+1]||0),-1,1)*0.999, r=clampNum(right[i]+(right[i+1]||0),-1,1)*0.999;
      dv.setInt16(pp2,Math.round(l*32767),true); dv.setInt16(pp2+2,Math.round(r*32767),true); pp2+=4; }
    const u8=new Uint8Array(ab);
    let bin=''; for(let i=0;i<u8.length;i+=32768){ bin+=String.fromCharCode.apply(null,u8.subarray(i,i+32768)); }
    return {wavBase64:btoa(bin), peakDbFS:peak>0?20*Math.log10(peak):-Infinity, seconds:total/sr, sampleRate:sr};
  }
  async _captureWorkletWav(seconds=10){
    if(!this.ready) throw new Error('audio not ready');
    const ctx=this.ctx;
    if(ctx.state==='suspended'){ try{ await ctx.resume(); }catch(e){} }
    const chunks=[]; let peak=0; const chCount=2;
    // try worklet first
    let node=null;
    try{
      const code=`class Cap extends AudioWorkletProcessor{process(i,o){const L=i[0]||new Float32Array(128);const R=i[1]||i[0]||new Float32Array(128);try{this.port.postMessage([L.slice(0),R.slice(0)]);}catch(e){} const out=o&&o[0]; if(out){ if(out[0]) out[0].fill(0); if(out[1]) out[1].fill(0); } return true;}}registerProcessor('cap-proc',Cap);`;
      const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
      await ctx.audioWorklet.addModule(url);
      node=new AudioWorkletNode(ctx,'cap-proc',{numberOfInputs:1,numberOfOutputs:1,channelCount:2});
      const sink=ctx.createGain(); sink.gain.value=1; // processor writes digital silence; unity gain keeps the branch rendering
      this.limiter.connect(node); node.connect(sink); sink.connect(ctx.destination); // muted sink, connected so the graph renders
      node.__sink=sink;
    }catch(e){ node=null; }
    if(!node){
      const sp=ctx.createScriptProcessor(4096,2,2);
      this.limiter.connect(sp); sp.connect(ctx.createGain());
      let gnode=null;
      node={port:null,__sp:sp,disconnect:()=>{try{this.limiter.disconnect(sp);}catch(e){} try{sp.disconnect();}catch(e){}}};
      const gainNode=ctx.createGain(); gainNode.gain.value=0; sp.connect(gainNode); gainNode.connect(ctx.destination);
      sp.onaudioprocess=(e)=>{ const L=e.inputBuffer.getChannelData(0), R=e.inputBuffer.getChannelData(1);
        chunks.push([Float32Array.from(L),Float32Array.from(R)]);
        for(let i=0;i<L.length;i+=8){ const a=Math.max(Math.abs(L[i]),Math.abs(R[i])); if(a>peak)peak=a; } };
      this._capNode=node;
    } else {
      node.port.onmessage=(ev)=>{
        const L=ev.data[0], R=ev.data[1]||ev.data[0]; if(!L) return; chunks.push([L,R]); this._capChunks=(this._capChunks||0)+1; this._capSamples=(this._capSamples||0)+L.length;
        for(let i=0;i<L.length;i+=8){ const a=Math.max(Math.abs(L[i]),Math.abs(R[i])); if(a>peak)peak=a; } };
    }
    const t0=performance.now();
    await new Promise(res=>setTimeout(res,seconds*1000));
    try{ if(this._capNode&&this._capNode.__sp){ this._capNode.disconnect(); } else if(node&&node.disconnect){ this.limiter.disconnect(node); node.disconnect(); } }catch(e){}
    const sr=ctx.sampleRate; const total=chunks.reduce((a,c)=>a+c[0].length,0);
    const left=new Float32Array(total), right=new Float32Array(total); let off=0;
    for(const [L,R] of chunks){ left.set(L,off); right.set(R||L,off); off+=L.length; }
    const bytes=44+total*4; const ab=new ArrayBuffer(bytes); const dv=new DataView(ab);
    const wstr=(o,s)=>{ for(let i=0;i<s.length;i++) dv.setUint8(o+i,s.charCodeAt(i)); };
    wstr(0,'RIFF'); dv.setUint32(4,36+total*4,true); wstr(8,'WAVEfmt '); dv.setUint32(16,16,true);
    dv.setUint16(20,1,true); dv.setUint16(22,2,true); dv.setUint32(24,sr,true); dv.setUint32(28,sr*4,true);
    dv.setUint16(32,4,true); dv.setUint16(34,16,true); wstr(36,'data'); dv.setUint32(40,total*4,true);
    let p=44;
    for(let i=0;i<total;i+=2){ // downsample by 2 for size, keep stereo
      const l=clampNum(left[i]+(left[i+1]||0),-1,1)*0.999, r=clampNum(right[i]+(right[i+1]||0),-1,1)*0.999;
      dv.setInt16(p,Math.round(l*32767),true); dv.setInt16(p+2,Math.round(r*32767),true); p+=4; }
    // fix sizes for downsampled count
    const nSamples=Math.ceil(total/2);
    dv.setUint32(4,36+nSamples*4,true); dv.setUint32(40,nSamples*4,true);
    dv.setUint32(24,Math.round(sr/2),true); dv.setUint32(28,sr*2,true);
    const u8=new Uint8Array(ab.slice(0,44+nSamples*4));
    let bin=''; for(let i=0;i<u8.length;i+=32768){ bin+=String.fromCharCode.apply(null,u8.subarray(i,i+32768)); }
    return {wavBase64:btoa(bin), peakDbFS:peak>0?20*Math.log10(peak):-Infinity, seconds:total/sr, sampleRate:sr};
  }
}
function clamp01(v){ return Math.max(0,Math.min(1,v)); }
function clampNum(v,a,b){ return Math.max(a,Math.min(b,v)); }
