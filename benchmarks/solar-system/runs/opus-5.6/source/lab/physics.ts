// Developer lab: the bare solver in empty space, with numbers. Not part of the shipped app.
import { openGpu, BU } from '../src/gpu/kit.ts';
import { MatterSolver, DEFAULT_STEP, type DomainDef, type SlotDef, type RootDiag } from '../src/sim/solver.ts';
import { fillBody, loadTemplate, type Filled, pressureBias } from '../src/sim/build.ts';
import { solveProfile, type Profile } from '../src/sim/profile.ts';
import { G, Mat } from '../src/sim/materials.ts';
import { approach, mutualEscape } from '../src/sim/encounter.ts';
import { volumeFactors } from './settle.ts';

const q = new URLSearchParams(location.search);
const out = document.getElementById('o')!;
const gpu = await openGpu();
gpu.device.addEventListener('uncapturederror', (e) => { console.error('GPU', (e as GPUUncapturedErrorEvent).error.message); });
const cap = Number(q.get('cap') ?? 131072);
const solver = new MatterSolver(gpu, cap);
await solver.compile();

const rocky = (m: number, r: number, core: number) => solveProfile(m, r, [{ mat: Mat.Iron, to: core }, { mat: Mat.Rock, to: 1 }], { surface: 0.29, mantle: 1.4, core: 4.6 });
const EARTH = rocky(5.972, 6.371, 0.546), THEIA = rocky(0.6417, 3.3895, 0.52), MOON = solveProfile(0.07342, 1.7374, [{ mat: Mat.Iron, to: 0.2 }, { mat: Mat.Rock, to: 1 }], { surface: 0.25, mantle: 1.1, core: 1.6 });

interface B { prof: Profile; n: number; pos: number[]; vel: number[]; omega?: number[] }
let bodies: B[] = [];
let ext: DomainDef['ext'] = [];
let slots: SlotDef[] = [];
let time = 0;
let diag: RootDiag[] = [];
const step = { ...DEFAULT_STEP };

async function load(list: B[], external: DomainDef['ext'] = []) {
  bodies = list; ext = external; time = 0; diag = [];
  let start = 0; const qd = gpu.device.queue;
  slots = [];
  for (let i = 0; i < list.length; i++) {
    const b = list[i], t = await loadTemplate(b.n);
    const f: Filled = fillBody(t, b.prof, i, b.pos, b.vel, b.omega ?? [0, 0, 0]);
    qd.writeBuffer(solver.idPos, start * 16, f.pos); qd.writeBuffer(solver.idVel, start * 16, f.vel);
    qd.writeBuffer(solver.idMat, start * 16, f.mat); qd.writeBuffer(solver.idHold, start * 16, f.hold); qd.writeBuffer(solver.idRef, start * 16, f.ref);
    start += b.n;
    slots.push({ center: b.pos, vel: b.vel, omega: b.omega ?? [0, 0, 0], qHold: [0, 0, 0, 1], radius: b.prof.radius, fresh: true, base: 0 });
  }
  solver.n = start; solver.frame = 0;
  tick(0, true);
  await gpu.device.queue.onSubmittedWorkDone();
}

function world(fresh: boolean) {
  let M = 0; const c = [0, 0, 0];
  for (const b of bodies) { M += b.prof.mass; for (let k = 0; k < 3; k++) c[k] += b.prof.mass * b.pos[k]; }
  for (const s of slots) { s.fresh = fresh; const w = Math.hypot(...(s.omega as number[])); if (w > 0) { const a = (w * time) / 2, k = Math.sin(a) / w; s.qHold = [s.omega[0] * k, s.omega[1] * k, s.omega[2] * k, Math.cos(a)]; } }
  solver.setWorld([{ start: 0, end: solver.n, center: c.map((v) => v / M) as any, scale: bodies[0].prof.radius, acc: [0, 0, 0], ext }], slots);
}

let limit = 0.01, owed = 0;
function tick(steps: number, calibrate = false, advance = 0) {
  world(calibrate);
  const enc = gpu.device.createCommandEncoder();
  solver.timer.begin();
  solver.encode(enc, { ...step, steps, advance }, calibrate);
  const a = solver.readDiag(enc, (d) => { diag = d; });
  const c = solver.readClock(enc, (k) => { limit = k.limit; time += k.time; owed -= advance; });
  const b = solver.timer.end(enc);
  gpu.device.queue.submit([enc.finish()]);
  a(); c?.(); b(); owed += advance;
}
const cadence = () => { const w = Math.max(1e-3, ...diag.map((d) => d.closing)); const dt = Math.min(step.dt, limit); return w * dt * 4 < step.skin ? 4 : w * dt * 2 < step.skin ? 2 : 1; };

