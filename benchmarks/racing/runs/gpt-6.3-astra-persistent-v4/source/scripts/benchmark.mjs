import {launch,write} from './runner.mjs'
const {p,issues,close}=await launch()
try{
 await p.mouse.click(2,2)
 await p.waitForFunction(()=>app.audio.ready)
 const stats=[]
 for(let [n,l] of [[false,false],[true,false],[false,true]]){
  const v=await p.evaluate(([n,l])=>bench.fps(n,l,5),[n,l])
  console.log(JSON.stringify({...v,ms:undefined}))
  stats.push(v)
 }
 write('gates/p6-batching.json',stats)
}finally{write('gates/benchmark-console.json',issues);await close()}
