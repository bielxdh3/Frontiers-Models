import {gpuDevice} from '../src/gpu.js'
import {Renderer} from '../src/render/renderer.js'
import {Camera} from '../src/camera.js'
import {solarSystem} from '../src/catalog.js'
import {rotate,Y} from '../src/math.js'
const device=await gpuDevice()
const renderer=new Renderer(device,document.querySelector('canvas'))
const camera=new Camera()
camera.resize(innerWidth,innerHeight)
const bodies=solarSystem()
const state={camera,bodies,time:0,elapsed:0}
let start=performance.now()
await renderer.ready(()=>{})
console.log('load',performance.now()-start)
const url=new URLSearchParams(location.search)
for(const view of url.get('shots').split(',')){
  let [name,value,delta]=view.split('_')
  if(name==='intro'){camera.intro=+value}
  else if(name==='wide'){camera.skip()}
  else{
    const target=bodies.find(v=>v.key===name)
    camera.skip()
    camera.fly(target,bodies,0.0001)
    camera.step(.1,bodies)
    if(value)camera.range=camera.goal=target.r*Number(value)
    if(delta)camera.dir=rotate(camera.dir,Y,+delta)
  }
  for(let i=0;i<5;i++){
    camera.step(.001,bodies)
    renderer.render(state,.23)
  }
  await device.queue.onSubmittedWorkDone()
  if(name==='wide')console.log(JSON.stringify(camera.chart.bodies.map(a=>[a.body.key,Math.round(a.screen.x),Math.round(a.screen.y),Math.round(a.px)])))
  await window.readyView(view)
}
document.body.dataset.complete='yes'