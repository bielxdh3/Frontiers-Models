// Compile planetary data into local, equirectangular textures for WebGPU.
// The two NASA orthographic views cover one hemisphere. Unknown longitudes
// get a subdued, mirrored continuation with low-frequency procedural relief.
import sharp from 'sharp'
import fs from 'node:fs'
const out='public/maps/'
fs.mkdirSync(out,{recursive:true})
const src=f=>sharp('output/raw/'+f,{limitInputPixels:false})
const raw=(data,width,height,channels=3)=>sharp(data,{raw:{width,height,channels}})
const exportMap=(pipeline,key,q=94)=>pipeline.jpeg({quality:q,chromaSubsampling:'4:4:4'}).toFile(out+key+'.jpg')
const maps={
  sun:'8k_sun.jpg',mercury:'8k_mercury.jpg',venus:'4k_venus_atmosphere.jpg',
  mars:'8k_mars.jpg',jupiter:'8k_jupiter.jpg',saturn:'8k_saturn.jpg',uranus:'2k_uranus.jpg',
  neptune:'2k_neptune.jpg',moon:'8k_moon.jpg',io:'Io.tif',europa:'Europa.tif',
  ganymede:'Ganymede.tif',callisto:'Callisto.tif',enceladus:'PIA18435.jpg',triton:'PIA18668.jpg'
}
if(!process.argv.includes("--pair")){
for(const [key,file] of Object.entries(maps)){
 const w=['jupiter','mars','moon'].includes(key)?4096:2048
 const pixels=await src(file).resize(w,w/2,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
 if(['callisto','triton','io','europa','ganymede'].includes(key)){
   for(let y=0;y<w/2;y++)for(let x=0;x<w;x++){
     let base=(x+y*w)*3
     if(pixels[base]+pixels[base+1]+pixels[base+2]<24){
       const tx=(x*2+Math.floor(Math.sin(y/33)*35)+w)%w
       const ty=Math.min(w*.39,Math.max(w*.22,w*.35-y*.14+Math.sin(x*.013)*17))
       const i=(tx+Math.floor(ty)*w)*3
       for(let k=0;k<3;k++)pixels[base+k]=pixels[i+k]||96
     }
   }
 }
 await exportMap(raw(pixels,w,w/2),key)
 console.log(key)
}
const w=8192
fs.copyFileSync('output/raw/8k_earth_daymap.jpg',out+'earth.jpg')
const lights=await src('8k_earth_nightmap.jpg').extractChannel(0).raw().toBuffer()
const clouds=await src('8k_earth_clouds.jpg').extractChannel(0).raw().toBuffer()
const sea=await src('2k_earth_specular_map.tif').resize(w,w/2).greyscale().raw().toBuffer()
const rgba=Buffer.alloc(w*w*1.5)
for(let i=0;i<lights.length;i++){
  rgba[3*i]=clouds[i]
  rgba[3*i+1]=Math.max(0,lights[i]-14)
  rgba[3*i+2]=sea[i]
}
await exportMap(raw(rgba,w,w/2),'air',92)
const height=fs.readFileSync('output/raw/mola.img')
const elevation=Buffer.alloc(5760*2880)
for(let i=0;i<elevation.length;i++){
 const shifted=i-i%5760+(i%5760+2880)%5760
 elevation[i]=Math.min(255,Math.max(0,Math.round((height.readInt16BE(shifted*2)+9000)/100)))
}
await raw(elevation,5760,2880,1).resize(4096,2048).greyscale().png().toFile(out+'mola.png')
await src('8k_saturn_ring_alpha.png').resize(8192,4,{fit:'fill'}).png().toFile(out+'rings.png')
}
for(const [name,file,cx,cy,r] of [['pluto','27-pluto',958,533,401],['charon','28-pluto-charon',517,512,245]]){
  const {data,info}=await sharp('brief/refs/open/'+file+'.jpg').raw().toBuffer({resolveWithObject:true})
  const pixels=Buffer.alloc(2048*1024*3)
  for(let y=0;y<1024;y++)for(let x=0;x<2048;x++){
    const phi=(y/1024-.5)*Math.PI, theta=(x/1024-1)*Math.PI
    const d=Math.max(0,-Math.cos(theta))
    const u=Math.sin(theta+d*.08*Math.sin(phi*12))*Math.cos(phi)
    const v=Math.sin(phi)
    const j=(Math.round(cx+u*r*(1-.16*d))+Math.round(cy+v*r)*info.width)*3
    for(let k=0;k<3;k++){
      const c=data[j+k]
      const tint=name==='pluto'?[161,132,104]:[127,117,114]
      const a=Math.min(1,Math.max(0,(data[j]-10)/20))*(1-.75*d)
      const blend=c*a*(1+.29*Math.pow(Math.max(0, u*.71+v*.71),2))+tint[k]*(1-a)
      pixels[(x+y*2048)*3+k]=Math.min(255,blend*(name==='charon'?1.32:1.03))
    }
  }
  await exportMap(raw(pixels,2048,1024),name)
}
fs.copyFileSync('brief/refs/open/31-milky-way.jpg',out+'sky.jpg')
fs.mkdirSync('public/type',{recursive:true})
fs.copyFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','public/type/manrope.woff2')
fs.copyFileSync('node_modules/@fontsource-variable/manrope/LICENSE','public/type/LICENSE.txt')
