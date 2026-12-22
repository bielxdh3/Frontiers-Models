import {shader,group} from '../gpu.js'
import {texture} from './atlas.js'
import code from './post.wgsl?raw'

export async function postProcess(d,format,uniforms){
  const module=await shader(d,code,'Exposure and bloom')
  const [bright,reduce,grade]=await Promise.all(['bright','reduce','finish'].map((entryPoint,i)=>d.createRenderPipelineAsync({
    label:entryPoint,layout:'auto',vertex:{module,entryPoint:'vs'},
    fragment:{module,entryPoint,targets:[{format:i===2?format:'rgba16float'}]}
  })))
  let textures=[],passes=[]
  const sampler=d.createSampler({magFilter:'linear',minFilter:'linear'})
  return {
    resize(w,h,scene){
      textures.forEach(t=>t.destroy());textures=[];passes=[]
      let prev=scene
      const chain=[]
      for(let i=0;i<6;i++){
        w=Math.max(1,w>>1);h=Math.max(1,h>>1)
        const m=texture(d,w,h)
        const view=m.createView()
        textures.push(m);chain.push(view)
        const p=i?reduce:bright
        passes.push({p,view,g:group(d,p,[sampler,prev])})
        prev=view
      }
      passes.push({p:grade,g:group(d,grade,[sampler,scene,...chain,uniforms])})
    },
    draw(encoder,swap){
      for(const {p,view,g} of passes){
        const pass=encoder.beginRenderPass({colorAttachments:[{view:view??swap,loadOp:'clear',storeOp:'store'}]})
        pass.setPipeline(p);pass.setBindGroup(0,g);pass.draw(3);pass.end()
      }
    }
  }
}