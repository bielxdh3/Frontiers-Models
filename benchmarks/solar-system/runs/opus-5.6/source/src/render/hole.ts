// Black holes: light paths bent around them, and the hot disc of what they are swallowing. Runs on the finished
// linear picture, before bloom, so that everything behind the hole takes part.
import { BU } from '../gpu/kit.ts';
import type { V3 } from '../math.ts';
import { HDR, type Renderer } from './renderer.ts';
import { FRAME, NOISE } from './wgsl/common.ts';

const LENS = FRAME + NOISE + /* wgsl */ `
struct H { c: vec4f, n: vec4f, k: vec4f }; // centre + radius of the shadow; spin axis + how well fed; stars behind, -, -, -
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var<uniform> h: H;
@group(0) @binding(2) var img: texture_2d<f32>;
@group(0) @binding(3) var smp: sampler;
struct V { @builtin(position) pos: vec4f, @location(0) d: vec3f };
const REACH = 30.0;
@vertex fn vs(@builtin(vertex_index) vi: u32) -> V {
  // a square around the region whose light is bent noticeably; the whole screen when we are inside it
  let q = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32(vi >> 1u) * 2.0 - 1.0); let rs = h.c.w / 2.6; let D = length(h.c.xyz); let f = h.c.xyz / D; var o: V;
  if (D < REACH * rs * 1.3 || dot(f, F.fwd.xyz) < 0.35) { o.pos = vec4f(q, 0.0, 1.0); o.d = F.fwd.xyz + F.right.xyz * q.x * F.right.w + F.up.xyz * q.y * F.up.w; return o; }
  let x = normalize(cross(f, F.up.xyz)); let y = cross(x, f); let w = h.c.xyz + (x * q.x + y * q.y) * REACH * rs * 1.05; o.pos = F.viewProj * vec4f(w, 1.0); o.pos.z = 0.0; o.d = w; return o;
}
fn disc(p: vec3f, dir: vec3f, n: vec3f, e1: vec3f, e2: vec3f) -> vec4f {
  let r = length(p); if (r < 2.7 || r > 11.5) { return vec4f(0.0); } let a = atan2(dot(p, e2), dot(p, e1)); let w = 2.6 / pow(r, 1.5); let t = F.time * w * 0.9;
  let s = gnoise(vec3f(cos(a - t) * r * 0.55, sin(a - t) * r * 0.55, r * 1.9)).w * 0.6 + gnoise(vec3f(cos(a - t) * r * 1.6, sin(a - t) * r * 1.6, r * 5.0)).w * 0.4; let bands = 0.62 + 0.75 * s;
  let v = cross(n, p / r) * 0.42 / sqrt(r / 3.0); let beam = pow(1.0 / max(1.0 + dot(v, dir), 0.35), 3.0); // the side that turns towards us is brighter
  let hot = pow(3.0 / r, 1.5); let hue = mix(vec3f(1.0, 0.34, 0.10), vec3f(1.0, 0.86, 0.72), smoothstep(0.12, 0.85, hot)); let edge = smoothstep(2.7, 3.3, r) * smoothstep(11.5, 6.0, r);
  return vec4f(hue * (hot * 5.0 + 0.35) * bands * beam, 0.85 * clamp(bands, 0.0, 1.0)) * edge * h.n.w;
}
@fragment fn fs(v: V) -> @location(0) vec4f {
  let rs = h.c.w / 2.6; let d0 = normalize(v.d); let C = h.c.xyz / rs; let tc = dot(C, d0); let bv = d0 * tc - C; let b = length(bv); let uv0 = v.pos.xy * F.viewport.zw; if (tc <= 0.0 || b > REACH) { return textureSampleLevel(img, smp, uv0, 0.0); }
  let n = normalize(h.n.xyz); let e1 = normalize(cross(n, vec3f(0.31, 0.77, 0.55))); let e2 = cross(n, e1); var glow = vec4f(0.0); var d = d0; var dark = 0.0; let R0 = 13.0;
  if (b < R0) { // follow the light: photons near a mass turn as if pulled by 3/2 h^2 / r^4
    let enter = sqrt(R0 * R0 - b * b); let start = max(tc - enter, 0.0); var p = d0 * start - C; let L = cross(p, d); let h2 = dot(L, L); var side = dot(p, n);
    for (var i = 0; i < 90; i++) {
      let r = length(p); if (r < 1.02) { dark = 1.0; break; } if (r > R0 * 1.02 && dot(p, d) > 0.0) { break; } let s = clamp(0.13 * r, 0.05, 1.1); d = d - p * (1.5 * h2 / (r * r * r * r * r)) * s; let q = p + d * s; let now = dot(q, n);
      if (side * now < 0.0) { let x = mix(p, q, side / (side - now)); let e = disc(x, normalize(d), n, e1, e2); glow = vec4f(glow.rgb + e.rgb * (1.0 - glow.a), glow.a + e.a * (1.0 - glow.a)); } side = now; p = q;
    }
    d = normalize(d);
  } else { d = normalize(d0 - (bv / b) * (2.0 / b) * smoothstep(REACH, 14.0, b)); }
  var bg = vec3f(0.0); if (dark < 0.5) { let z = dot(d, F.fwd.xyz); let s = vec2f(dot(d, F.right.xyz) / F.right.w, dot(d, F.up.xyz) / F.up.w) / max(z, 1e-3); let uv = vec2f(s.x * 0.5 + 0.5, 0.5 - s.y * 0.5); let inside = step(0.0, z) * smoothstep(-0.02, 0.0, uv.x) * smoothstep(1.02, 1.0, uv.x) * smoothstep(-0.02, 0.0, uv.y) * smoothstep(1.02, 1.0, uv.y); bg = textureSampleLevel(img, smp, uv, 0.0).rgb * inside; }
  // light that circled the hole before it left: a thin ring that is always there, so the hole can be found in the dark
  let ring = exp(-pow((b - 2.66) / 0.055, 2.0)) * (0.16 + 1.5 * h.n.w) + exp(-pow((b - 2.8) / 0.40, 2.0)) * 0.035;
  return vec4f(bg * (1.0 - glow.a) + (glow.rgb + vec3f(1.0, 0.80, 0.58) * ring) * F.exposure, 1.0);
}
`;

