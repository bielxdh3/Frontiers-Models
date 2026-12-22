import {readFileSync,readdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const require=createRequire(import.meta.url)
const probe=require('@ffprobe-installer/ffprobe').path
const read=file=>readFileSync(file,'utf8')
const evidence=process.argv[2]||'verification'
const staticDir=process.argv[3]||'dist'
const names=['opening','overview','sun-close','earth-terminator','jupiter','saturn','inside-rings','io','proportional','sandbox','before-contact','contact','debris-disc','particles','grazing','shattered','black-hole','laser','empty-space','ui-1280','ui-2560','sculpt','supernova','xray','mars','enceladus']
const pngs=names.map((label,i)=>String(i+1).padStart(2,'0')+'-'+label+'.png')
assert.deepEqual(readdirSync(evidence).filter(f=>f.endsWith('.png')).sort(),pngs)
for(const [i,file] of pngs.entries()){
 const image=sharp(evidence+'/'+file)
 const info=await image.metadata()
 const width=i===19?1280:i===20?2560:1920
 assert.equal(info.format,'png')
 assert.equal(info.width,width,file)
 assert.equal(info.height,width*9/16,file)
 const {channels}=await image.stats()
 assert.ok(channels[0].max>100 && channels[0].min<30 && channels[0].stdev>2,file+' appears empty')
}
console.log('Verified the names, decoded pixels and dimensions of all 26 screenshots')
for(const [file,min,max] of [['free-throw',25,36],['toolbox',120,180]]){
 const path=evidence+'/'+file+'.webm'
 const meta=JSON.parse(execFileSync(probe,['-v','error','-show_entries','stream=codec_name,codec_type,width,height,r_frame_rate:format=duration','-of','json',path]))
 assert.equal(meta.streams.length,1)
 const [video]=meta.streams
 assert.equal(video.codec_type,'video')
 assert.ok(['vp8','vp9','av1'].includes(video.codec_name))
 assert.equal(video.width,1920);assert.equal(video.height,1080)
 assert.ok(+meta.format.duration>=min&&+meta.format.duration<=max)
 console.log(file,video.codec_name,video.r_frame_rate,meta.format.duration+' s')
}
for(const name of ['package.json','package-lock.json','index.html','src/main.js','README.md','ASSET-LICENSES.md',evidence+'/NOTES.md',staticDir+'/type/LICENSE.txt'])assert.ok(statSync(name).size>0)
const credits=read('ASSET-LICENSES.md')
assert.equal(credits,read(staticDir+'/ASSET-LICENSES.md'))
const html=read(staticDir+'/index.html')
assert.ok(html.includes('data:font/woff2;base64,'))
assert.ok(!/refs\/(inspiration|ui)|<script[^>]+src=|<link[^>]+href="(?!data:)/i.test(html))
const images=[...html.matchAll(/<script type="application\/octet-stream" id="pixels-([^"]+)">([^<]+)<\/script>/g)]
const maps=readdirSync('public/maps')
assert.equal(maps.length,22)
assert.equal(images.length,maps.length)
for(const file of maps){
 const data=images.find(([,id])=>id===file.split('.')[0])?.[2]
 assert.ok(data && readFileSync('public/maps/'+file).equals(Buffer.from(data,'base64')),file)
 assert.ok(credits.includes('maps/'+file),file)
}
console.log('Offline HTML embeds the 22 credited maps and the typeface. Required documents present.')