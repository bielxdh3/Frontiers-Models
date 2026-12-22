// Fills a calm body with particles from a settled template.
import { MATERIALS, Mat } from './materials.ts';
import { type Profile, layerAt, sample } from './profile.ts';

export const HS = 2.25; // kernel support / mean spacing; must match tools/make-templates.mjs

export interface Template { n: number; pos: Float32Array; g: Float32Array; spacing: number }

/** How much stiffer than the textbook the gas of a settled giant has to be, so that its radius comes out right at each resolution (measured by tools/settle.mjs). */
export const GAS_STIFF: Record<number, number> = { 6144: 1.0870, 12288: 1.0740, 24576: 1.0628, 49152: 1.0538, 73728: 1.0499 };

const cache = new Map<string, Promise<Template>>();
/** `ball`: equal volumes, g corrects each particle's volume. `gas`: a settled gas planet, g is each particle's share of the mass times n. */
export function loadTemplate(n: number, kind: 'ball' | 'gas' = 'ball'): Promise<Template> {
  let t = cache.get(kind + n);
  if (!t) {
    t = fetch(`./data/${kind}-${n}.bin`).then((r) => r.arrayBuffer()).then((b) => {
      const i16 = new Int16Array(b), u16 = new Uint16Array(b);
      const pos = new Float32Array(n * 3), g = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        for (let c = 0; c < 3; c++) pos[i * 3 + c] = i16[i * 4 + c] / 32767;
        g[i] = (u16[i * 4 + 3] / 65535) * 4;
      }
      return { n, pos, g, spacing: Math.cbrt((4 * Math.PI) / 3 / n) };
    });
    cache.set(kind + n, t);
  }
  return t;
}

export const pressureBias: { value: number | null } = { value: null };

export interface Filled { pos: Float32Array; vel: Float32Array; mat: Uint32Array; hold: Float32Array; ref: Uint32Array }

export function fillBody(t: Template, prof: Profile, slot: number, center: number[], vel: number[], omega: number[]): Filled {
  const { n } = t, R = prof.radius, V = ((4 / 3) * Math.PI * R ** 3) / n, H = HS * t.spacing * R;
  const pos = new Float32Array(n * 4), v = new Float32Array(n * 4), hold = new Float32Array(n * 4);
  const mat = new Uint32Array(n * 4), mf = new Float32Array(mat.buffer);
  const ref = new Uint32Array(n * 4), rf = new Float32Array(ref.buffer);
  let sum = 0;
  const m = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = t.pos[i * 3], y = t.pos[i * 3 + 1], z = t.pos[i * 3 + 2], f = Math.min(1, Math.hypot(x, y, z));
    m[i] = sample(prof.rho, f) * V; sum += m[i];
  }
  const norm = prof.mass / sum;
  // measured with the lab: the discrete pressure force is slightly weak, by a fraction that grows with compression
  const gasBody = prof.layers.every((l) => l.mat === Mat.Gas);
  const bias = pressureBias.value ?? (gasBody ? 0.06 : 0.055 * Math.min(1, Math.max(0, prof.eta[0] - 1) / 0.6));
  for (let i = 0; i < n; i++) {
    const x = t.pos[i * 3] * R, y = t.pos[i * 3 + 1] * R, z = t.pos[i * 3 + 2] * R, f = Math.min(1, Math.hypot(x, y, z) / R);
    const L = layerAt(prof.layers, f), M = MATERIALS[L.mat], o = i * 4;
    pos[o] = center[0] + x; pos[o + 1] = center[1] + y; pos[o + 2] = center[2] + z; pos[o + 3] = m[i] * norm;
    v[o] = vel[0] + omega[1] * z - omega[2] * y; v[o + 1] = vel[1] + omega[2] * x - omega[0] * z; v[o + 2] = vel[2] + omega[0] * y - omega[1] * x; v[o + 3] = H;
    if (L.mat === Mat.Gas) {
      const rhoc = prof.rho[0];
      mf[o] = (m[i] * norm) / rhoc; mf[o + 1] = prof.Kscale;
    } else {
      mf[o] = t.g[i] * V * sample(prof.eta, f); mf[o + 1] = M.K * prof.Kscale;
    }
    mf[o + 2] = M.cv * sample(prof.T, f);
    mat[o + 3] = L.mat | (slot << 4);
    hold[o] = sample(prof.P, f); hold[o + 2] = -(1 + bias); hold[o + 3] = 1;
    rf[o] = x; rf[o + 1] = y; rf[o + 2] = z; ref[o + 3] = L.mat | (slot << 4) | (i << 10);
  }
  return { pos, vel: v, mat, hold, ref };
}
