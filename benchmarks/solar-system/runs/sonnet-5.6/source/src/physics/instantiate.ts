// Turn a whole body into particles from a settled template.

import { qRotate, type Quat, type V3 } from '../core/math';
import { G, ParticleSim } from './sim';
import type { Template } from './templates';

export interface InstanceSpec {
  mass: number;
  radius: number;
  pos: V3; // frame-local
  vel: V3; // frame-local
  rotation: Quat; // body -> world at this instant
  spin: V3; // angular velocity, rad/s (world)
  slot: number; // appearance slot 0..63
  frame: number;
  source: number; // body uid, for the particle view
  heat?: number; // J/kg added to every particle
  volume?: number; // share of the sphere's volume the particles fill (1 - flattening)
  start?: number; // first particle index; appended when omitted
}

export interface Instance {
  start: number;
  count: number;
  v0: number;
  /** The info words written, kept so flags can be rewritten from the CPU. */
  info: Uint32Array;
}

/** Physical EOS values for a template at a given mass, radius and filled volume. */
export function templateMaterials(t: Template, mass: number, radius: number, volume = 1) {
  const r = radius * Math.cbrt(volume);
  const pressure = (G * mass * mass) / r ** 4;
  const density = mass / r ** 3;
  return [0, 1].map((k) => {
    const m = t.materials[k];
    return { b0: t.b0[k] * pressure, rho0: t.rho0[k] * density, n: m.n, gamma: m.gamma, uMelt: m.uMelt, uVap: m.uVap };
  });
}

export function instantiate(sim: ParticleSim, t: Template, spec: InstanceSpec): Instance {
  const n = t.count;
  const volume = spec.volume ?? 1;
  const v0 = t.v0 * spec.radius ** 3 * volume;
  const density = spec.mass / (spec.radius ** 3 * volume);
  const [core, mantle] = templateMaterials(t, spec.mass, spec.radius, volume);
  sim.setMaterial(spec.slot * 2, core);
  sim.setMaterial(spec.slot * 2 + 1, mantle);

  const posm = new Float32Array(n * 4), velu = new Float32Array(n * 4), info = new Uint32Array(n * 4);
  const infoF = new Float32Array(info.buffer);
  const { pos, vel, rotation, spin } = spec;
  const heat = spec.heat ?? 0;
  // shell counts round, so normalise to conserve the body's mass exactly
  let sum = 0;
  for (let i = 0; i < n; i++) sum += t.rho0[t.layer[i]];
  const massScale = spec.mass / (sum * density * v0);
  for (let i = 0; i < n; i++) {
    const layer = t.layer[i];
    const local: V3 = [t.pos[i * 3] * spec.radius, t.pos[i * 3 + 1] * spec.radius, t.pos[i * 3 + 2] * spec.radius];
    const r = qRotate(rotation, local);
    const mass = t.rho0[layer] * density * v0 * massScale;
    posm[i * 4] = pos[0] + r[0];
    posm[i * 4 + 1] = pos[1] + r[1];
    posm[i * 4 + 2] = pos[2] + r[2];
    posm[i * 4 + 3] = mass;
    velu[i * 4] = vel[0] + spin[1] * r[2] - spin[2] * r[1];
    velu[i * 4 + 1] = vel[1] + spin[2] * r[0] - spin[0] * r[2];
    velu[i * 4 + 2] = vel[2] + spin[0] * r[1] - spin[1] * r[0];
    velu[i * 4 + 3] = heat;
    info[i * 4] = (spec.slot * 2 + layer) | (spec.slot << 8) | (spec.frame << 16) | (layer << 20);
    info[i * 4 + 1] = i;
    infoF[i * 4 + 2] = v0;
    info[i * 4 + 3] = spec.source;
  }
  let start = spec.start;
  if (start === undefined) start = sim.append(posm, velu, info);
  else sim.put(start, posm, velu, info);
  return { start, count: n, v0, info };
}
