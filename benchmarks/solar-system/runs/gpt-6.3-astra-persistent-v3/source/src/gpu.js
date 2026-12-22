import { program } from './resources.js'
export async function device() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw Error('WebGPU')
  return adapter.requestDevice()
}
export async function shader(gpu, file, prefix = '') {
  const module = gpu.createShaderModule({ label: file, code: prefix + '\n' + (await program(file)) })
  const report = await module.getCompilationInfo()
  const errors = report.messages.filter((x) => x.type === 'error')
  if (errors.length)
    throw Error(file + '\n' + errors.map((x) => x.lineNum + ':' + x.linePos + ' ' + x.message).join('\n'))
  return module
}
export function buffer(gpu, size, usage, label = '') {
  return gpu.createBuffer({ label, size, usage })
}
export function group(gpu, pipeline, resources, index = 0) {
  return gpu.createBindGroup({
    layout: pipeline.getBindGroupLayout(index),
    entries: resources
      .map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }))
      .filter((e) => e.resource),
  })
}
