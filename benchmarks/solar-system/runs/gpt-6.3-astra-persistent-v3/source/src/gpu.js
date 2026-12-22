export async function gpuDevice(){
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})
  if(!adapter)throw new Error('WebGPU unavailable')
  const device=await adapter.requestDevice()
  device.addEventListener('uncapturederror',e=>console.error(e.error.message))
  return device
}
export function buffer(d,size,usage,label){
  return d.createBuffer({size:Math.max(4,Math.ceil(size/4)*4),usage,label})
}
export function group(d,pipeline,resources,index=0){
  return d.createBindGroup({layout:pipeline.getBindGroupLayout(index),entries:resources.map((resource,binding)=>resource?{binding,resource:resource instanceof GPUBuffer ? {buffer:resource}:resource}:null).filter(Boolean)})
}
export async function shader(d,code,label){
  const m=d.createShaderModule({code,label})
  const info=await m.getCompilationInfo()
  if(info.messages.length){
    const msg=info.messages.map(e=>label+' '+e.lineNum+':'+e.linePos+' '+e.message).join('\n')
    if(info.messages.some(e=>e.type==='error'))throw new Error(msg)
    console.warn(msg)
  }
  return m
}
export async function compute(d,module,entryPoint,layout='auto'){
  return d.createComputePipelineAsync({layout,compute:{module,entryPoint},label:entryPoint})
}
export async function readback(d,buf,size=buf.size,offset=0){
  const target=buffer(d,size,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST,'Readback')
  const encoder=d.createCommandEncoder()
  encoder.copyBufferToBuffer(buf,offset,target,0,size)
  d.queue.submit([encoder.finish()])
  await target.mapAsync(GPUMapMode.READ)
  const data=new Float32Array(target.getMappedRange().slice(0))
  target.unmap();target.destroy()
  return data
}