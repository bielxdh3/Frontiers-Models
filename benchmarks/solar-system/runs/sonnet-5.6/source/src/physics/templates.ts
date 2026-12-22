// Settled interior templates in normalised units (G = M = R = 1).
// 1) Solve hydrostatic equilibrium for the layered composition with the same
//    equation of state the particle solver uses.
// 2) Place particles on concentric shells following that density profile.
// The GPU solver then relaxes them briefly (see ParticleSim.relax).

import { COMPOSITIONS, MATERIALS, type CompositionName, type MaterialSpec } from './compositions';

export interface Template {
  composition: CompositionName;
  count: number;
  pos: Float32Array; // xyz per particle, normalised
  layer: Uint8Array; // 0 core, 1 mantle
  v0: number; // uncompressed volume per particle (normalised)
  b0: [number, number]; // core, mantle stiffness (normalised)
  rho0: [number, number]; // core, mantle rest density (normalised)
  materials: [MaterialSpec, MaterialSpec];
  spacing: number; // mean rest spacing (normalised)
}

interface Profile {
  r: Float64Array;
  c: Float64Array; // compression rho/rho0
  m: Float64Array;
  steps: number;
  radius: number;
  mass: number;
  coreRadius: number;
}

function integrate(core: MaterialSpec, mantle: MaterialSpec, fCore: number, rho0m: number, pc: number, dr: number): Profile {
  const max = 6000;
  const r = new Float64Array(max), c = new Float64Array(max), m = new Float64Array(max);
  const rho0c = (rho0m * core.density) / mantle.density;
  let P = pc, mass = 0, rad = 0, i = 0, coreR = 0;
  const comp = (p: number, mat: MaterialSpec) => Math.pow(1 + (mat.n * Math.max(p, 0)) / mat.kappa, 1 / mat.n);
  while (P > 0 && i < max - 1) {
    const inCore = mass < fCore;
    if (inCore) coreR = rad;
    const mat = inCore ? core : mantle;
    const rho0 = inCore ? rho0c : rho0m;
    const cc = comp(P, mat);
    r[i] = rad;
    c[i] = cc;
    m[i] = mass;
    // midpoint step
    const rm = rad + dr / 2;
    const mm = mass + 4 * Math.PI * rm * rm * rho0 * cc * (dr / 2);
    const Pm = P - (rm > 0 ? (mass * rho0 * cc) / Math.max(rad * rad, 1e-9) : 0) * (dr / 2);
    const cm = comp(Pm, mat);
    mass += 4 * Math.PI * rm * rm * rho0 * cm * dr;
    P -= ((mm * rho0 * cm) / (rm * rm)) * dr;
    rad += dr;
    i++;
  }
  r[i] = rad;
  c[i] = 1;
  m[i] = mass;
  return { r, c, m, steps: i + 1, radius: rad, mass, coreRadius: coreR };
}

/** Solve for the mantle rest density and central pressure giving M = 1, R = 1. */
function solve(core: MaterialSpec, mantle: MaterialSpec, fCore: number) {
  const dr = 1 / 900;
  const massFor = (rho0: number) => {
    let lo = 1e-4, hi = 40;
    let prof = integrate(core, mantle, fCore, rho0, hi, dr);
    for (let k = 0; k < 60; k++) {
      const mid = Math.sqrt(lo * hi);
      prof = integrate(core, mantle, fCore, rho0, mid, dr);
      if (prof.mass > 1 || prof.radius > 3) hi = mid;
      else lo = mid;
      if (hi / lo < 1.0005) break;
    }
    return prof;
  };
  let lo = 0.02, hi = 2.0;
  let prof = massFor(hi);
  let rho0 = hi;
  for (let k = 0; k < 40; k++) {
    rho0 = (lo + hi) / 2;
    prof = massFor(rho0);
    if (prof.radius > 1) lo = rho0;
    else hi = rho0;
    if (hi - lo < 1e-4) break;
  }
  return { rho0m: rho0, prof };
}

const solved = new Map<CompositionName, ReturnType<typeof solve>>();

