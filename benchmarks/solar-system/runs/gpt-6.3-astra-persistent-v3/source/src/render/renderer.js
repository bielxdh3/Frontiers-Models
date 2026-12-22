import {buffer,shader,group} from '../gpu.js'
import {createAtlas,texture} from './atlas.js'
import {postProcess} from './post.js'
import {X,Y,Z,O,TAU,add,sub,mul,mad,dot,len,cross,unit,rotate,clamp,smooth,approach,dist} from '../math.js'
import {isStar,isHole} from '../catalog.js'
import {FOV} from '../chart.js'
import {dustPipelines} from '../physics/debris.js'
import {makeMatter} from './matter.js'
import {makePaths} from './paths.js'
import extra from './detail.wgsl?raw'
import shared from './scene.wgsl?raw'
import surface from './surface.wgsl?raw'
import planets from './worlds.wgsl?raw'
import background from './sky.wgsl?raw'

export const alpha={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}
export const plus={color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}}
const FLOATS=48,MAX=256

export class Renderer{
  constructor(d,canvas){
    this.d=d;this.canvas=canvas;this.ctx=canvas.getContext('webgpu')
    this.format=navigator.gpu.getPreferredCanvasFormat()
    this.ctx.configure({device:d,format:this.format,alphaMode:'opaque'})
    const u=GPUBufferUsage
    this.uniform=buffer(d,256,u.UNIFORM|u.COPY_DST,'Observer')
    this.bodyData=buffer(d,FLOATS*MAX*4,u.STORAGE|u.COPY_DST,'Planets')
    this.globals=new Float32Array(64);this.list=new Float32Array(FLOATS*MAX)
    this.exposure=1;this.neutral=0
    const all=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT
    const entries=[
      {binding:0,visibility:all,buffer:{type:'uniform'}},
      {binding:1,visibility:all,buffer:{type:'read-only-storage'}},
      {binding:2,visibility:all,sampler:{type:'filtering'}},
      ...[3,4,5,6].map(binding=>({binding,visibility:all,texture:{viewDimension:binding===6?'2d':'2d-array'}}))
    ]
    this.layout=d.createBindGroupLayout({entries})
    this.sceneLayout=d.createPipelineLayout({bindGroupLayouts:[this.layout]})
  }
  async ready(tick){
    const d=this.d
    const [atlas,post]=await Promise.all([createAtlas(d,tick),postProcess(d,this.format,this.uniform),this.compile(),dustPipelines(this).then(x=>{this.dust=x}),makeMatter(this,alpha).then(x=>{this.matter=x}),makePaths(this,alpha).then(x=>{this.paths=x})])
    this.atlas=atlas
    const views=atlas.atlas.map(t=>t.createView())
    this.scene=d.createBindGroup({layout:this.layout,entries:[
      {binding:0,resource:{buffer:this.uniform}},{binding:1,resource:{buffer:this.bodyData}},
      {binding:2,resource:atlas.sampler},...views.map((resource,i)=>({binding:3+i,resource}))
    ]})
    this.post=post
    this.resize()
    tick('pipeline')
  }
  pipeline(module,vertex,fragment,blend,depth=true,layout=this.sceneLayout){
    return this.d.createRenderPipelineAsync({
      label:fragment,layout,vertex:{module,entryPoint:vertex},fragment:{module,entryPoint:fragment,targets:[{format:'rgba16float',blend}]},
      depthStencil:{format:'depth32float',depthCompare:'less-equal',depthWriteEnabled:depth}
    })
  }
  async compile(){
    const module=await shader(this.d,[shared,surface,planets,background,extra].join('\n'),'Planetary light')
    ;[this.sky,this.stars,this.sphere,this.rings,this.outflow,this.chunks]=await Promise.all([
      this.pipeline(module,'full','sky',undefined,false),
      this.pipeline(module,'stars','starDot',plus,false),
      this.pipeline(module,'globe','disk',alpha),
      this.pipeline(module,'rings','ringPixels',alpha),this.pipeline(module,'jets','gas',plus,false),this.pipeline(module,'ice','crystal',alpha)
    ])
  }
  resize(){
    const w=this.canvas.width=innerWidth,h=this.canvas.height=innerHeight
    this.hdr?.destroy();this.depth?.destroy()
    this.hdr=texture(this.d,w,h)
    this.depth=texture(this.d,w,h,'depth32float')
    this.color=this.hdr.createView();this.z=this.depth.createView()
    this.post.resize(w,h,this.color)
    this.matter.resize(w,h)
  }
  prepare(state,dt){
    const {camera:cam,time,elapsed}=state
    const chart=cam.chart
    const shown=chart.bodies.slice(0,MAX)
    this.shown=shown
    const stars=shown.filter(d=>isStar(d.body))
    const sun=stars.sort((a,b)=>a.height-b.height)[0]
    const sunPos=sun?sub(sun.p,cam.eye):O
    this.neutral=approach(this.neutral,sun?0:1,dt*3)
    const close=Math.max(0,...shown.map(d=>1/d.height))
    const bright=sun?smooth(.018,.29,1/sun.height):0
    const heat=Math.max(0,...(state.fields||[]).flatMap(f=>f.members.map(m=>m.heat||0)))
    const wanted=(1.12-.31*bright)/(1+.41*smooth(.9,4,heat)+.73*smooth(6,20,heat))
    this.exposure=approach(this.exposure,wanted,dt*3)
    const lens=shown.find(d=>isHole(d.body)&&d.screen.z>0)
    const g=this.globals
    const nova=state.world?.nova
    const shell=nova?.r?dist(chart.at(nova.star.p),chart.at(mad(nova.star.p,X,nova.r))):0
    g.set([...cam.right,FOV,...cam.up,cam.offset,...cam.forward,cam.aspect,
      cam.width,cam.height,(time/3600)%100000,this.exposure,
      ...sunPos,sun?.r??0,close,this.neutral,1-.74*smooth(.018,.26,close),time%800000,
      ...(state.cut?.normal??O),state.cut?.id??-1,
      lens?.screen.x??0,lens?.screen.y??0,lens?Math.max(3,lens.px):0,(time%86400)/74,
      ...(shell?sub(chart.at(nova.star.p),cam.eye):O),shell,elapsed??0,shown.length,state.debug?1:0,0])
    this.d.queue.writeBuffer(this.uniform,0,g)
    let index=0
    for(const d of shown){
      const b=d.body
      d.slot=index
      const a=index++*FLOATS
      const dir=sub(d.p,cam.eye)
      const star=stars.length<2?sun:stars.reduce((prev,s)=>s!==d&&(!prev||dist(s.p,d.p)/s.r<dist(prev.p,d.p)/prev.r)?s:prev,null)
      const L=star?unit(sub(star.body.p,b.p)):unit([-.87,.35,.58])
      const lambda=star?star.body.r/Math.max(1,dist(star.body.p,b.p)):0
      const [x,axis,z]=b.pose??[rotate(rotate(X,Z,b.tilt),b.axis,b.angle),b.axis,rotate(Z,b.axis,b.angle)]
      const obl=({jupiter:.0695,saturn:.109,uranus:.0234,neptune:.0174,earth:.00335,mars:.0059})[b.key]??0
      const flat=b.flat??obl
      const event=b.event
      const pitch=Math.abs(dot(dir,b.axis))/d.r
      const radial=Math.sqrt(Math.max(0,d.height*d.height-pitch*pitch))
      d.ice=!!b.ring&&pitch<.32&&radial<3.4&&!b.ringField
      const density=d.ice?smooth(.0,.28,pitch):1
      const blur=smooth(.055,.79,Math.abs((elapsed||0)*b.spin))
      this.list.set([...dir,d.r,...L,lambda,b.map,b.mat,b.heat,flat,b.ring?.[0]||0,b.ring?.[1]||0,b.ring?density:0,blur,
        ...x,d.px,...axis,b.id,...z,b.key==='dwarf'?-1:b.key==='blue'?1:0],a)
      const eclipses=[]
      if(star&&!isStar(b)){
        for(const other of shown){
          if(other===d||other===star||other.body.field)continue
          const delta=sub(other.body.p,b.p)
          const t=dot(delta,L)
          if(t<0||t>dist(star.body.p,b.p))continue
          const radius=lambda*t+other.body.r
          if(len(mad(delta,L,-t))<radius+b.r)
            eclipses.push([...mul(delta,1/b.r),other.body.r/b.r])
        }
      }
      for(let i=0;i<3;i++)this.list.set(eclipses[i]||[0,0,0,0],a+28+i*4)
      this.list.set([...(event?.dir??Y),event?.power??0,b.sculpted?-1:b.modified?1:0,event?.age??b.field?.cool??1,b.ring?.[2]??0,b.mu/b.r**3],a+40)
    }
    if(index)this.d.queue.writeBuffer(this.bodyData,0,this.list,0,index*FLOATS)
  }
  begin(encoder,load=false){
    return encoder.beginRenderPass({
      colorAttachments:[{view:this.color,loadOp:load?'load':'clear',storeOp:'store'}],
      depthStencilAttachment:{view:this.z,depthClearValue:1,depthLoadOp:load?'load':'clear',depthStoreOp:'store'}
    })
  }
  render(state,dt,enc=this.d.createCommandEncoder()){
    this.prepare(state,dt)
    const pass=this.begin(enc)
    pass.setBindGroup(0,this.scene)
    if(!state.debug){
      pass.setPipeline(this.sky);pass.draw(3)
      pass.setPipeline(this.stars);pass.draw(6,61000)
      this.paths.draw(pass,state)
      pass.setPipeline(this.sphere)
      for(const d of this.shown){
        if(isHole(d.body)||d.body.field||d.px<.42||d.screen.z<-d.r)continue
        if(d.screen.x<-d.px*1.5||d.screen.x>state.camera.width+d.px*1.5||d.screen.y<-d.px*1.5||d.screen.y>state.camera.height+d.px*1.5)continue
        pass.draw(6,1,0,d.slot)
      }
      pass.setPipeline(this.rings)
      for(const d of this.shown){
        if(d.body.ring&&!d.body.ringField&&d.px>.45&&d.screen.z>0)pass.draw(6,1,0,d.slot)
      }
      pass.setPipeline(this.outflow)
      for(const d of this.shown){
        const m=d.body.map
        if(d.body.field||d.screen.z<0)continue
        if(m===20&&d.px>.6||[0,11,16].includes(m)&&d.px>28)
          pass.draw(6*(m===0?63000:22000),1,0,d.slot)
      }
      pass.setPipeline(this.chunks)
      for(const d of this.shown)if(d.ice)pass.draw(6*(420000+96*96*12),1,0,d.slot)
    }
    if(state.sandbox)state.debris?.render(pass)
    pass.end()
    this.matter.draw(enc,state)
    this.post.draw(enc,this.ctx.getCurrentTexture().createView())
    this.d.queue.submit([enc.finish()])
  }
}