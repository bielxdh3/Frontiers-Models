import {History} from './physics/replay.js'
import {Sandbox} from './sandbox.js'
import {createEditor} from './physics/edit.js'
import {gpuDevice} from './gpu.js'
import {Camera} from './camera.js'
import {solarSystem} from './catalog.js'
import {Renderer} from './render/renderer.js'
import {initSolver,settle} from './physics/solver.js'
import {evolveOrbits} from './physics/orbits.js'
import {Interface,$,pt,text,rateStops} from './interface/ui.js'
import {DAY,clamp,smooth,mix,approach,dot,len,sub} from './math.js'

class Orbitarium extends Sandbox{
  constructor(){
    super()
    this.camera=new Camera()
    this.bodies=solarSystem()
    this.templates=new Map()
    this.gravity=1;this.time=0;this.elapsed=0
    this.sandbox=false;this.paused=false;this.displaySpeed=600;this.target=600
    this.fps=60;this.simRate=0;this.userRate=0
    this.ui=new Interface(this)
    this.bind()
  }
  async init(device){
    this.device=device
    const render=this.renderer=new Renderer(device,$('space'))
    let n=0
    const tick=(label)=>progress(++n/27,label)
    const prep=async()=>{
      this.solver=await initSolver(device)
      this.edit=await createEditor(device)
      this.history=new History(this);await this.history.init()
      for(const [key,count,mat] of [['large',20480,0],['medium',4352,0],['small',1024,0],['gas',17408,4]]){
        this.templates.set(key,await settle(this.solver,count,mat))
        tick('matter')
      }
    }
    await Promise.all([render.ready(tick),prep(),document.fonts.ready])
    this.camera.resize(innerWidth,innerHeight)
    this.camera.step(0,this.bodies)
    render.render(this,.1)
    await device.queue.onSubmittedWorkDone()
    progress(1,'pipeline')
    $('load').classList.add('done')
    if(this.sandbox)this.debris?.clear()
    if(this.sandbox){this.debris.init();this.ui.notice(text('Graphics reconnected. Initial system restored.','Vídeo reconectado. Sistema inicial restaurado.'))}
    this.start=performance.now()
    this.now=this.start
    this.onFrame=this.onFrame.bind(this)
    this.raf=requestAnimationFrame(this.onFrame)
  }
  fly(b){
    this.camera.fly(b,this.bodies)
    this.selected=b
    this.ui.info(b)
  }
  home(){
    this.selected=null;this.ui.info(null)
    this.camera.home(this.bodies)
  }
  toggle(){
    if(this.playback){this.playback.paused=!this.playback.paused;return}
    if(this.sandbox&&this.effects.painting)return this.releasePaint()
    this.paused=!this.paused
  }
  speed(v){
    this.userRate=this.target=clamp(v,.05,30*DAY)
    if(this.sandbox)this.world.user=this.target
  }
  autoRate(dt){
    const cam=this.camera,d=cam.chart?.get(cam.focus)
    if(this.userRate>0)return this.userRate
    if(cam.opening&&cam.intro<5.2)return 90
    if(d?.body.ring&&cam.range<d.r*2.65)return mix(.55,600,smooth(2.26,2.65,cam.range/d.r))
    const travel=smooth(16.4,22.3,Math.log(cam.range))
    return Math.exp(mix(Math.log(600),Math.log(2*DAY),travel))
  }
  update(dt){
    if(this.playback)return this.history.draw(dt)
    if(this.sandbox)return this.runBox(dt)
    const request=this.autoRate(dt)
    this.target=this.userRate||approach(this.target,request,dt*(request<this.target?11:6))
    if(Math.abs(this.target-request)<.004*request)this.target=request
    const seconds=this.paused?0:dt*this.target
    this.elapsed=seconds?evolveOrbits(this.bodies,seconds,this.gravity):0
    this.time+=this.elapsed
    this.camera.step(dt,this.bodies,this.sandbox)
    const actual=this.paused||!dt?this.target:this.elapsed/dt
    this.simRate=actual<this.target*.99?approach(this.simRate,actual,dt*6):this.target
    this.displaySpeed=this.simRate
    this.ui.update()
    this.renderer.render(this,dt)
  }
  onFrame(now){
    const dt=clamp((now-this.now)/1000,0,.08)
    this.now=now
    if(dt>0)this.fps=approach(this.fps,1/dt,dt*2)
    if(!document.hidden)this.update(dt)
    this.raf=requestAnimationFrame(this.onFrame)
  }
  bind(){
    const canvas=$('space'),cam=this.camera
    let drag=null
    addEventListener('resize',()=>{
      cam.resize(innerWidth,innerHeight)
      if(this.renderer?.post)this.renderer.resize()
    })
    canvas.oncontextmenu=e=>e.preventDefault()
    canvas.addEventListener('pointerdown',e=>{
      if(cam.opening){cam.skip();return}
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      if(this.sandbox&&e.button===0&&!this.playback&&this.pointer.down(e))return
      const hit=cam.pick(e.clientX,e.clientY)
      drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,button:e.button,hit,moved:false}
    })
    canvas.addEventListener('pointermove',e=>{
      if(!cam.chart)return
      if(this.sandbox&&!this.playback){
        this.pointer.move(e)
        if(this.pointer.drag)return
        if(!drag&&this.tools.active!=='hand'){canvas.style.cursor='crosshair';return}
      }
      if(!drag){
        canvas.style.cursor=cam.pick(e.clientX,e.clientY)?'pointer':'grab'
        return
      }
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
      if(drag.moved){
        cam.orbit(e.clientX-drag.px,e.clientY-drag.py)
        canvas.style.cursor='grabbing'
      }
      drag.px=e.clientX;drag.py=e.clientY
    })
    canvas.addEventListener('pointerup',e=>{
      if(this.sandbox&&e.button===0&&this.pointer.drag){this.pointer.up(e);return}
      if(!drag)return
      if(!drag.moved&&e.button===0&&drag.hit&&!this.sandbox)this.fly(drag.hit.body)
      drag=null;canvas.style.cursor='grab'
    })
    canvas.ondblclick=e=>{
      if(this.sandbox&&this.tools.active==='hand'){
        const hit=this.pointer.hit(e.clientX,e.clientY)
        if(hit)this.fly(hit.body)
      }
    }
    canvas.onpointercancel=()=>{this.pointer?.cancel();drag=null}
    canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom(e.deltaY)},{passive:false})
    addEventListener('keydown',e=>{
      if(cam.opening){e.preventDefault();cam.skip();return}
      if(e.altKey||e.metaKey||e.ctrlKey)return
      if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'].includes(e.code)){
        cam.startFree();cam.keys.add(e.code);return
      }
      if(e.code.startsWith('Shift'))cam.keys.add('ShiftLeft')
      if(e.repeat)return
      if(e.code==='Space'){e.preventDefault();this.toggle()}
      if(e.code==='Escape'){
        if(this.playback)return this.history.close()
        cam.cancel();this.ui.info(null)
        if(this.sandbox){this.tools.select('hand');this.tutorial?.close()}
      }
      if(e.code==='KeyP'&&this.sandbox)this.debug=!this.debug
      if(e.code==='Home'){e.preventDefault();this.home()}
      if(e.code==='KeyH')this.hidden=!this.hidden
      if(e.code==='Minus'||e.code==='Equal'){
        const i=rateStops.findLastIndex(v=>v<this.target*1.001)
        this.speed(rateStops[clamp(i+(e.code==='Minus'?-1:1),0,rateStops.length-1)])
      }
    })
    addEventListener('keyup',e=>cam.keys.delete(e.code.startsWith('Shift')?'ShiftLeft':e.code))
    addEventListener('blur',()=>{cam.keys.clear();drag=null;this.pointer?.cancel()})
  }
}

