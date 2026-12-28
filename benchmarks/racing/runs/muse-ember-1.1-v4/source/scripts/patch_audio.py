import pathlib
p=pathlib.Path('src/audio.js'); s=p.read_text()
old="""  async captureWav(seconds=10){
    if(!this.ready) throw new Error('audio not ready');"""
new="""  async captureWav(seconds=10){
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
    if(!this.ready) throw new Error('audio not ready');"""
assert old in s
s=s.replace(old,new,1)
p.write_text(s)
print('ok')
