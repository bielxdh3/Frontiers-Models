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

const rnd=seed(88091),leaflets=[],needles=[]
for(let j=0;j<13;j++){
 const t=j*2.399,power=.54+rnd()*.45
 let cx=496+Math.sin(t)*31,cy=562+Math.cos(t)*27
 for(let k=0;k<11;k++){
   let a=t+.479*Math.sin(.5*k+j)
   let x=cx+Math.sin(a)*32*power,y=cy-Math.cos(a)*32*power
   let m=49+Math.floor(rnd()*3)*16
   for(let s of [-1,1]){
     let angle=a+s*(.35+1.03*rnd())
     let leaf={x:x+Math.sin(angle)*m*.36,y:y-Math.cos(angle)*m*.36,a:Math.round(angle*9.5493)*6,w:Math.round(m*.689),h:m}
     leaflets.push(leaf)
     for(let n=0;n<2;n++){
       needles.push({...leaf,x:leaf.x+(rnd()-.5)*34,y:leaf.y+(rnd()-.5)*34,w:m*2+41,h:41,a:leaf.a-90+n*21})
     }
   }
   cx=x;cy=y
 }
}
await pack('LeafSet024',{left:19,top:19,width:633,height:647},'Spray',leaflets)
await pack('Foliage008',{left:42,top:83,width:1950,height:238},'Needles',needles)