function progress(value,kind){
  const note=kind==='matter'?text('Settling planetary interiors','Equilibrando interiores planetários'):kind==='pipeline'?text('Preparing the view','Preparando a cena'):text('Loading the Solar System','Carregando o Sistema Solar')
  $('phase').textContent=note+'  ·  '+Math.floor(value*100)+'%'
  $('load').querySelector('i').style.width=value*100+'%'
}
function fault(title,detail){
  $('load').className='fault';$('load').querySelector('h1').textContent=title
  $('phase').textContent=detail
}
async function boot(){
  let device
  progress(0)
  try{device=await gpuDevice()}
  catch{
    fault(text('WebGPU is required','WebGPU é necessário'),text('Open Orbitarium in a desktop browser with hardware acceleration over HTTPS or localhost.','Abra o Orbitarium em um navegador de computador com aceleração de hardware via HTTPS ou localhost.'))
    return
  }
  const app=new Orbitarium()
  const watch=d=>d.lost.then(async info=>{
    if(info.reason==='destroyed')return
    cancelAnimationFrame(app.raf)
    fault(text('Reconnecting to the GPU','Reconectando à GPU'),text('Preparing the scene again…','Preparando a cena novamente…'))
    try{
      if(app.sandbox){app.wipe();app.restore()}
      const next=await gpuDevice()
      watch(next)
      $('load').querySelector('h1').textContent='Orbitarium'
      $('load').className=''
      await app.init(next)
    }catch(e){
      console.error(e)
      fault(text('Graphics connection lost','Conexão gráfica perdida'),text('Reload this page to try again.','Recarregue a página para tentar novamente.'))
    }
  })
  watch(device)
  try{await app.init(device)}
  catch(e){
    console.error(e)
    fault(text('Unable to prepare this scene','Não foi possível preparar a cena'),text('Check the local files and graphics driver, then reload.','Verifique os arquivos locais e o driver gráfico e recarregue a página.'))
  }
}
boot()