/** Advance `hours` of simulated time as fast as the machine allows; the GPU picks its own stable substeps. */
async function run(hours: number) {
  const target = time + hours * 3.6, t0 = performance.now(); let n = 0;
  while (time < target - 1e-6) {
    step.walkEvery = cadence();
    // never cross more than a fraction of a kernel before contact has been noticed
    const w = Math.max(1e-3, ...diag.map((d) => d.closing)); step.dt = Math.min(0.012, 0.3 / w);
    tick(4, false, Math.min(target - time, 4 * step.dt)); n += 4;
    await gpu.device.queue.onSubmittedWorkDone(); await new Promise((r) => setTimeout(r));
  }
  return { steps: n, ms: performance.now() - t0 };
}

async function analyse() {
  const s = await solver.snapshot(), N = solver.n, p = s.pos, v = s.vel, u = new Float32Array(s.mat.buffer, s.mat.byteOffset, s.mat.length);
  let M = 0; const mom = [0, 0, 0]; let ke = 0, th = 0;
  for (let i = 0; i < N; i++) { const m = p[i * 4 + 3]; M += m; for (let k = 0; k < 3; k++) mom[k] += m * v[i * 4 + k]; ke += 0.5 * m * (v[i * 4] ** 2 + v[i * 4 + 1] ** 2 + v[i * 4 + 2] ** 2); th += m * u[i * 4 + 2]; }
  const free = new Uint8Array(N).fill(1), clumps: any[] = [];
  for (let c = 0; c < 3; c++) {
    // seed at the densest neighbourhood: heaviest cell of a coarse grid, then shrink-sphere, then unbinding
    const cell = new Map<string, number[]>(); const L = 2.0;
    for (let i = 0; i < N; i++) if (free[i]) { const k = `${Math.floor(p[i * 4] / L)},${Math.floor(p[i * 4 + 1] / L)},${Math.floor(p[i * 4 + 2] / L)}`; const e = cell.get(k) ?? [0, 0, 0, 0]; const m = p[i * 4 + 3]; e[0] += m; e[1] += m * p[i * 4]; e[2] += m * p[i * 4 + 1]; e[3] += m * p[i * 4 + 2]; cell.set(k, e); }
    let best = [0, 0, 0, 0]; for (const e of cell.values()) if (e[0] > best[0]) best = e;
    if (best[0] < 0.002 * M) break;
    let C = [best[1] / best[0], best[2] / best[0], best[3] / best[0]], V = [0, 0, 0], idx: number[] = [], mb = 0;
    for (let it = 0; it < 40; it++) {
      const cand: [number, number][] = [];
      for (let i = 0; i < N; i++) if (free[i]) { const r = Math.hypot(p[i * 4] - C[0], p[i * 4 + 1] - C[1], p[i * 4 + 2] - C[2]); cand.push([r, i]); }
      cand.sort((a, b) => a[0] - b[0]);
      if (it === 0) { let m = 0; V = [0, 0, 0]; for (const [r, i] of cand) { if (r > 3) break; const w = p[i * 4 + 3]; m += w; for (let k = 0; k < 3; k++) V[k] += w * v[i * 4 + k]; } V = V.map((x) => x / m); }
      let enc = 0; idx = [];
      for (const [r, i] of cand) { const w = p[i * 4 + 3]; const e = 0.5 * ((v[i * 4] - V[0]) ** 2 + (v[i * 4 + 1] - V[1]) ** 2 + (v[i * 4 + 2] - V[2]) ** 2) - (G * enc) / Math.max(r, 0.5); if (e < 0 || r < 1.5) { idx.push(i); enc += w; } }
      const nC = [0, 0, 0], nV = [0, 0, 0]; let inner = 0; let m = 0;
      for (const i of idx) { const w = p[i * 4 + 3]; m += w; const r = Math.hypot(p[i * 4] - C[0], p[i * 4 + 1] - C[1], p[i * 4 + 2] - C[2]); if (r < 8) { inner += w; for (let k = 0; k < 3; k++) { nC[k] += w * p[i * 4 + k]; nV[k] += w * v[i * 4 + k]; } } }
      C = nC.map((x) => x / inner); V = nV.map((x) => x / inner);
      if (Math.abs(m - mb) < 1e-5 * M && it > 3) { mb = m; break; } mb = m;
    }
    // disc: bound mass whose circularised orbit clears the surface
    let R = Math.cbrt(mb / 5.972) * 6.371, disc = 0, Lz = 0; const rs: number[] = [];
    for (const i of idx) { const d = [p[i * 4] - C[0], p[i * 4 + 1] - C[1], p[i * 4 + 2] - C[2]], w = [v[i * 4] - V[0], v[i * 4 + 1] - V[1], v[i * 4 + 2] - V[2]]; const l = Math.hypot(d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]); if ((l * l) / (G * mb) > R * 1.05) disc += p[i * 4 + 3]; Lz += p[i * 4 + 3] * (d[0] * w[1] - d[1] * w[0]); rs.push(Math.hypot(...d)); free[i] = 0; }
    rs.sort((a, b) => a - b);
    clumps.push({ mass: +(mb / M).toFixed(4), n: idx.length, r50: +rs[Math.floor(rs.length * 0.5)].toFixed(3), r95: +rs[Math.floor(rs.length * 0.95)].toFixed(3), rmax: +rs[rs.length - 1].toFixed(2), disc: +(disc / M).toFixed(4), Lz: +Lz.toFixed(1), C: C.map((x) => +x.toFixed(2)), V: V.map((x) => +x.toFixed(3)) });
  }
  let left = 0; for (let i = 0; i < N; i++) if (free[i]) left += p[i * 4 + 3];
  return { hours: +(time / 3.6).toFixed(2), M: +M.toFixed(4), mom: mom.map((x) => +x.toFixed(4)), ke: +ke.toFixed(2), th: +th.toFixed(2), escaped: +(left / M).toFixed(4), clumps };
}

