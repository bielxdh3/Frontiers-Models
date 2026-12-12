import fs from 'node:fs';
const fixed=n=>Number(n).toFixed(2);
const stamp=n=>Number.isFinite(n)?String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')+'.'+String(Math.floor((n%1)*100)).padStart(2,'0'):'not captured';
export function results(r){
 let s='# Porto Lume verification\n\n';
 if(r.errors.length)s+='**Failure**\n\n'+r.errors.map(e=>'    '+e.split('\n').join('\n    ')).join('\n')+'\n\n';
 if(r.finished){
  let a=r.journey.audio,c=r.journey.cycles,w=r.scene.world,p=r.scene.pipeline;
  let metrics='| Quality | Light | Internal | Frames | Average FPS | 1% low FPS |\n| --- | --- | --- | ---: | ---: | ---: |\n'+r.performance.map(o=>'| '+[o.quality,o.light,o.target.join(' × '),o.frames,fixed(o.avg),fixed(o.low)].join(' | ')+' |').join('\n');
  const hardware=r.scene.gpu+' · '+r.cpu+' · Chromium '+r.browser+' · 1920 × 1080';
  s+='**'+(r.errors.length?'Verification completed with issues.':'Automated checks passed on the local machine.')+'** The run covers the hardware below. No RTX 3060 or integrated-GPU result is inferred. The photographs remain a qualitative target.\n\n';
  s+='## Performance in the village\n\n'+hardware+'\n\n'+metrics+'\n\nAfter 30 warmup frames, each case takes 5.3 seconds of animation-frame intervals while all six cars drive through Z3. The 1% low is the reciprocal of the mean of the slowest one percent of frame intervals. Display pacing and background load can influence these figures. See performance.json.\n\n';
  const readme=fs.readFileSync('README.md','utf8').split('<!-- results -->')[0];
  fs.writeFileSync('README.md',readme.trimEnd()+'\n\n<!-- results -->\n## Measured locally\n\n'+hardware+'\n\n'+metrics+'\n\nThe figures cover this PC with hardware accelerated WebGL2. Neither a 3060 nor integrated graphics was tested. Static web payload is '+fixed(r.staticBytes/1e6)+' MB.\n');
  s+='## Racing and controls\n\n';
  for(let n of [3,6]){
   const x=r.journey['race'+n],player=x.vehicles[0];
   s+='- '+n+' laps, '+(n===3?'Golden hour':'Night')+' in '+stamp(player.finish)+', best lap '+stamp(player.best)+'. '+x.passes.filter(o=>o.passer&&o.passed).length+' AI-on-AI passes, '+x.vehicles.flatMap(v=>v.resets).length+' resets, '+x.cameraErrors.length+' invalid camera samples. Longest off-road or stuck interval was '+fixed(x.peakOff)+' s.\n'
  }
  s+='\nThe first lap uses real time, a keyboard launch, then a test driver. Later laps run the same fixed physics with renders sampled between batches. The camera checks cover rendered frames. Wheel contacts are queried during every vehicle step. A separate test rejects an off-course lap. Keyboard D and A displaced the car '+fixed(r.journey.keys.KeyD.lane)+' m and '+fixed(r.journey.keys.KeyA.lane)+' m respectively over 0.6 s. Shift raised final speed from '+fixed(r.journey.keys.none.speed)+' to '+fixed(r.journey.keys.ShiftLeft.speed)+' m/s.\n\n';
  s+='## World and rendering\n\nLength '+fixed(w.L)+' m, minimum radius '+fixed(w.minRadius)+' m, peak banking '+fixed(w.maxBank)+'°, maximum grade '+fixed(w.maxGrade*100)+'%, road edge gap '+fixed(w.edgeGap)+' m. '+w.count+' registered objects, '+w.errors.length+' errors. '+r.scene.village.count+' buildings in '+r.scene.village.tiers+' tiers with '+r.scene.village.styles+' designs. '+r.scene.cars.map(m=>m.name+' has '+m.triangles+' triangles and '+m.materials+' materials').join('. ')+'. Live shadow sizes '+p.shadowMaps.map(m=>m.join('×')).join(', ')+', '+p.msaa+'× MSAA, '+p.roadAnisotropy+'× road filtering. Inspect scene-stats.json for file maps, renderer and node checks.\n\n';
  s+='## Audio and restart hygiene\n\nThe stereo post-limiter tap ran for '+fixed(a.seconds)+' s. Peak '+fixed(a.peakDB)+' dBFS, PCM file peak '+fixed(r.media.pcmDB)+' dBFS. Maximum '+a.maxVoices+' simultaneous sources during recording. Voices before and after three cycles, in order, were '+c.map(o=>o.voices).join(', ')+'. Collected heap in MB was '+c.map(o=>fixed(o.heap/1e6)).join(', ')+'.\n\n| First event | Audio time |\n| --- | --- |\n'+Object.entries(a.events).map(([k,v])=>'| '+k+' | '+stamp(v)+' |').join('\n')+'\n\nTimes are measured from the audio context at the first in-game event. See journey.json, streams.log and audio-volta.wav.\n\n';
  s+='## Capture coverage\n\nFifteen 1920 × 1080 frames, reference pairs in compare/ and '+r.thumbnails+' chase thumbnails at 25 m spacing, across both quality levels. The scripted capture positions use rolling starts for driving views, fixed inspection poses for the showcase, sand, road and parked car, and a vector plan derived from the spline. Static web payload '+fixed(r.staticBytes/1e6)+' MB.\n\n';
 }
 if(fs.existsSync('tools/critique.md'))s+=fs.readFileSync('tools/critique.md','utf8');
 fs.writeFileSync('verification/REPORT.md',s)
}
