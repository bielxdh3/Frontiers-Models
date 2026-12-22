// Small things that are not planets: thrown rocks and ring grains, impact glows and
// scorch marks, ripples, and the expanding shell of an exploding star.

import { HDR, DEPTH, SAMPLES } from './renderer';
import { COMMON } from './shaders/common';

export const SPRITE_FLOATS = 16;
const CAPACITY = 40000;

/** What a sprite looks like. */
export const SPRITE = {
  glow: 0,
  rock: 1,
  shell: 2,
  /** Dark mark lying on a surface. */
  scorch: 3,
  /** Thin expanding ripple. */
  ripple: 4,
  /** Hot spot lying on a surface. */
  ember: 5,
  /** Soft patch of ring dust; `normal` is the ring's, its fourth entry the light left. */
  haze: 6,
} as const;

/** Instances gathered for one frame: positions are camera relative. */
export class SpriteBatch {
  readonly rocks = new Float32Array(CAPACITY * SPRITE_FLOATS);
  readonly soft = new Float32Array(CAPACITY * SPRITE_FLOATS);
  readonly shells = new Float32Array(16 * SPRITE_FLOATS);
  rockCount = 0;
  softCount = 0;
  shellCount = 0;

  clear(): void {
    this.rockCount = this.softCount = this.shellCount = 0;
  }

  /**
   * `strength` above 1 makes it brighter; `min` is the smallest radius in pixels;
   * `normal` lays surface marks flat on the ground.
   */
  add(kind: number, x: number, y: number, z: number, radius: number, r: number, g: number, b: number, strength: number, min = 0, seed = 0, normal?: ArrayLike<number>): void {
    let target = this.soft;
    let n = this.softCount;
    if (kind === SPRITE.rock) {
      target = this.rocks;
      n = this.rockCount;
    } else if (kind === SPRITE.shell) {
      target = this.shells;
      n = this.shellCount;
    }
    if (n * SPRITE_FLOATS >= target.length) return;
    const o = n * SPRITE_FLOATS;
    target[o] = x;
    target[o + 1] = y;
    target[o + 2] = z;
    target[o + 3] = radius;
    target[o + 4] = r;
    target[o + 5] = g;
    target[o + 6] = b;
    target[o + 7] = strength;
    target[o + 8] = kind;
    target[o + 9] = seed;
    target[o + 10] = min;
    target[o + 11] = 0;
    target[o + 12] = normal?.[0] ?? 0;
    target[o + 13] = normal?.[1] ?? 0;
    target[o + 14] = normal?.[2] ?? 1;
    target[o + 15] = normal?.[3] ?? 0;
    if (kind === SPRITE.rock) this.rockCount++;
    else if (kind === SPRITE.shell) this.shellCount++;
    else this.softCount++;
  }
}

