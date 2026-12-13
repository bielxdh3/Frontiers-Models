import * as T from 'three'
import {createWorld,validateWorld} from '../src/ground.js'
import {chase,spawn,drive,STEP,keyAxes} from '../src/drive.js'
import {geometry,positionCam,overview} from '../src/views.js'
const w=createWorld(await (await fetch('/track.json')).json())
const stats=validateWorld(w),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,16/9,.06,2700)
scene.background=new T.Color(0xcce3f0)
const light=new T.DirectionalLight(0xffe6c2,2.1)
light.position.set(-2,2,-3)
scene.add(new T.HemisphereLight(0xeaf3ff,0xa7a298,1.45),light)
const terrain=geometry(w.terrain),color=[]
for(let i=0;i<terrain.attributes.position.count;i++){
  const [sand,rock,town]=w.terrain.attr.subarray(i*4,i*4+3)
  const c=new T.Color(0x637a53).lerp(new T.Color(0xe1c799),sand).lerp(new T.Color(0x9b8978),rock).lerp(new T.Color(0xb8ab8a),town)
  color.push(c.r,c.g,c.b)
}
terrain.setAttribute('color',new T.Float32BufferAttribute(color,3))
scene.add(new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
const road=geometry(w.road)
scene.add(new T.Mesh(road,new T.MeshLambertMaterial({color:0x343543})))
const sea=new T.Mesh(new T.PlaneGeometry(4500,4500),new T.MeshBasicMaterial({color:0x2793af}))
sea.rotation.x=-Math.PI/2;scene.add(sea)
const car=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(1.88,1.12,4.55),new T.MeshLambertMaterial({color:0xde3223}))
mesh.position.y=.69;car.add(mesh);scene.add(car)
let c=spawn(w,25),state={},keys=new Set()
onkeydown=e=>keys.add(e.code);onkeyup=e=>keys.delete(e.code)
function draw(){
 car.position.set(c.x,c.y,c.z);car.rotation.set(c.grade,-c.h,c.bank,'YXZ')
 positionCam(cam,chase(w,c,state,1/60,true))
 renderer.render(scene,cam)
}
draw()
window.map=()=>renderer.render(scene,overview(w))
window.p1=stats
if(location.search.includes('drive')){let last=performance.now(),acc=0;renderer.setAnimationLoop(now=>{acc+=Math.min(.12,(now-last)*.001);last=now;while(acc>STEP){drive(w,c,keyAxes(keys));acc-=STEP}draw()})}
