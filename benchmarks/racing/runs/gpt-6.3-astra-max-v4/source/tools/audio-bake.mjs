import ffmpeg from 'ffmpeg-static';
import {execFileSync} from 'node:child_process';
const source={load:'Car_Engine_Loop',coast:'Car_Engine_Loop_2',surf:'wave_01_cc0-18363__jasinski__alkaibeach',boost:'qubodup-megaswosh1',hit:'qubodup-crash',scrape:'Car_Parking_Brake'};
for(let i=0;i<6;i++)source['rpm'+i]='loop_'+i+(i?'_0':'');
for(let [name,id] of Object.entries(source)){
 const ext=id.startsWith('wave')?'flac':id.startsWith('loop')||name==='boost'?'wav':'ogg';
 const raw=execFileSync(ffmpeg,['-v','error','-i','tools/'+id+'.'+ext,'-t','10','-ac','1','-ar','44100','-f','s16le','pipe:1']);
 const samples=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2);
 let max=0,total=0;
 for(let i of samples){max=Math.max(max,Math.abs(i));total+=i}
 const fade=Math.min(2048,Math.floor(samples.length*.09)),n=samples.length-fade;
 for(let i=0;i<n;i++){
  let s=i<fade?samples[n+i]*(1-i/fade)+samples[i]*i/fade:samples[i];
  samples[i]=Math.max(-32000,Math.min(32000,(s-total/samples.length)*29000/max));
 }
 console.log(name,n/44100,max);
 execFileSync(ffmpeg,['-y','-v','error','-f','s16le','-ar','44100','-ac','1','-i','pipe:0','assets/'+name+'.wav'],{input:raw.subarray(0,n*2)});
}
