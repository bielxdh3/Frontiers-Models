import {solar} from '/src/catalog.js'
import {advance} from '/src/math.js'
import {Camera} from '/src/view.js'
import {Renderer} from '/src/renderer.js'
try{
const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}),d=await adapter.requestDevice()
d.onuncapturederror=e=>console.error(e.error.message)
let r=new Renderer(d,document.querySelector('canvas'))
await r.init(()=>{})
const b=solar(),cam=new Camera()
let state={bodies:b,cam,rate:600,time:0,debug:false,elapsed:0,belt:true}
window.shot=k=>{
 if(k==='home'){cam.home(b,true)}
 else if(k<0){cam.intro=-k;cam.span=12000}
 else cam.fly(b[k],b,true)
 cam.update(0,b);r.draw(state)
}
window.shot('home')
}catch(e){console.error(e.stack);document.title="fail"}
