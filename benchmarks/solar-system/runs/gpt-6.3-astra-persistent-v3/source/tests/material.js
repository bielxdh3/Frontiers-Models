import {gpuDevice} from '../src/gpu.js'
import {Renderer} from '../src/render/renderer.js'
import {Camera} from '../src/camera.js'
import {body} from '../src/catalog.js'
import {O,X,Y,Z,DEG,rotate,approachState,escapeSpeed,sub,add,mul,mad,dist,unit,len} from '../src/math.js'
import {settle,initSolver} from '../src/physics/solver.js'
import {resolve} from '../src/physics/field.js'
import {advance} from '../src/physics/orbits.js'
const device=await gpuDevice()
const renderer=new Renderer(device,document.querySelector('canvas'))
const camera=new Camera()
camera.resize(innerWidth,innerHeight)
const solver=await initSolver(device)
const templates=new Map()
await Promise.all([renderer.ready(()=>{}),settle(solver,20480).then(t=>templates.set('large',t)),settle(solver,4352).then(t=>templates.set('medium',t))])
const url=new URLSearchParams(location.search)
const shots=url.get('shots').split(',')
for(const name of shots){
  const far=name==='fast',grazing=name==='graze'
  const a=body('earth',1),b=body('mars',2)
  a.angle=.19
  const speed=(far?5:grazing?2:1)*escapeSpeed(a,b)
  const rad=rotate(X,Z,(far?.57:grazing?.13:-.39))
  const side=rotate(rad,Z,Math.PI*.5)
  Object.assign(b,approachState(a.mu+b.mu,a.r+b.r,28800,speed,(far?0:grazing?55:45)*DEG,rad,side))
  const state={device,renderer,camera,solver,templates,bodies:[a,b],gravity:1,time:0,fields:[]}
  camera.skip()
  function compose(){
    camera.dir=unit([-.15,.11,1])
    const d=dist(a.p,b.p)
    camera.pivot=mad(a.p,sub(b.p,a.p),.29)
    camera.range=camera.goal=Math.max(32400,d*1.61)
    camera.step(.01,state.bodies)
  }
  async function save(label){
    compose();renderer.render(state,.1)
    await device.queue.onSubmittedWorkDone()
    await window.readyView(name+'-'+label)
  }
  await save('start')
  const field=resolve(state,a,b)
  await save('switch')
  const epochs=far?[350,535,860,1290]:grazing?[1210,1680,2310]:[2990,3480,3850,4570,6050,9900,16300,27000]
  for(const epoch of epochs){
    while(state.time<epoch){
      const seconds=Math.min(28*field.limit,epoch-state.time)
      const enc=device.createCommandEncoder()
      field.integrate(enc,seconds)
      advance(state.bodies,seconds,1)
      state.time+=seconds
      device.queue.submit([enc.finish()])
      await field.after()
    }
    console.log(name,epoch,'distance',Math.round(dist(a.p,b.p)),...field.members.map(v=>[v.heat,v.radius,v.degree].map(k=>k.toFixed(2)).join('/')))
    await save(epoch)
    if(epoch===3850){
      state.cut={id:1,normal:Z}
      await save('cut')
      state.cut=null;state.debug=true
      await save('points')
      state.debug=false
    }
  }
  field.destroy()
}
document.body.dataset.complete='yes'