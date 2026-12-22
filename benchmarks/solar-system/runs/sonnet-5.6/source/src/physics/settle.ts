// Relax a freshly generated interior on the GPU (damped), then normalise it.

import { G, ParticleSim } from './sim';
import { rescaleTemplate, type Template } from './templates';

const M0 = 5.972e24;
const R0 = 6.371e6;

export async function settle(lab: ParticleSim, t: Template, steps = 2400): Promise<{ radius: number; rmsSpeed: number }> {
  const v0 = t.v0 * R0 ** 3;
  const pressure = (G * M0 * M0) / R0 ** 4;
  const density = M0 / R0 ** 3;
  lab.clear();
  for (let k = 0; k < 2; k++) {
    const m = t.materials[k];
    lab.setMaterial(k, { b0: t.b0[k] * pressure, rho0: t.rho0[k] * density, n: m.n, gamma: m.gamma, uMelt: m.uMelt, uVap: m.uVap });
  }
  const n = t.count;
  const posm = new Float32Array(n * 4), velu = new Float32Array(n * 4), info = new Uint32Array(n * 4);
  const infoF = new Float32Array(info.buffer);
  let massSum = 0;
  for (let i = 0; i < n; i++) {
    const layer = t.layer[i];
    const mass = t.rho0[layer] * density * v0;
    massSum += mass;
    posm.set([t.pos[i * 3] * R0, t.pos[i * 3 + 1] * R0, t.pos[i * 3 + 2] * R0, mass], i * 4);
    info[i * 4] = layer | (layer << 20);
    info[i * 4 + 1] = i;
    infoF[i * 4 + 2] = v0;
  }
  lab.massUnit = massSum / n / 16;
  lab.append(posm, velu, info);
  lab.maxV0 = v0;
  lab.minV0 = v0;

  const h = 1.05 * Math.cbrt(v0);
  const cMax = Math.sqrt(Math.max((t.b0[0] * pressure) / (t.rho0[0] * density), (t.b0[1] * pressure) / (t.rho0[1] * density)) * 1.45 ** 3);
  const dt = (0.25 * h) / cMax;
  const batch = 20;
  for (let done = 0; done < steps; done += batch) {
    const enc = lab.device.createCommandEncoder();
    // light damping first: heavy damping only creeps, and the live sim is undamped
    const damping = done < steps * 0.8 ? 0.985 : 0.94;
    lab.step(enc, { dt, substeps: batch, damping, cooling: 0, gravityEvery: 1 });
    lab.device.queue.submit([enc.finish()]);
    await lab.device.queue.onSubmittedWorkDone();
  }

  const snap = await lab.readParticles();
  let cx = 0, cy = 0, cz = 0, m = 0;
  for (let i = 0; i < n; i++) {
    const w = snap.posm[i * 4 + 3];
    cx += snap.posm[i * 4] * w;
    cy += snap.posm[i * 4 + 1] * w;
    cz += snap.posm[i * 4 + 2] * w;
    m += w;
  }
  cx /= m; cy /= m; cz /= m;
  const radii = new Float64Array(n);
  let v2 = 0;
  for (let i = 0; i < n; i++) {
    const x = snap.posm[i * 4] - cx, y = snap.posm[i * 4 + 1] - cy, z = snap.posm[i * 4 + 2] - cz;
    t.pos[i * 3] = x / R0;
    t.pos[i * 3 + 1] = y / R0;
    t.pos[i * 3 + 2] = z / R0;
    radii[i] = Math.hypot(x, y, z) / R0;
    v2 += snap.velu[i * 4] ** 2 + snap.velu[i * 4 + 1] ** 2 + snap.velu[i * 4 + 2] ** 2;
  }
  const sorted = Float64Array.from(radii).sort();
  const spacing = t.spacing;
  const outer = Math.max(32, Math.min(Math.round((4 * Math.PI) / (spacing * spacing)), Math.floor(n / 4)));
  let sum = 0;
  for (let i = n - outer; i < n; i++) sum += sorted[i];
  const radius = sum / outer + 0.45 * spacing;
  rescaleTemplate(t, radius);
  lab.clear();
  return { radius, rmsSpeed: Math.sqrt(v2 / n) };
}
