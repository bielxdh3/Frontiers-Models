import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {execFileSync,spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {compare} from './compare.mjs'
const run=(...args)=>execFileSync(ffmpeg.path,['-hide_banner','-loglevel','error','-y',...args],{stdio:'pipe'})
export async function media(lap='verification/volta.webm'){
 const source='output/lap-original.webm'
 fs.copyFileSync(lap,source)
 run('-i',source,'-map','0:v:0','-map','0:a:0','-c','copy',lap)
 const probe=spawnSync(ffmpeg.path,['-hide_banner','-i',lap,'-t','0.125','-f','null','-'],{encoding:'utf8'}).stderr
 assert(/Video: vp8/.test(probe)&&/Audio: opus/.test(probe)&&probe.includes('1920x1080'))
 console.log(probe.slice(0,660))
 const wav=fs.readFileSync('verification/audio-volta.wav')
 assert(wav.toString('ascii',0,4)==='RIFF')
 const rate=wav.readUInt32LE(24)
 let peak=0,n=0
 for(let k=44;k<wav.length;k+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(k))/32768)
 const verified={container:probe,peakDB:20*Math.log10(peak),duration:(wav.length-44)/(rate*4),sampleRate:rate}
 assert(verified.peakDB<=-1)
 fs.writeFileSync('verification/media.json',JSON.stringify(verified,null,2))
 run('-i',lap,'-vf','fps=1/9,scale=448:252,tile=3x4','-frames:v','1','verification/lap-sheet.png')
 run('-ss','4.9','-i',lap,'-frames:v','1','verification/gates/p5-pack.png')
 await compare(['verification/gates/p5-pack.png'],[9,13],'verification/gates/p5-compare.png',784)
 return verified
}