function pair(k: number, angle: number, gap = 3, n1 = 73728, n2 = 12288, B2 = THEIA) {
  const A = EARTH, v = k * mutualEscape(A.mass, A.radius, B2.mass, B2.radius);
  const o = approach(A.mass, A.radius, B2.mass, B2.radius, v, angle, gap), f = B2.mass / (A.mass + B2.mass);
  return load([
    { prof: A, n: n1, pos: [-o.x * f, -o.y * f, 0], vel: [-o.vx * f, -o.vy * f, 0] },
    { prof: B2, n: n2, pos: [o.x * (1 - f), o.y * (1 - f), 0], vel: [o.vx * (1 - f), o.vy * (1 - f), 0] },
  ]);
}
const N1 = Number(q.get('n1') ?? 73728), N2 = Number(q.get('n2') ?? 12288);
const scenes: Record<string, () => Promise<void>> = {
  lone: () => load([{ prof: EARTH, n: N1, pos: [0, 0, 0], vel: [0, 0, 0] }]),
  spin: () => load([{ prof: EARTH, n: N1, pos: [0, 0, 0], vel: [0, 0, 0], omega: [0, 0, 0.0729] }]),
  moon: () => load([{ prof: MOON, n: N1, pos: [0, 0, 0], vel: [0, 0, 0] }]),
  ice: () => load([{ prof: solveProfile(1.08e-4, 0.2521, [{ mat: Mat.Rock, to: 0.7 }, { mat: Mat.Ice, to: 1 }], { surface: 0.075, mantle: 0.2, core: 0.5 }), n: N1, pos: [0, 0, 0], vel: [0, 0, 0] }]),
  jupiter: () => load([{ prof: solveProfile(1898.1, 69.911, [{ mat: Mat.Gas, to: 1 }], { surface: 0.165, mantle: 6, core: 20 }), n: N1, pos: [0, 0, 0], vel: [0, 0, 0] }]),
  slow: () => pair(1.0, 0, 3, N1, N2), graze: () => pair(2.0, 55, 3, N1, N2), fast: () => pair(5.0, 0, 3, N1, N2), birth: () => pair(1.0, 45, 3, N1, N2),
};

