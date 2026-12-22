import { textureFile } from './resources.js'
import { group, shader } from './gpu.js'
export const maps = {
  earth: ['8k_earth_daymap.jpg', 6144],
  night: ['8k_earth_nightmap.jpg', 6144],
  clouds: ['8k_earth_clouds.jpg', 4096],
  sky: ['sky.jpg'],
  sun: ['2k_sun.jpg'],
  moon: ['8k_moon.jpg', 4096],
  mars: ['8k_mars.jpg', 6144],
  mola: ['mola.png', 4096],
  mercury: ['2k_mercury.jpg'],
  venus: ['4k_venus_atmosphere.jpg', 2048],
  jupiter: ['8k_jupiter.jpg', 4096],
  saturn: ['2k_saturn.jpg'],
  rings: ['2k_saturn_ring_alpha.png'],
  uranus: ['2k_uranus.jpg'],
  neptune: ['2k_neptune.jpg'],
  io: ['io.jpg'],
  europa: ['europa.jpg', 3072],
  ganymede: ['ganymede.jpg'],
  callisto: ['callisto.jpg'],
  vesta: ['vesta.jpg'],
  ceres: ['ceres.jpg'],
  charon: ['charon.jpg'],
  enceladus: ['enceladus.jpg'],
  triton: ['triton.jpg'],
  pluto: ['pluto.jpg'],
}
export const MAPKEYS = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'moon',
  'io',
  'europa',
  'ganymede',
  'callisto',
  'titan',
  'enceladus',
  'triton',
  'charon',
  'vesta',
  'ceres',
  'pallas',
  'halley',
  'red',
  'blue',
  'hole',
  'iron',
  'chunk',
  'anti',
  'remnant',
]
export const alias = {
  red: 'sun',
  blue: 'sun',
  remnant: 'sun',
  hole: 'sun',
  titan: 'venus',
  pallas: 'moon',
  halley: 'moon',
  iron: 'mercury',
  chunk: 'mercury',
  anti: 'sun',
}
export const sampleFlags = () =>
  GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST
export async function textures(g, progress) {
  const module = await shader(g, 'reduce')
  const pipeline = await g.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'full' },
    fragment: { module, entryPoint: 'blit', targets: [{ format: 'rgba8unorm' }] },
  })
  const sampler = g.createSampler({
    minFilter: 'linear',
    magFilter: 'linear',
    mipmapFilter: 'linear',
    addressModeU: 'repeat',
    maxAnisotropy: 4,
  })
  const pending = Object.entries(maps),
    count = pending.length,
    images = {}
  let complete = 0
  async function upload() {
    while (pending.length) {
      const [key, [name, size]] = pending.shift()
      const blob = await textureFile(name)
      const bm = await createImageBitmap(
        blob,
        size ? { resizeWidth: size, resizeHeight: size / 2, resizeQuality: 'high' } : {},
      )
      const { width, height } = bm
      const mipLevelCount = Math.floor(Math.log2(Math.max(width, height))) + 1
      const tex = g.createTexture({
        label: name,
        size: [width, height],
        format: 'rgba8unorm',
        usage: sampleFlags(),
        mipLevelCount,
      })
      g.queue.copyExternalImageToTexture({ source: bm }, { texture: tex }, [width, height])
      bm.close()
      const enc = g.createCommandEncoder()
      let prev = tex.createView({ baseMipLevel: 0, mipLevelCount: 1 })
      for (let level = 1; level < mipLevelCount; level++) {
        const view = tex.createView({ baseMipLevel: level, mipLevelCount: 1 })
        const pass = enc.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group(g, pipeline, [sampler, prev]))
        pass.draw(3)
        pass.end()
        prev = view
      }
      g.queue.submit([enc.finish()])
      images[key] = tex.createView()
      progress(++complete / count)
    }
  }
  await Promise.all([upload(), upload(), upload()])
  return { images, sampler }
}
