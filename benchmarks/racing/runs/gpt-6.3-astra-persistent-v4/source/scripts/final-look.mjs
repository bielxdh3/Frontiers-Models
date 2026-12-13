import {launch,write} from './runner.mjs'
import {sweep} from './stills.mjs'
import sharp from 'sharp'
const {p,issues,close}=await launch()
try{
 await p.mouse.click(1,1)
 await p.waitForFunction(()=>app.audio.ready)
 const shots=[]
 for(let n of [8,12,13,14]){
   await p.evaluate(n=>bench.shot(n),n)
   let i=shots.length
   let png=await p.screenshot()
   shots.push({input:await sharp(png).resize(800).png().toBuffer(),left:800*(i%2),top:450*Math.floor(i/2)})
 }
 await sharp({create:{width:1600,height:900,channels:3,background:'#111'}}).composite(shots).png().toFile('output/lighting.png')
 await sweep(p)
 if(issues.length)throw Error('Browser issues '+issues.length)
}finally{write('gates/light-console.json',issues);await close()}