/** Settle a template under the real pressure law; returns unit positions (outside in) and volume factors. */
async function settle(n: number, rounds = 3) {
  const t = await loadTemplate(n), log: string[] = [];
  const keep = { ...step };
  const layer = 0.916 * t.spacing, r1 = 1 - 0.5 * layer;
  for (let k = 0; k < rounds; k++) {
    step.bond = 0; step.solidVisc = 0; step.cool = 0;
    await load([{ prof: EARTH, n, pos: [0, 0, 0], vel: [0, 0, 0] }]);
    const seq = k === 0 ? [[14, 0.5], [6, 1.2], [3, 1.0], [12, 0.4]] : [[8, 0.6], [4, 0.8], [14, 0.4]];
    for (const [d, h] of seq) { step.damp = d; await run(h); }
    const s = await solver.snapshot();
    // outer shell radius -> back to the nominal value
    const r = new Float64Array(n); for (let i = 0; i < n; i++) r[i] = Math.hypot(s.pos[i * 4], s.pos[i * 4 + 1], s.pos[i * 4 + 2]) / EARTH.radius;
    const sorted = [...r].sort((a, b) => b - a), outer = Math.round((4 * Math.PI * r1 * r1) / (1.0909 * t.spacing ** 2)), mean = sorted.slice(0, Math.floor(outer * 0.8)).reduce((a, b) => a + b, 0) / Math.floor(outer * 0.8);
    const f = r1 / mean;
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t.pos[i * 3 + c] = (s.pos[i * 4 + c] / EARTH.radius) * f;
    const rms = volumeFactors(t.pos, n, t.g);
    log.push(`round ${k}: scale ${f.toFixed(5)} eta rms ${rms.toFixed(5)}`);
  }
  Object.assign(step, keep);
  const ord = [...Array(n).keys()].sort((a, b) => Math.hypot(t.pos[b * 3], t.pos[b * 3 + 1], t.pos[b * 3 + 2]) - Math.hypot(t.pos[a * 3], t.pos[a * 3 + 1], t.pos[a * 3 + 2]));
  const bytes = new ArrayBuffer(n * 8), i16 = new Int16Array(bytes), u16 = new Uint16Array(bytes);
  ord.forEach((i, k) => { for (let c = 0; c < 3; c++) i16[k * 4 + c] = Math.round(Math.max(-1, Math.min(1, t.pos[i * 3 + c])) * 32767); u16[k * 4 + 3] = Math.round((t.g[i] / 4) * 65535); });
  let bin = ''; const u8 = new Uint8Array(bytes); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192));
  return { log, data: btoa(bin) };
}

/** Settle a gas planet. All giants share one shape when measured in their own radius, so one arrangement serves them all.
 *  Returns unit positions with each particle's share of the mass, and how much stiffer than the textbook the gas must be
 *  for the computed radius to come out right. */