export interface HoleDef { at: V3; r: number; axis: V3; fed: number }
export class HolePass {
  holes: HoleDef[] = []; private pipe!: GPURenderPipeline; private u: GPUBuffer[] = []; private copy?: GPUTexture; private groups: GPUBindGroup[] = []; static readonly pipelineCount = 1;
  constructor(private r: Renderer) {}
  async compile(step: () => void) {
    const d = this.r.dev, module = d.createShaderModule({ label: 'lens', code: LENS }); this.pipe = await d.createRenderPipelineAsync({ label: 'lens', layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format: HDR }] }, primitive: { topology: 'triangle-strip' } }); step();
    this.u = [0, 1, 2].map(() => d.createBuffer({ size: 48, usage: BU.UNIFORM | BU.COPY_DST })); this.r.hookPost((enc) => this.apply(enc));
  }
  private apply(enc: GPUCommandEncoder) {
    if (!this.holes.length) return; const r = this.r, d = r.dev, hdr = r.hdr!; if (!this.copy || this.copy.width !== hdr.width || this.copy.height !== hdr.height) { this.copy?.destroy(); this.copy = d.createTexture({ size: [hdr.width, hdr.height], format: HDR, usage: 0x04 | 0x02 }); this.groups = this.u.map((buffer) => d.createBindGroup({ layout: this.pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: r.frameBuf } }, { binding: 1, resource: { buffer } }, { binding: 2, resource: this.copy!.createView() }, { binding: 3, resource: r.linearClamp }] })); }
    this.holes.sort((a, b) => Math.hypot(...b.at) - Math.hypot(...a.at)).slice(0, 3).forEach((h, i) => {
      d.queue.writeBuffer(this.u[i], 0, new Float32Array([...h.at, h.r, ...h.axis, h.fed, 0, 0, 0, 0])); enc.copyTextureToTexture({ texture: hdr }, { texture: this.copy! }, [hdr.width, hdr.height]);
      const p = enc.beginRenderPass({ label: 'lens', colorAttachments: [{ view: hdr.createView(), loadOp: 'load', storeOp: 'store' }] }); p.setPipeline(this.pipe); p.setBindGroup(0, this.groups[i]); p.draw(4); p.end();
    });
  }
}
