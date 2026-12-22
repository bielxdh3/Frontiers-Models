import {shader,group} from '../gpu.js'
const maps=['sun','mercury','venus',null,null,null,'saturn','uranus','neptune','pluto',null,'io','europa','ganymede','callisto',null,'enceladus','triton','charon','sky']
const high=['jupiter','mars','moon','mola']
const earth=['earth','air']
const mipCode=`
@group(0) @binding(0) var linearSampler:sampler;
@group(0) @binding(1) var source:texture_2d<f32>;
struct Vertex { @builtin(position) p:vec4f,@location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->Vertex{
 let xy=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return Vertex(vec4f(xy*vec2f(2,-2)+vec2f(-1,1),0,1),xy);
}
@fragment fn fs(a:Vertex)->@location(0) vec4f{
 return textureSample(source,linearSampler,a.uv);
}`
export function texture(device,width,height,format='rgba16float',layers=1,mips=1,label=''){
  const u=GPUTextureUsage
  return device.createTexture({label,format,size:[width,height,layers],mipLevelCount:mips,usage:u.TEXTURE_BINDING|u.COPY_DST|u.RENDER_ATTACHMENT})
}
export async function createAtlas(device,notify){
  const module=await shader(device,mipCode,'Texture filtering')
  const mip=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba8unorm'}]}})
  const sampler=device.createSampler({addressModeU:'repeat',minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'})
  const jobs=[]
  function sheet(files,w,h=w/2) {
    const levels=Math.floor(Math.log2(w))+1
    const t=texture(device,w,h,'rgba8unorm',files.length,levels,files.join('/'))
    files.forEach((file,index)=>{
      if(!file)return
      jobs.push(async()=>{
        const url='./maps/'+file+(['rings','mola'].includes(file)?'.png':'.jpg')
        const embedded=document.getElementById('pixels-'+file)
        let blob
        if(embedded){
          const bin=embedded.textContent
          const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(bin):Uint8Array.from(atob(bin),v=>v.charCodeAt(0))
          blob=new Blob([bytes],{type:url.endsWith('png')?'image/png':'image/jpeg'})
        }else{
          const response=await fetch(url)
          if(!response.ok)throw new Error(url+' '+response.status)
          blob=await response.blob()
        }
        const bitmap=await createImageBitmap(blob,{resizeWidth:w,resizeHeight:h,colorSpaceConversion:'none',premultiplyAlpha:'none'})
        device.queue.copyExternalImageToTexture({source:bitmap},{texture:t,origin:[0,0,index]},[w,h])
        bitmap.close()
        const encoder=device.createCommandEncoder()
        const view=level=>t.createView({dimension:'2d',baseArrayLayer:index,arrayLayerCount:1,baseMipLevel:level,mipLevelCount:1})
        for(let level=1; level<levels;level++){
          const pass=encoder.beginRenderPass({colorAttachments:[{view:view(level),loadOp:'clear',storeOp:'store'}]})
          pass.setPipeline(mip);pass.setBindGroup(0,group(device,mip,[sampler,view(level-1)]))
          pass.draw(3);pass.end()
        }
        device.queue.submit([encoder.finish()])
        notify(file)
      })
    })
    return t
  }
  const atlas=[sheet(maps,2048),sheet(high,4096),sheet(earth,8192),sheet(['rings'],8192,4)]
  async function load(){
    while(jobs.length)await jobs.shift()()
  }
  await Promise.all([load(),load(),load()])
  return {sampler,atlas}
}