async function settleGas(n: number, rounds = 4) {
  const t = await loadTemplate(n), log: string[] = [], keep = { ...step }, M = 1898.1, R = 69.911, T = Math.sqrt(R ** 3 / (G * M)), prof = solveProfile(M, R, [{ mat: Mat.Gas, to: 1 }], { surface: 0, mantle: 0, core: 0 });
  const r1 = 1 - 0.5 * 0.916 * t.spacing, outer = Math.round((4 * Math.PI * r1 * r1) / (1.0909 * t.spacing ** 2)); let stiff = 1; const mass = new Float32Array(n);
  { const f = fillBody(t, prof, 0, [0, 0, 0], [0, 0, 0], [0, 0, 0]); for (let i = 0; i < n; i++) mass[i] = f.pos[i * 4 + 3]; }
  step.bond = 0; step.solidVisc = 0; step.cool = 0;
  for (let k = 0; k < rounds; k++) {
    const f = fillBody(t, prof, 0, [0, 0, 0], [0, 0, 0], [0, 0, 0]), mf = new Float32Array(f.mat.buffer), qd = gpu.device.queue;
    for (let i = 0; i < n; i++) { f.pos[i * 4 + 3] = mass[i]; mf[i * 4] = mass[i] / prof.rho[0]; mf[i * 4 + 1] = prof.Kscale * stiff; mf[i * 4 + 2] = 0; f.hold[i * 4] = 0; f.hold[i * 4 + 1] = 0; f.hold[i * 4 + 2] = 1; }
    bodies = [{ prof, n, pos: [0, 0, 0], vel: [0, 0, 0] }]; ext = []; time = 0; diag = []; slots = [{ center: [0, 0, 0], vel: [0, 0, 0], omega: [0, 0, 0], qHold: [0, 0, 0, 1], radius: R, fresh: false, base: 0 }];
    qd.writeBuffer(solver.idPos, 0, f.pos as any); qd.writeBuffer(solver.idVel, 0, f.vel as any); qd.writeBuffer(solver.idMat, 0, f.mat as any); qd.writeBuffer(solver.idHold, 0, f.hold as any); qd.writeBuffer(solver.idRef, 0, f.ref as any);
    solver.n = n; solver.frame = 0; tick(0, false); await qd.onSubmittedWorkDone();
    for (const [d, h] of k === 0 ? [[11, 2.2], [4.8, 5.4], [2.4, 4.5], [9.7, 1.8]] : [[6.4, 2.7], [3.2, 3.6], [11, 1.8]]) { step.damp = d / T; await run((h * T) / 3.6); }
    const s = await solver.snapshot(); let v2 = 0; const r = new Float64Array(n), c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) c[a] += (s.pos[i * 4 + a] * s.pos[i * 4 + 3]) / M;
    for (let i = 0; i < n; i++) { r[i] = Math.hypot(s.pos[i * 4] - c[0], s.pos[i * 4 + 1] - c[1], s.pos[i * 4 + 2] - c[2]) / R; v2 += s.vel[i * 4] ** 2 + s.vel[i * 4 + 1] ** 2 + s.vel[i * 4 + 2] ** 2; }
    const sorted = [...r].sort((a, b) => b - a), few = Math.floor(outer * 0.8), mean = sorted.slice(0, few).reduce((a, b) => a + b, 0) / few, f1 = r1 / mean;
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) t.pos[i * 3 + a] = ((s.pos[i * 4 + a] - c[a]) / R) * f1; stiff *= f1 * f1;
    log.push(`round ${k}: scale ${f1.toFixed(5)} stiff ${stiff.toFixed(5)} outermost ${(sorted[0] * f1).toFixed(4)}..${(sorted[few] * f1).toFixed(4)} r50 ${(sorted[n >> 1] * f1).toFixed(4)} v ${Math.sqrt(v2 / n).toExponential(1)}`);
  }
  Object.assign(step, keep); let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.hypot(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2])); log.push(`top ${top.toFixed(4)}`);
  const len = (i: number) => Math.hypot(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]), ord = [...Array(n).keys()].sort((a, b) => len(b) - len(a)), bytes = new ArrayBuffer(n * 8), i16 = new Int16Array(bytes), u16 = new Uint16Array(bytes), all = mass.reduce((a, b) => a + b, 0);
  ord.forEach((i, k) => { const l = Math.max(1, len(i)); for (let c = 0; c < 3; c++) i16[k * 4 + c] = Math.round((t.pos[i * 3 + c] / l) * 32767); u16[k * 4 + 3] = Math.max(1, Math.round((((mass[i] * n) / all) / 4) * 65535)); });
  let bin = ''; const u8 = new Uint8Array(bytes); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode(...u8.subarray(i, i + 8192));
  return { log, stiff, data: btoa(bin) };
}