function mulberry(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeTemplate(name: CompositionName, target: number): Template {
  const comp = COMPOSITIONS[name];
  const core = MATERIALS[comp.core], mantle = MATERIALS[comp.mantle];
  let s = solved.get(name);
  if (!s) {
    s = solve(core, mantle, comp.coreFraction);
    solved.set(name, s);
  }
  const { rho0m, prof } = s;
  const rho0c = (rho0m * core.density) / mantle.density;
  // uncompressed volume of the whole body decides the particle volume
  const coreMass = Math.min(comp.coreFraction, prof.mass);
  const vUnc = coreMass / rho0c + (prof.mass - coreMass) / rho0m;
  const v0 = vUnc / target;

  // cumulative particle number as a function of radius
  const N = new Float64Array(prof.steps);
  for (let i = 1; i < prof.steps; i++) {
    const rm = (prof.r[i] + prof.r[i - 1]) / 2;
    const cm = (prof.c[i] + prof.c[i - 1]) / 2;
    N[i] = N[i - 1] + (4 * Math.PI * rm * rm * cm * (prof.r[i] - prof.r[i - 1])) / v0;
  }
  const radiusAt = (count: number) => {
    let lo = 0, hi = prof.steps - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (N[mid] < count) lo = mid;
      else hi = mid;
    }
    const t = N[hi] > N[lo] ? (count - N[lo]) / (N[hi] - N[lo]) : 0;
    return prof.r[lo] + (prof.r[hi] - prof.r[lo]) * Math.min(1, Math.max(0, t));
  };

  const pos: number[] = [];
  const layer: number[] = [];
  const rand = mulberry(target * 31 + name.length);
  const total = N[prof.steps - 1];
  let done = 0;
  let rIn = 0;
  const spacingAt = (r: number) => {
    const i = Math.min(prof.steps - 1, Math.round(r / (prof.radius / (prof.steps - 1))));
    return Math.cbrt(v0 / prof.c[i]);
  };
  while (done < total - 0.5) {
    const sp = spacingAt(rIn);
    let rOut = Math.min(prof.radius, rIn + sp * 1.0);
    // count in this shell
    let i = 0;
    while (i < prof.steps - 1 && prof.r[i] < rOut) i++;
    let n = Math.round(N[i] - done);
    if (prof.radius - rOut < sp * 0.5) {
      rOut = prof.radius;
      n = Math.round(total - done);
    }
    if (n <= 0) {
      rIn = rOut;
      continue;
    }
    const rMid = radiusAt(done + n / 2);
    // random rotation per shell avoids aligned columns
    const u1 = rand(), u2 = rand(), u3 = rand();
    const q = [
      Math.sqrt(1 - u1) * Math.sin(2 * Math.PI * u2),
      Math.sqrt(1 - u1) * Math.cos(2 * Math.PI * u2),
      Math.sqrt(u1) * Math.sin(2 * Math.PI * u3),
      Math.sqrt(u1) * Math.cos(2 * Math.PI * u3),
    ];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let k = 0; k < n; k++) {
      const z = 1 - (2 * (k + 0.5)) / n;
      const rr = Math.sqrt(1 - z * z);
      const a = golden * k;
      let x = rr * Math.cos(a), y = rr * Math.sin(a), zz = z;
      const [qx, qy, qz, qw] = q;
      const tx = 2 * (qy * zz - qz * y), ty = 2 * (qz * x - qx * zz), tz = 2 * (qx * y - qy * x);
      x += qw * tx + (qy * tz - qz * ty);
      y += qw * ty + (qz * tx - qx * tz);
      zz += qw * tz + (qx * ty - qy * tx);
      const jitter = rMid * (1 + (rand() - 0.5) * (sp / Math.max(rMid, sp)) * 0.15);
      pos.push(x * jitter, y * jitter, zz * jitter);
      // layer by which mass shell the particle sits in
      let j = 0;
      while (j < prof.steps - 1 && prof.r[j] < rMid) j++;
      layer.push(prof.m[j] < comp.coreFraction ? 0 : 1);
    }
    done += n;
    rIn = rOut;
    if (rIn >= prof.radius) break;
  }
  const count = layer.length;
  return {
    composition: name,
    count,
    pos: Float32Array.from(pos),
    layer: Uint8Array.from(layer),
    v0,
    b0: [core.kappa, mantle.kappa],
    rho0: [rho0c, rho0m],
    materials: [core, mantle],
    spacing: Math.cbrt(v0),
  };
}

/** Scale a relaxed configuration so its visual radius is exactly 1. */
export function rescaleTemplate(t: Template, radius: number): void {
  const s = 1 / radius;
  for (let i = 0; i < t.pos.length; i++) t.pos[i] *= s;
  t.v0 *= s * s * s;
  t.b0 = [t.b0[0] / s ** 4, t.b0[1] / s ** 4];
  t.rho0 = [t.rho0[0] / s ** 3, t.rho0[1] / s ** 3];
  t.spacing *= s;
}
