// Image textures with full mip chains. Colour maps are stored raw and sampled
// through an sRGB view so filtering and mip generation happen in linear light.

const BLIT = /* wgsl */ `
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) i: u32) -> V {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return V(vec4f(p * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0), p);
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  return textureSampleLevel(src, samp, v.uv, 0.0);
}`;

export type TextureKind = 'color' | 'data' | 'gray';

export class Textures {
  private pipelines = new Map<GPUTextureFormat, GPURenderPipeline>();
  private sampler: GPUSampler;
  private module: GPUShaderModule;

  constructor(private device: GPUDevice) {
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.module = device.createShaderModule({ code: BLIT });
  }

  async load(url: string, kind: TextureKind): Promise<GPUTextureView> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`missing asset ${url}`);
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const format: GPUTextureFormat = kind === 'gray' ? 'r8unorm' : 'rgba8unorm';
    const viewFormat: GPUTextureFormat = kind === 'color' ? 'rgba8unorm-srgb' : format;
    const mips = Math.floor(Math.log2(Math.max(bmp.width, bmp.height))) + 1;
    const tex = this.device.createTexture({
      size: [bmp.width, bmp.height],
      format,
      mipLevelCount: mips,
      viewFormats: viewFormat !== format ? [viewFormat] : [],
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
      label: url,
    });
    this.device.queue.copyExternalImageToTexture({ source: bmp }, { texture: tex }, [bmp.width, bmp.height]);
    bmp.close();
    this.mipmaps(tex, viewFormat, mips);
    return tex.createView({ format: viewFormat });
  }

  /** A 1x1 texture of one value, used where a body lacks a map. */
  solid(rgba: [number, number, number, number], format: GPUTextureFormat = 'rgba8unorm'): GPUTextureView {
    const tex = this.device.createTexture({ size: [1, 1], format, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    const bytes = format === 'r8unorm' ? new Uint8Array([rgba[0]]) : new Uint8Array(rgba);
    this.device.queue.writeTexture({ texture: tex }, bytes, { bytesPerRow: bytes.length }, [1, 1]);
    return tex.createView();
  }

  private pipeline(format: GPUTextureFormat): GPURenderPipeline {
    let p = this.pipelines.get(format);
    if (!p) {
      p = this.device.createRenderPipeline({
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'vs' },
        fragment: { module: this.module, entryPoint: 'fs', targets: [{ format }] },
      });
      this.pipelines.set(format, p);
    }
    return p;
  }

  private mipmaps(tex: GPUTexture, format: GPUTextureFormat, levels: number): void {
    const pipeline = this.pipeline(format);
    const enc = this.device.createCommandEncoder();
    for (let level = 1; level < levels; level++) {
      const bind = this.device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: tex.createView({ format, baseMipLevel: level - 1, mipLevelCount: 1 }) },
          { binding: 1, resource: this.sampler },
        ],
      });
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view: tex.createView({ format, baseMipLevel: level, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bind);
      pass.draw(3);
      pass.end();
    }
    this.device.queue.submit([enc.finish()]);
  }
}
