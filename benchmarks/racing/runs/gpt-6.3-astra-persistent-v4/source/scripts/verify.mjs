import fs from 'node:fs'
import os from 'node:os'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {launch,write,races,controls,hygiene} from './runner.mjs'
import {media} from './media.mjs'
import {enforce,images,sweep} from './stills.mjs'
import {report} from './report.mjs'
import {shot,references} from './compare.mjs'
const base='verification'
fs.mkdirSync(base+'/gates',{recursive:true})
const checks=[],errors=[],start=new Date().toISOString()
let session,performanceData
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const hash=sha('dist/game.js')
const ledger=()=>{
  write('tests.json',{start,updated:new Date().toISOString(),gameSha256:hash,trackSha256:sha('dist/track.json'),checks,errors})
}
async function phase(label,job){
 const t=performance.now()
 console.log('Checking '+label)
 let value,pass=false
 try{value=await job();pass=true}
 catch(err){console.error(err);errors.push(label+' — '+String(err.message).slice(0,780))}
 checks.push({label,pass,seconds:(performance.now()-t)/1000})
 ledger()
 return value
}
function runTool(file,log){
 try{const output=execFileSync(process.execPath,[file],{encoding:'utf8'});fs.writeFileSync(base+'/'+log,output)}
 catch(e){fs.writeFileSync(base+'/'+log,String(e.stdout)+'\n'+String(e.stderr));throw e}
}
async function benchmark(){
 const {p,b}=session,runs=[]
 for(let [night,low] of [[false,false],[true,false],[false,true]]){
    const v=await p.evaluate(([n,l])=>bench.fps(n,l,8),[night,low])
    runs.push(v)
    console.log((low?'Low':'High')+' '+(night?'Night':'Golden Hour')+' '+v.average.toFixed(1)+' fps · 1% low '+v.low1.toFixed(1))
 }
 let gpu=await p.evaluate(()=>{const gl=app.gpu.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');return d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})
 performanceData={runs,cpu:os.cpus()[0].model.trim(),gpu,browser:b.version(),platform:os.platform()+' '+os.release()+' '+os.arch(),node:process.version}
 write('performance.json',performanceData)
 for(let v of runs){
    assert(v.players===6&&v.from>1542&&v.to<2202,'Expected six cars driving within the village')
    assert(v.average>=60,'Below 60 FPS on this machine at '+(v.low?'Low':'High')+' '+(v.night?'night':'golden hour')+' · '+v.average.toFixed(2))
 }
}
function bundleCheck(){
 const entries=fs.readdirSync('dist',{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
 const sizes=[],keys=new Set()
 for(let entry of entries){
    let f=resolve(entry.parentPath,entry.name),name=f.slice(resolve('dist').length+1).replaceAll('\\','/')
    assert(!name.includes('refs/')&&!name.includes('racing-v4')&&!name.includes('node_modules/'))
    sizes.push({name,bytes:fs.statSync(f).size,sha256:sha(f)})
    keys.add(name)
 }
 const bytes=sizes.reduce((s,f)=>s+f.bytes,0)
 write('build.json',{bytes,files:sizes})
 assert(bytes<=400000000)
 for(let n of ['track.json','index.html','game.js','style.css','ASSET-LICENSES.md','THIRD-PARTY.txt'])assert(keys.has(n))
 const data=JSON.parse(fs.readFileSync('scripts/samples.json'))
 for(let n in data){
    assert(data[n].license.includes('publicdomain/zero/1.0'))
    assert(keys.has('assets/audio/'+n+'.wav'))
 }
}
async function run(){
 fs.writeFileSync(base+'/REPORT.md','# Verification in progress\n\nSee [current test ledger](tests.json).\n')
 await phase('Static build, local assets and 400 MB budget',bundleCheck)
 await phase('Shared road geometry, turning radius, both models and boosted barrier contact',()=>runTool('scripts/handling.mjs','physics.log'))
 session=await phase('Chromium startup and shader preparation',launch)
 if(session){
   const {p,issues,remote}=session
   try{
     await phase('World validation and grid location',async()=>{
       const w=await p.evaluate(()=>bench.validation());write('world.json',w)
       assert(w.buildings>=60&&w.groundTests>0)
     })
     await phase('Three laps, cockpit, nitro, race again, six laps at night and post-limiter bus',()=>races(p,true))
     if(fs.existsSync('verification/audio.json')&&checks.at(-1).pass)await phase('Full-lap VP8 video, Opus track and PCM sample peak',()=>media())
     if(await p.evaluate(()=>app.phase!=='main'))await p.evaluate(()=>app.command('main'))
     await phase('Keyboard and standard-layout controller mapping, steering, boost and anti-cut',()=>controls(p))
     if(await p.evaluate(()=>app.phase!=='main'))await p.evaluate(()=>app.command('main'))
     await phase('Three pause, restart and menu cycles with heap and voice checks',()=>hygiene(p))
     await phase('Reproducible 1080p shots, reference sheets and live scene audit',async()=>enforce(await images(p)))
     await phase('Village frame times with all five opponents',benchmark)
     await phase('High and Low sweep at 25 m intervals',()=>sweep(p))
     await phase('No remote game requests or browser errors',async()=>{
       write('network.json',{remote})
       assert.deepEqual(remote,[])
       assert.deepEqual(issues,[])
     })
   }finally{
     write('console.json',issues)
     await session.close()
   }
 }
 if(!errors.length)await phase('Evidence completeness and current build identity',()=>{
   assert(sha('dist/game.js')===hash&&sha('game.js')===hash)
   for(let n=1;n<=15;n++){
      assert(fs.statSync(shot(n)).size>50000)
      if(references[n])assert(fs.statSync('verification/compare/s'+n+'.png').size>100000)
   }
   for(let name of ['audio-volta.wav','volta.webm','sweep-sheet.png','lap-sheet.png','scene-stats.json','gallery.png','results.png','tests.json'])assert(fs.statSync(base+'/'+name).size>0)
 })
}
try{await run()}catch(e){errors.push(e.message);console.error(e)}
ledger()
try{report(errors,checks,performanceData)}catch(e){console.error(e);errors.push('Report generation failed · '+e.message);ledger();report(errors,checks)}
console.log(errors.length?'FAILED · '+errors.join(' | '):'All '+checks.length+' checks passed. See verification/REPORT.md')
if(errors.length)process.exitCode=1
