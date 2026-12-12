import {launch,races,controls,hygiene,write} from './runner.mjs'
const {p,issues,close}=await launch()
try{
 const v=await p.evaluate(()=>bench.validation());write('gates/p5-stats.json',v)
 await races(p,true);await controls(p);await hygiene(p)
 if(issues.length)throw Error('Browser issues '+issues.length)
}finally{write('gates/p5-console.json',issues);await close()}
