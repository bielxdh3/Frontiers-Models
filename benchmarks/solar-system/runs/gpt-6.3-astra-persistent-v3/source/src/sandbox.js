import {Tutorial} from './interface/tutorial.js'
import {Scenarios} from './interface/scenarios.js'
import {Debris} from './physics/debris.js'
import {Effects} from './physics/effects.js'
import {Universe} from './physics/universe.js'
import {ToolPanel} from './interface/tools.js'
import {Pointer} from './interface/pointer.js'
import {solarSystem} from './catalog.js'
import {O,Z,unit,sub,add,len,dot,dist,mul,mad,clamp,approach} from './math.js'
import {text as t,$} from './interface/ui.js'
import './interface/sandbox.css'

export class Sandbox{
  snapshot(){
    const {time,paused,bodies,userRate,target,selected,camera}=this
    return {time,paused,bodies:structuredClone(bodies),userRate,target,selected:selected?.id,camera:camera.save()}
  }
  restore(){
    const s=this.saved
    this.time=s.time;this.paused=s.paused;this.bodies=structuredClone(s.bodies)
    this.userRate=s.userRate;this.target=s.target
    this.selected=this.bodies.find(b=>b.id===s.selected)
    this.camera.restore(s.camera)
  }
  enter(){
    this.saved=this.snapshot()
    this.world=new Universe(this)
    this.effects=new Effects(this)
    this.scenes=new Scenarios(this)
    this.debris=new Debris(this)
    this.debris.init()
    this.sandbox=true
    this.ui.info(null)
    $('ui').classList.add('sandbox')
    for(const id of ['actions','dock','panel'])$(id).hidden=false
    this.pointer??=new Pointer(this)
    this.tools=new ToolPanel(this)
    this.tutorial=new Tutorial(this)
    this.ui.clock()
    this.tutorial?.first()
  }
  wipe(){
    this.pointer.cancel()
    this.history?.clear()
    this.tutorial?.close()
    this.world.reset()
    this.tools.reset()
    this.anties=[];this.paintField=null
    this.effects?.clear()
    $('popup').hidden=true
  }
  restart(){
    this.wipe()
    this.restore()
    this.debris.init()
    this.ui.notice(t('Initial system restored','Sistema inicial restaurado'))
  }
  leave(){
    this.wipe()
    this.sandbox=false
    this.restore()
    $('ui').classList.remove('sandbox')
    for(const id of ['actions','panel','dock','readout','notice','popup','guide'])$(id).hidden=true
    this.ui.clock()
    this.ui.info(this.selected)
  }
  system(){
    this.wipe()
    this.bodies=solarSystem()
    this.debris.init()
    this.camera.skip()
    this.ui.notice(t('Solar System loaded','Sistema Solar carregado'))
  }
  clear(){
    this.wipe()
    this.camera.restore({pivot:[...O],dir:unit([0,.26,1]),range:56700,focus:0,explore:this.camera.explore})
    this.ui.notice(t('Empty space · Choose Bodies to start','Espaço vazio · Escolha Corpos para começar'))
  }
  ring(b,d,e){
    const h=d.hit.screen
    const r=Math.max(1,d.hit.px)
    const inner=clamp(Math.hypot(d.x-h.x,d.y-h.y)/r,1.16,4)
    const outer=d.moved?clamp(Math.hypot(e.clientX-h.x,e.clientY-h.y)/r,inner+.23,6.5):2.37
    this.debris.ring(b,inner,outer,this.tools.values.ring)
  }
  swarm(...args){this.debris.swarm(...args)}
  paint(...args){this.effects.paint(...args)}
  releasePaint(){this.effects.releasePaint()}
  clone(...args){return this.effects.clone(...args)}
  flare(...args){this.effects.flare(...args)}
  supernova(...args){this.effects.supernova(...args)}
  antimatter(...args){this.effects.antimatter(...args)}
  replay(){this.history.toggle()}
  runBox(dt){
    const w=this.world,cam=this.camera
    this.pointer.continuous(dt)
    this.effects?.update(dt)
    const speed=w.rate(this.autoRate(dt))
    this.target=speed
    const enc=this.device.createCommandEncoder()
    const hold=this.paused||performance.now()<(w.holdUntil||0)
    const seconds=hold?0:speed*dt
    const maxStep=this.debris.before()
    this.elapsed=w.step(Math.min(seconds,maxStep),dt,enc)
    this.debris.encode(enc,this.elapsed)
    this.time+=this.elapsed
    const liveSpeed=dt>0?this.elapsed/dt:speed
    this.displaySpeed=hold||liveSpeed>=speed*.99?speed:approach(this.displaySpeed,liveSpeed,dt*11)
    cam.step(dt,this.bodies,true)
    this.pointer.preview()
    this.ui.update()
    this.history.record(enc,dt)
    this.renderer.render(this,dt,enc)
    w.after();this.debris.after()
  }
}
