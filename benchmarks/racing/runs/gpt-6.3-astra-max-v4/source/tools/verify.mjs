import {open} from './open.mjs';
import {handling} from './test.mjs';
import {journey} from './journey.mjs';
import {path,shots} from './shots.mjs';
import {sheet,ref} from './sheet.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import ffmpeg from 'ffmpeg-static';
import os from 'node:os';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {results} from './results.mjs';
const dir='verification/';
fs.mkdirSync(dir+'compare',{recursive:true});fs.mkdirSync(dir+'sweep',{recursive:true});
const log=(name,obj)=>fs.writeFileSync(dir+name+'.json',JSON.stringify(obj,null,2));
const files=fs.readdirSync('dist',{recursive:true}).filter(x=>fs.statSync('dist/'+x).isFile());
const bytes=files.reduce((sum,x)=>sum+fs.statSync('dist/'+x).size,0);
const report={staticBytes:bytes,files:files.length,browser:'',cpu:os.cpus()[0].model,errors:[]};
async function performanceTests(page){
 const cases=[];
 for(let [quality,night] of [[1,0],[1,1],[0,0],[0,1]]){
  let stats=await page.evaluate(async([quality,night])=>{
   dev.shot(5);dev.cfg.quality=quality;dev.cfg.night=night;dev.environment();
   dev.auto(true);dev.freeze(false);
   const frame=()=>new Promise(ok=>requestAnimationFrame(ok));
   for(let i=0;i<30;i++)await frame();
   const t0=await frame();let last=t0,intervals=[];
   const start=dev.live.r.state.cars[0].s;
   while(last-t0<5300){
    const time=await frame();intervals.push(time-last);last=time
   }
   dev.freeze(true);
   let {r,pipe,t}=dev.live;
   const order=intervals.slice().sort((a,b)=>b-a),count=Math.ceil(order.length*.01);
   return {quality:quality?'High':'Low',light:night?'Night':'Golden hour',start,end:r.state.cars[0].s,
    active:r.state.cars.filter(c=>c.v>1&&t.zone(c.s)===3).length,
    viewport:[innerWidth,innerHeight],target:[pipe.frame.width,pipe.frame.height],shadow:pipe.csm.lights[0].shadow.map.width,
    frames:intervals.length,avg:intervals.length*1000/(last-t0),low:count*1000/order.slice(0,count).reduce((a,b)=>a+b,0),intervals}
  },[quality,night]);
  console.log(stats.quality,stats.light,stats.frames,'frames',stats.avg.toFixed(1),'FPS',stats.low.toFixed(1),'low');
  assert(stats.active===6&&stats.start>=1124&&stats.end<1771);
  cases.push(stats)
 }
 log('performance',cases);return cases
}
async function sweep(page){
 const length=await page.evaluate(()=>dev.length),manifest=[];
 for(let low of [false,true]){
  const all=[];
  for(let i=0;i<length;i+=25){
   const jpg=await page.evaluate(([s,low])=>{
    dev.shot(1,false,s,low);let c=document.createElement('canvas');c.width=416;c.height=234;
    const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(dev.live.pipe.renderer.domElement,0,0,c.width,c.height);
    g.fillStyle='#06121acb';g.fillRect(7,7,74,23);g.fillStyle='#fff';g.font='bold 13px Arial';g.fillText((low?'L ':'H ')+s+'m',12,23);
    return c.toDataURL('image/jpeg',.89).split(',')[1]
   },[i,low]);
   const file=dir+'sweep/'+(low?'low-':'high-')+String(i).padStart(4,'0')+'.jpg';
   fs.writeFileSync(file,Buffer.from(jpg,'base64'));all.push(file);manifest.push({s:i,file})
  }
  console.log('sweep',low?'Low':'High',all.length);
  await sheet(all,dir+(low?'sweep-low.png':'sweep-high.png'),11,240,135)
 }
 await sheet([dir+'sweep-high.png',dir+'sweep-low.png'],dir+'sweep-sheet.png',1,2640,1485);
 log('sweep-index',manifest);return manifest.length
}
async function media(){
 const dest=dir+'volta.webm';
 const ff=spawnSync(ffmpeg,['-hide_banner','-i',dest,'-map','0:v:0','-map','0:a:0','-c','copy','-f','null','-'],{encoding:'utf8'});
 fs.writeFileSync(dir+'streams.log',ff.stderr);
 assert.equal(ff.status,0);assert(ff.stderr.includes('1920x1080')&&ff.stderr.includes('opus'));
 const wav=fs.readFileSync(dir+'audio-volta.wav');
 assert.equal(wav.toString('ascii',0,4),'RIFF');
 let peak=0;for(let i=44;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
 const pcmDB=20*Math.log10(peak/32767);assert(pcmDB<=-1&&pcmDB>-60);
 for(let n of [7,24,57])execFileSync(ffmpeg,['-v','error','-ss',String(n),'-i',dest,'-frames:v','1','-vf','scale=960:-1','-y',dir+'p5-'+n+'.png']);
 await sheet([dir+'p5-7.png',ref(13),dir+'p5-24.png',dir+'p5-57.png'],dir+'p5-journey.png',2,672,378);
 return {pcmDB,videoBytes:fs.statSync(dest).size,wavBytes:wav.length}
}
let close;
try{
 assert(bytes<=400e6&&!files.some(x=>x.includes('refs')));
 let test=handling();log('handling',test);
 let context=await open('still');close=context.close;
 const {page,errors,browser}=context;
 report.browser=browser.version();
 await page.waitForFunction(()=>window.dev,null,{timeout:50000});
 report.world=await page.evaluate(()=>dev.world);
 report.journey=await journey(page,errors);
 report.media=await media();
 report.scene=JSON.parse(fs.readFileSync(dir+'scene-stats.json'));
 report.performance=await performanceTests(page);
 const ids=Array.from({length:15},(_,i)=>i+1);
 await shots(page,ids);
 for(let id of ids){
  const meta=await sharp(path(id)).metadata();
  assert(meta.width===1920&&meta.height===1080)
 }
 await sheet(ids.map(path),dir+'gallery.png',3,592,333);
 report.thumbnails=await sweep(page);
 assert.equal(errors.length,0,errors.join('\n'));
 report.finished=true;
 if(report.performance.some(p=>p.avg<60))report.errors.push('Average below 60 FPS in at least one local village run.');
 if(report.errors.length)process.exitCode=1;
}catch(e){
 console.error(e);report.errors.push(e.stack||String(e));process.exitCode=1
}finally{
 if(close)await close();
 log('verification',report);
 results(report)
}
