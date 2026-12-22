import {buffer,shader} from '../gpu.js'
import {texture} from './atlas.js'
import {O,Y,sub,mad,add,mul} from '../math.js'
import scene from './scene.wgsl?raw'
import lighting from './surface.wgsl?raw'
import matter from './matter.wgsl?raw'

export async function makeMatter(r,alpha){
  const d=r.d
  const module=await shader(d,[scene,lighting,matter].join('\n'),'Liquid surface')
  const vertex=GPUShaderStage.VERTEX,fragment=GPUShaderStage.FRAGMENT
  const patch=d.createBindGroupLayout({entries:[
    {binding:0,visibility:vertex,buffer:{type:'read-only-storage'}},
    {binding:1,visibility:vertex,buffer:{type:'uniform'}}
  ]})
  function layout(count){
    const list=[r.layout,patch]
    if(count)list.push(d.createBindGroupLayout({entries:Array.from({length:count},(_,binding)=>({
      binding,visibility:fragment,texture:{sampleType:'unfilterable-float'}
    }))}))
    return d.createPipelineLayout({bindGroupLayouts:list})
  }
  const simple=layout(0)
  const additive={color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}}
  const [front,gather,finish,dots,spray]=await Promise.all([
    d.createRenderPipelineAsync({layout:simple,vertex:{module,entryPoint:'surfaceSite'},fragment:{module,entryPoint:'zpass',targets:[{format:'rgba32float'}]},depthStencil:{format:'depth32float',depthCompare:'less',depthWriteEnabled:true}}),
    d.createRenderPipelineAsync({layout:layout(1),vertex:{module,entryPoint:'smoothSite'},fragment:{module,entryPoint:'gatherSite',targets:Array.from({length:3},()=>({format:'rgba16float',blend:additive}))}}),
    r.pipeline(module,'full','melt',alpha,true,layout(4)),
    r.pipeline(module,'particle','dotPixel',undefined,true,simple),
    r.pipeline(module,'spray','ember',alpha,true,simple)
  ])
  let images=[],views=[],sampleGroup,compositeGroup
  const uniformData=new Float32Array(16)
  function resize(w,h){
    images.forEach(t=>t.destroy())
    images=['rgba32float','rgba16float','rgba16float','rgba16float','depth32float'].map(format=>texture(d,w,h,format))
    views=images.map(t=>t.createView())
    function bind(p,n){
      return d.createBindGroup({layout:p.getBindGroupLayout(2),entries:views.slice(0,n).map((resource,binding)=>({binding,resource}))})
    }
    sampleGroup=bind(gather,1)
    compositeGroup=bind(finish,4)
  }
  function setup(field,cam){
    const s=field.solver
    if(!field.uniform){
      field.uniform=buffer(d,64,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Local frame')
      field.groups=s.buffers.map(data=>d.createBindGroup({layout:patch,entries:[
        {binding:0,resource:{buffer:data}},{binding:1,resource:{buffer:field.uniform}}
      ]}))
    }
    const anchor=field.members[0].b
    const display=cam.chart.get(anchor)
    if(!display)return
    const sleep=field.sleep
    const offset=sleep?display.p:cam.chart.local(field.p,anchor)
    uniformData.set([...sub(offset,cam.eye),display.scale,...(sleep?.axis??Y),sleep?.angle??0,...(sleep?.center??O),field.members.length,s.count,1,display.slot??0,0])
    d.queue.writeBuffer(field.uniform,0,uniformData)
  }
  function drawBatch(pass,p,fields,n=1,group){
    pass.setPipeline(p)
    pass.setBindGroup(0,r.scene)
    if(group)pass.setBindGroup(2,group)
    for(const f of fields){
      if(!f.groups)continue
      pass.setBindGroup(1,f.groups[f.solver.side])
      pass.draw(6,n*f.solver.count)
    }
    pass.end()
  }
  function draw(enc,app){
    const fields=app.fields?.filter(f=>f.solver.count&&f.members.length)
    if(!fields?.length)return
    for(const f of fields)setup(f,app.camera)
    if(app.debug){drawBatch(r.begin(enc,true),dots,fields);return}
    const target=view=>({view,loadOp:'clear',storeOp:'store'})
    drawBatch(enc.beginRenderPass({colorAttachments:[target(views[0])],depthStencilAttachment:{view:views[4],depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}}),front,fields)
    drawBatch(enc.beginRenderPass({colorAttachments:views.slice(1,4).map(target)}),gather,fields,1,sampleGroup)
    const pass=r.begin(enc,true)
    pass.setPipeline(finish)
    pass.setBindGroup(0,r.scene);pass.setBindGroup(1,fields[0].groups[0]);pass.setBindGroup(2,compositeGroup)
    pass.draw(3)
    drawBatch(pass,spray,fields,28)
  }
  return {draw,resize}
}