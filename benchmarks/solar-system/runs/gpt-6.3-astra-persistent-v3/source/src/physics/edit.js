import {buffer,shader,compute,group} from '../gpu.js'
import {O,Y,sub} from '../math.js'
import edit from './edit.wgsl?raw'

export const actions={transform:1,pull:2,spin:3,laser:4,slice:5,bomb:6,heat:7,material:8,anti:9,shell:10,wake:11,velocity:12}
export async function createEditor(device){
  const pipeline=await compute(device,await shader(device,edit,'Matter operations'),'brush')
  const parameters=buffer(device,128,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,'Active brush')
  const arr=new Float32Array(32)
  return (field,name,options={})=>{
    const solver=field.solver
    const b=options.body||field.members[0].b
    // Properties and cuts belong to the addressed object. Spatial brushes
    // and explosions can still affect neighbouring matter across a seam.
    const local=options.local||['material','spin','slice','shell'].includes(name)
    const member=local?field.members.find(m=>m.b===b):null
    const first=options.first??member?.start??0,end=first+(options.count??member?.count??solver.count)
    const hit=options.hit?sub(options.hit,field.p):O
    const anchor=options.center??sub(b.p,field.p)
    const axis=options.axis??Y
    const power=options.power??0
    const escape=Math.sqrt(2*b.mu/b.r)
    arr.fill(0)
    arr.set([actions[name],first,end,options.radius??-1,...hit,power,...axis,escape,...anchor,b.r,...(options.motion??O),options.mass??1])
    arr.set(options.values??[1,1,0,0],20)
    arr.set(options.shift??O,24)
    arr[27]=+!!options.mask
    device.queue.writeBuffer(parameters,0,arr)
    const enc=device.createCommandEncoder()
    const pass=enc.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group(device,pipeline,[solver.data,parameters]))
    pass.dispatchWorkgroups(Math.ceil((end-first)/64));pass.end()
    device.queue.submit([enc.finish()])
    if(name==='transform'||name==='material'||name==='wake'||name==='anti')field.editing=true
    field.age=0
  }
}