import fs from 'node:fs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import sharp from 'sharp'
const get=promisify(execFile)
fs.mkdirSync('output/raw',{recursive:true})
const maps=['8k_mercury.jpg','4k_venus_atmosphere.jpg','8k_mars.jpg','8k_jupiter.jpg','8k_saturn.jpg','8k_saturn_ring_alpha.png','2k_uranus.jpg','2k_neptune.jpg','8k_earth_daymap.jpg','8k_earth_nightmap.jpg','8k_earth_clouds.jpg','2k_earth_specular_map.tif','8k_sun.jpg','8k_moon.jpg']
const url='https://www.solarsystemscope.com/textures/download/'
const jobs=process.argv.length>2? JSON.parse(fs.readFileSync(process.argv[2],'utf8')) : maps.map(m=>[m,url+m])
async function worker(){
 let job
 while(job=jobs.shift()){
  const [name,source]=job
  const dest='output/raw/'+name
  if(fs.existsSync(dest))continue
  try{
    await get('curl.exe',['-LfSs','--max-time','90','-o',dest+'.part',source])
    const {width,height}=await sharp(dest+'.part',{limitInputPixels:false}).metadata()
    console.log(name,width,height)
    fs.renameSync(dest+'.part',dest)
  }catch(e){console.error(name,e.message)}
 }
}
await Promise.all([worker(),worker(),worker()])