const WGSL = COMMON + /* wgsl */ `
struct Sprite { p: vec4f, c: vec4f, e: vec4f, n: vec4f }
@group(0) @binding(0) var<uniform> C: Camera;
@group(1) @binding(0) var<storage, read> sprites: array<Sprite>;

struct V {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
  @location(1) uv: vec2f,
  @location(2) @interpolate(flat) i: u32,
  @location(3) @interpolate(flat) radius: f32,
};

@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let s = sprites[ii];
  let kind = u32(s.e.x);
  let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  var o: V;
  o.i = ii;
  o.uv = corner;
  if (kind == 2u) {
    // a shell covers the whole view, so the camera can be inside it
    o.pos = vec4f(corner, 0.5, 1.0);
    o.at = C.fwd.xyz + C.right.xyz * corner.x * C.right.w + C.up.xyz * corner.y * C.up.w;
    o.radius = s.p.w;
    return o;
  }
  let centre = s.p.xyz;
  let radius = max(s.p.w, length(centre) * C.misc.z * s.e.z);
  var right = C.right.xyz;
  var up = C.up.xyz;
  if (kind == 3u || kind == 5u) {
    let n = normalize(s.n.xyz);
    let a = select(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 0.0, 1.0), abs(n.z) < 0.9);
    right = normalize(cross(a, n));
    up = cross(n, right);
  }
  // lumpy rocks reach past their nominal radius
  let at = centre + (right * corner.x + up * corner.y) * radius * select(1.15, 1.34, kind == 1u);
  o.pos = C.viewProj * vec4f(at, 1.0);
  o.at = at;
  o.radius = radius;
  return o;
}

struct Solid { @location(0) colour: vec4f, @builtin(frag_depth) depth: f32 };

@fragment fn fsRock(in: V) -> Solid {
  let s = sprites[in.i];
  let ray = normalize(in.at);
  let b = dot(ray, s.p.xyz);
  // a broken outline: the radius depends on which way round the rock the ray passes
  let off = ray * b - s.p.xyz;
  let side = off / max(length(off), 1e-6 * in.radius);
  let lump = noise3(side * 1.9 + vec3f(s.e.y * 13.0)) * 0.5 + noise3(side * 4.3 + vec3f(s.e.y * 7.0)) * 0.22;
  let reach = in.radius * (0.66 + 0.9 * lump);
  let h = reach * reach - dot(off, off);
  if (h < 0.0) { discard; }
  let hit = ray * (b - sqrt(h));
  var n = (hit - s.p.xyz) / reach;
  // lumpy and faceted, not billiard smooth
  let q = n * 2.6 + vec3f(s.e.y * 17.0);
  let k = noise3(q) * 0.65 + noise3(q * 2.7) * 0.35;
  n = normalize(n + (vec3f(noise3(q * 1.6 + 3.1), noise3(q * 1.6 + 9.4), noise3(q * 1.6 + 5.7)) - 0.5) * 1.5);
  var colour = s.c.rgb * (0.5 + 1.0 * k);
  if (C.glow.w > 0.5) {
    colour *= C.sunColor.rgb * (max(dot(n, normalize(C.sun.xyz - hit)), 0.0) * 1.3 + 0.06);
  } else {
    colour *= 0.35 * (0.45 + 0.55 * max(dot(n, -ray), 0.0));
  }
  // strength below one: lit from the viewer as well, for things still being made
  if (s.c.a < 1.0) { colour += s.c.rgb * (1.0 - s.c.a) * (0.2 + 0.8 * max(dot(n, -ray), 0.0)) * (0.5 + k); }
  // strength above one: freshly torn, still glowing
  if (s.c.a > 1.0) { colour += heatColor(900.0 + (s.c.a - 1.0) * 1400.0) * 0.5; }
  var o: Solid;
  o.colour = vec4f(colour, 1.0);
  let clip = C.viewProj * vec4f(hit, 1.0);
  o.depth = clip.z / clip.w;
  return o;
}

@fragment fn fsSoft(in: V) -> @location(0) vec4f {
  let s = sprites[in.i];
  let kind = u32(s.e.x);
  let r = length(in.uv) * 1.15;
  if (kind == 3u) {
    let n = noise3(vec3f(in.uv * 3.0, s.e.y * 11.0));
    let a = s.c.a * (1.0 - smoothstep(0.35, 0.85 + 0.3 * n, r));
    return vec4f(s.c.rgb * a, a);
  }
  if (kind == 4u) {
    let band = exp(-pow((r - 0.86) / 0.06, 2.0));
    return vec4f(s.c.rgb * s.c.a * band, 0.0);
  }
  if (kind == 6u) {
    let a = s.c.a * (1.0 - smoothstep(0.45, 1.1, r));
    var lit = 0.3;
    if (C.glow.w > 0.5) {
      // sunlight raking the sheet of ice, and the planet's shadow on it
      let mu0 = abs(dot(normalize(s.n.xyz), normalize(C.sun.xyz - s.p.xyz)));
      lit = (0.18 + 1.25 * mu0 / (mu0 + 0.3)) * s.n.w;
    }
    return vec4f(s.c.rgb * C.sunColor.rgb * lit * a, a);
  }
  var a = exp(-4.2 * r * r) - 0.012;
  if (kind == 5u) {
    let n = noise3(vec3f(in.uv * 4.0, s.e.y * 7.0));
    a = (1.0 - smoothstep(0.1, 0.55 + 0.5 * n, r)) * (0.55 + 0.9 * n);
  }
  return vec4f(s.c.rgb * s.c.a * max(a, 0.0), 0.0);
}

// Length of a view ray inside the sphere of this radius, ahead of the camera.
fn through(d: vec3f, c: vec3f, R: f32) -> vec2f {
  let b = dot(d, c);
  let h = b * b - dot(c, c) + R * R;
  if (h <= 0.0) { return vec2f(0.0); }
  let q = sqrt(h);
  return vec2f(max(b - q, 0.0), max(b + q, 0.0));
}

@fragment fn fsShell(in: V) -> @location(0) vec4f {
  let s = sprites[in.i];
  let d = normalize(in.at);
  let R = in.radius;
  let thick = s.e.y;
  let outer = through(d, s.p.xyz, R);
  let inner = through(d, s.p.xyz, R * (1.0 - thick));
  let path = (outer.y - outer.x) - (inner.y - inner.x);
  if (path <= 0.0) { discard; }
  let mid = d * (outer.x + 0.04 * R);
  let n = normalize(mid - s.p.xyz);
  let f = fbm3(n * 7.0, 4) * 1.6 + fbm3(n * 23.0 + 5.0, 3) * 0.7;
  let edge = path / (R * 2.0 * sqrt(1.0 - (1.0 - thick) * (1.0 - thick)));
  let v = s.c.a * pow(clamp(edge, 0.0, 1.0), 1.6) * f * f;
  return vec4f(s.c.rgb * v, 0.0);
}
`;

