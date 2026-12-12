// Repack the original CC0 photographic cutouts for efficient instancing.
// All pixels on a blade or leaf (including its silhouette, normals and
// roughness) are taken from the corresponding layer of the scan.
import sharp from 'sharp'
import {seed} from '../src/route.js'
const root='assets/maps/'
async function pack(source,rect,name,list){
 const path=k=>root+source+'-'+k+'.jpg'
 const alpha=await sharp(path('o')).extract(rect).greyscale().raw().toBuffer()
 const fmt={width:rect.width,height:rect.height,channels:1}
 for(const map of ['c','n','a']){
  let p=await sharp(path(map)).extract(rect).png().toBuffer()
  const leaf=await sharp(p).joinChannel(alpha,{raw:fmt}).png().toBuffer()
  let layers=[]
  const cache=new Map()
  for(let {x,y,a,w,h} of list){
    const id=[a,w,h].join()
    if(!cache.has(id)){
      let scaled=await sharp(leaf).resize(w,h,{fit:'fill'}).png().toBuffer()
      let {data,info}=await sharp(scaled).rotate(a,{background:'#00000000'}).png().toBuffer({resolveWithObject:true})
      cache.set(id,{data,info})
    }
    let {data,info}=cache.get(id),left=Math.round(x-info.width/2),top=Math.round(y-info.height/2)
    if(left<0||top<0||left+info.width>1024||top+info.height>1024)continue
    layers.push({input:data,left,top})
  }
  const output=await sharp({create:{width:1024,height:1024,channels:4,background:'#00000000'}}).composite(layers).png().toBuffer()
  if(map==='c'){
    await sharp(output).extractChannel(3).jpeg({quality:97}).toFile(root+name+'-o.jpg')
    await sharp(output).resize(448).png().toFile('output/'+name+'.png')
  }
  const bg={c:'#586130',n:'#8080ff',a:'#ffc594'}[map]
  await sharp(output).flatten({background:bg}).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(root+name+'-'+map+'.jpg')
 }
}
const rnd=seed(6644)
let grass=[],spray=[]
for(let i=0;i<119;i++){
 let d=rnd()-.5,a=Math.round(d*16)*6,h=344+Math.floor(rnd()*8)*58
 let rad=a*Math.PI/180
 let y=987-Math.cos(rad)*h*.5,x=512+Math.sin(rad)*h*.5+(rnd()-.5)*330
 grass.push({x,y,a:a-90,w:h,h:61})
}
for(let ring=4;ring>=0;ring--)for(let i=0;i<ring*17+14;i++){
 let a=rnd()*6.283,r=ring*77+44*rnd()
 let x=512+Math.sin(a)*r,y=515+Math.cos(a)*r
 let angle=Math.round((Math.atan2(x-512,655-y)*180/Math.PI+(rnd()-.5)*152)/18)*18
 let h=99+Math.floor(rnd()*5)*21
 spray.push({x,y,a:angle,w:Math.round(h*.63),h})
}
await pack('Foliage008',{left:42,top:83,width:1950,height:238},'DuneGrass',grass)
await pack('LeafSet024',{left:19,top:19,width:633,height:647},'Maquis',spray)
