// Matter from scratch: points on a lattice become particles that rest against each other.
import { type V3, cross } from '../math.ts';
import { MATERIALS, Mat } from '../sim/materials.ts';
import type { Raw } from '../sim/matter.ts';

/** One particle for each point of a close-packed lattice with spacing s. */
export function heap(points: Iterable<V3>, what: Mat, s: number, spin: V3 = [0, 0, 0]): Raw {
  const list = [...points], n = list.length, M = MATERIALS[what], V = s ** 3 * 0.7071, H = 2.25 * Math.cbrt(V), T = what === Mat.Ice ? 0.12 : 0.28, pos = new Float32Array(n * 4), vel = new Float32Array(n * 4), hold = new Float32Array(n * 4), mat = new Uint32Array(n * 4), mf = new Float32Array(mat.buffer), ref = new Uint32Array(n * 4), rf = new Float32Array(ref.buffer), j = () => (Math.random() - 0.5) * s * 0.12;
  list.forEach((x, i) => { const o = i * 4, v = cross(spin, x); pos.set([x[0] + j(), x[1] + j(), x[2] + j(), M.rho0 * V], o); vel.set([...v, H], o); mf[o] = V; mf[o + 1] = M.K; mf[o + 2] = M.cv * T; mat[o + 3] = what; hold[o + 2] = H; rf.set(x, o); ref[o + 3] = what; }); return { pos, vel, mat, hold, ref };
}