// ---- plain point view
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('webgpu')!; const fmt = navigator.gpu.getPreferredCanvasFormat();
ctx.configure({ device: gpu.device, format: fmt });
const mod = gpu.device.createShaderModule({ code: `
struct U { vp: mat4x4f, right: vec4f, up: vec4f, mode: vec4f };
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> pos: array<vec4f>;
@group(0) @binding(2) var<storage, read> mat: array<vec4u>;
@group(0) @binding(3) var<storage, read> hold: array<vec4f>;
struct V { @builtin(position) p: vec4f, @location(0) c: vec3f, @location(1) q: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let c = vec2f(f32(vi & 1u) * 2.0 - 1.0, f32((vi >> 1u) & 1u) * 2.0 - 1.0);
  var o: V; let p = pos[i]; let m = mat[i];
  if (p.w <= 0.0) { o.p = vec4f(2.0, 2.0, 2.0, 1.0); return o; }
  let r = u.right.w;
  o.p = u.vp * vec4f(p.xyz + (u.right.xyz * c.x + u.up.xyz * c.y) * r, 1.0); o.q = c;
  let id = m.w & 7u; let slot = (m.w >> 4u) & 63u; let cv = array<f32,5>(1.1, 0.6, 2.4, 11.0, 1.1)[id]; let T = bitcast<f32>(m.z) / cv;
  var col = mix(vec3f(0.42, 0.4, 0.38), vec3f(0.75, 0.2, 0.15), f32(id == 1u)); if (slot == 1u) { col *= vec3f(1.25, 0.8, 0.5); }
  if (u.mode.x > 0.5) { let g = clamp((T - 0.6) / 6.0, 0.0, 1.0); col = mix(vec3f(0.2), mix(vec3f(0.8, 0.1, 0.0), mix(vec3f(1.0, 0.6, 0.1), vec3f(1.0), smoothstep(0.4, 1.0, g)), smoothstep(0.05, 0.45, g)), smoothstep(0.0, 0.08, g)); }
  if (u.mode.x > 1.5) { col = mix(vec3f(1.0,0.2,0.1), vec3f(0.2,0.6,1.0), hold[i].w); }
  o.c = col; return o; }
@fragment fn fs(v: V) -> @location(0) vec4f { let r = dot(v.q, v.q); if (r > 1.0) { discard; } let n = sqrt(1.0 - r); return vec4f(v.c * (0.45 + 0.55 * n), 1.0); }` });
const pipe = gpu.device.createRenderPipeline({ layout: 'auto', vertex: { module: mod }, fragment: { module: mod, targets: [{ format: fmt }] }, primitive: { topology: 'triangle-strip' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } });
const ub = gpu.device.createBuffer({ size: 256, usage: BU.UNIFORM | BU.COPY_DST });
const bg = gpu.device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [ub, solver.idPos, solver.idMat, solver.idHold].map((b, i) => ({ binding: i, resource: { buffer: b } })) });
let depth: GPUTexture | undefined; const view = { dist: 45, yaw: 0, pitch: 1.35, mode: 1, slice: 0, target: [0, 0, 0] };
function draw() {
  const w = (canvas.width = innerWidth), h = (canvas.height = innerHeight);
  if (!depth || depth.width !== w || depth.height !== h) { depth?.destroy(); depth = gpu.device.createTexture({ size: [w, h], format: 'depth32float', usage: 16 }); }
  const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
  const f = [-cp * sy, cp * cy, -sp].map((x) => x), r = [cy, sy, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]].map((x) => x);
  const e = [0, 1, 2].map((k) => view.target[k] - f[k] * view.dist), dt = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const s = 1 / Math.tan(0.35), near = 0.1, far = 5000, A = far / (near - far), Bz = (near * far) / (near - far), a = h / w;
  const row = [[...r.map((x) => x * s * a), -dt(r, e) * s * a], [...u.map((x) => x * s), -dt(u, e) * s], [...f.map((x) => -x * A), dt(f, e) * A + Bz], [...f, -dt(f, e)]];
  const m = new Float32Array(28); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[j * 4 + i] = row[i][j];
  m.set([...r, Number(q.get('r') ?? 0.13), ...u, 0, view.mode, 0, 0, 0], 16); gpu.device.queue.writeBuffer(ub, 0, m);
  const enc = gpu.device.createCommandEncoder(); const p = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }], depthStencilAttachment: { view: depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
  p.setPipeline(pipe); p.setBindGroup(0, bg); p.draw(4, solver.n); p.end(); gpu.device.queue.submit([enc.finish()]);
  out.textContent = `t ${(time / 3.6).toFixed(2)} h   n ${solver.n}   dt ${(step.dt * 1000).toFixed(1)} s\n` + [...solver.timer.ms].map(([k, v]) => `${k.padEnd(16)} ${v.toFixed(2)} ms`).join('\n');
}
await scenes[q.get('scene') ?? 'lone']();
let auto = q.get('auto') !== '0';
(window as any).lab = { bias: pressureBias, settle, settleGas, solver, run, analyse, view, step, scenes, load, pair, EARTH, THEIA, MOON, draw, diag: () => diag, time: () => time, limit: () => limit, pause: () => { auto = false; }, timings: () => Object.fromEntries(solver.timer.ms) };
function loop() { if (auto) { step.walkEvery = cadence(); tick(4, false, 4 * Math.min(step.dt, limit)); } draw(); requestAnimationFrame(loop); }
loop();
