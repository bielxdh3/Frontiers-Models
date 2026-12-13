import {launch,write} from './runner.mjs'
import {images,enforce} from './stills.mjs'
const {p,issues,close}=await launch()
try{
 await p.mouse.click(3,3)
 await p.waitForFunction(()=>app.audio.ready)
 const s=await images(p,false)
 console.log(s.renderer.gpu,s.cars[0],Object.keys(s.flora))
 enforce(s)
 if(issues.length)throw Error(issues.length+' browser issues')
}finally{write('gates/inspect-console.json',issues);await close()}
