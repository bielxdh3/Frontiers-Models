import fs from 'node:fs'
import {seed} from '../src/route.js'
import sharp from 'sharp'
const path='scripts/cutouts.mjs'
const source=fs.readFileSync(path,'utf8').split('const rnd=')[0]
const gen=`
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
`
fs.writeFileSync('scripts/pack-trees.mjs',source+gen)
await import('./pack-trees.mjs')