export class SpriteRenderer {
  private pipes!: { rock: GPURenderPipeline; soft: GPURenderPipeline; shell: GPURenderPipeline };
  private buffer: GPUBuffer;
  private binds = new Map<GPURenderPipeline, [GPUBindGroup, GPUBindGroup]>();
  private counts = { rock: 0, soft: 0, shell: 0 };

  constructor(private device: GPUDevice, private cameraBuf: GPUBuffer) {
    this.buffer = device.createBuffer({ size: CAPACITY * SPRITE_FLOATS * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST, label: 'sprites' });
  }

  async init(): Promise<void> {
    const d = this.device;
    const module = d.createShaderModule({ code: WGSL, label: 'sprites' });
    const info = await module.getCompilationInfo();
    for (const m of info.messages) if (m.type === 'error') throw new Error(`sprites: ${m.lineNum}:${m.linePos} ${m.message}`);
    const premultiplied: GPUBlendState = {
      color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
      alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
    };
    const make = (entry: string, blend: GPUBlendState | undefined, write: boolean, compare: GPUCompareFunction) =>
      d.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs' },
        fragment: { module, entryPoint: entry, targets: [{ format: HDR, blend }] },
        primitive: { topology: 'triangle-strip' },
        depthStencil: { format: DEPTH, depthWriteEnabled: write, depthCompare: compare },
        multisample: { count: SAMPLES },
      });
    const [rock, soft, shell] = await Promise.all([
      make('fsRock', undefined, true, 'greater'),
      make('fsSoft', premultiplied, false, 'greater-equal'),
      make('fsShell', premultiplied, false, 'always'),
    ]);
    this.pipes = { rock, soft, shell };
  }

  upload(batch: SpriteBatch): void {
    const q = this.device.queue;
    const rock = batch.rockCount, soft = Math.min(batch.softCount, CAPACITY - rock);
    const shell = Math.min(batch.shellCount, CAPACITY - rock - soft);
    this.counts = { rock, soft, shell };
    if (rock) q.writeBuffer(this.buffer, 0, batch.rocks, 0, rock * SPRITE_FLOATS);
    if (soft) q.writeBuffer(this.buffer, rock * SPRITE_FLOATS * 4, batch.soft, 0, soft * SPRITE_FLOATS);
    if (shell) q.writeBuffer(this.buffer, (rock + soft) * SPRITE_FLOATS * 4, batch.shells, 0, shell * SPRITE_FLOATS);
  }

  private bind(pipe: GPURenderPipeline): [GPUBindGroup, GPUBindGroup] {
    let b = this.binds.get(pipe);
    if (!b) {
      const d = this.device;
      b = [
        d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.cameraBuf } }] }),
        d.createBindGroup({ layout: pipe.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: this.buffer } }] }),
      ];
      this.binds.set(pipe, b);
    }
    return b;
  }

  private draw(pass: GPURenderPassEncoder, pipe: GPURenderPipeline, first: number, count: number): void {
    if (!count) return;
    const [a, b] = this.bind(pipe);
    pass.setPipeline(pipe);
    pass.setBindGroup(0, a);
    pass.setBindGroup(1, b);
    pass.draw(4, count, 0, first);
  }

  drawOpaque(pass: GPURenderPassEncoder): void {
    this.draw(pass, this.pipes.rock, 0, this.counts.rock);
  }

  drawTransparent(pass: GPURenderPassEncoder): void {
    this.draw(pass, this.pipes.soft, this.counts.rock, this.counts.soft);
    this.draw(pass, this.pipes.shell, this.counts.rock + this.counts.soft, this.counts.shell);
  }
}
