// Packs one car model into typed arrays: per LOD one buffer per material class. Pure data, runs in a worker.
import { COUPE_CABIN, buildCoupe } from './coupe.ts';
import { HATCH_CABIN, buildHatch } from './hatch.ts';
import { buildCabin } from './interior.ts';
import type { CabinSpec } from './interior.ts';
import { flipX } from './prims.ts';
import type { Geo } from './prims.ts';
import { clip, mesh, mirror } from './solid.ts';
import type { Shell } from './solid.ts';
import type { BodyModel, Part } from './types.ts';
import { buildWheel } from './wheels.ts';
import type { WheelSpec } from './wheels.ts';

export interface Buf { pos: Float32Array; nor: Int8Array; idx: Uint32Array; col?: Uint8Array; rm?: Float32Array; lid?: Float32Array; uv?: Float32Array; tris: number }
export interface CabinGeo { fixed: Record<string, Buf>; driver: Record<string, Buf>; wheel: Record<string, Buf>; cluster: Buf; centre: Buf; pivot: [number, number, number]; tilt: number; eye: [number, number, number] }
export interface CarGeo { cabin: CabinGeo; kind: string; lods: Record<string, Buf>[]; shadow: Buf; wheels: { tyre: Buf; metal: Buf; caliper: Buf; blur: Buf; tyreLo: Buf; metalLo: Buf }[][]; panels: string[]; ms: number }
/** colour (linear), roughness (2 = carbon weave, 3 = grille mesh), metalness */
const TRIM: Record<string, [number, number, number, number, number]> = { liner: [0.010, 0.010, 0.010, 0.95, 0], seal: [0.010, 0.010, 0.010, 0.65, 0], frit: [0.006, 0.006, 0.007, 0.16, 0], black: [0.016, 0.016, 0.017, 0.55, 0], gap: [0.002, 0.002, 0.002, 1, 0], carbon: [0.017, 0.017, 0.019, 2, 0.0], mesh: [0.022, 0.022, 0.023, 3, 0.2], chrome: [0.62, 0.62, 0.63, 0.16, 1], burnt: [0.09, 0.075, 0.07, 0.5, 0.8], handle: [0.015, 0.015, 0.016, 0.3, 0], rubber: [0.012, 0.012, 0.012, 0.85, 0], mirrorGlass: [0.50, 0.53, 0.55, 0.03, 1], lampBack: [0.030, 0.030, 0.032, 0.32, 0.6], satin: [0.10, 0.10, 0.105, 0.42, 0.9], rim: [1, 1, 1, 0.30, 0.9], barrel: [0.45, 0.45, 0.45, 0.42, 0.9], disc: [0.34, 0.33, 0.32, 0.36, 1], hat: [0.07, 0.07, 0.07, 0.5, 0.6], nuts: [0.42, 0.42, 0.44, 0.28, 1], caliper: [1, 1, 1, 0.36, 0], suit: [0.05, 0.05, 0.055, 0.85, 0], helmet: [0.42, 0.40, 0.37, 0.22, 0], visor: [0.02, 0.02, 0.025, 0.05, 0.2], seat: [0.018, 0.018, 0.02, 0.8, 0], dash: [0.016, 0.016, 0.018, 0.7, 0], cage: [0.32, 0.32, 0.33, 0.4, 0.3], stitch: [0.35, 0.03, 0.02, 0.7, 0], dashTrim: [0.020, 0.020, 0.022, 0.42, 0], leather: [0.046, 0.042, 0.040, 4, 0], suede: [0.052, 0.050, 0.051, 5, 0], headliner: [0.075, 0.073, 0.070, 5, 0], carpet: [0.024, 0.024, 0.025, 5, 0], belt: [0.34, 0.025, 0.018, 0.75, 0], glove: [0.060, 0.060, 0.065, 5, 0] };
const LAMP: Record<string, number> = { drl: 1, beam: 1, tail: 2, brake: 3, exhaust: 4, reverse: 5 };
const CABIN = new Set(['leather', 'suede', 'headliner', 'carpet']);
const CLASS = (m: string) => (CABIN.has(m) ? 'cabin' : (m === 'paint' ? 'paint' : m === 'glass' || m === 'windshield' || m === 'lens' || m === 'tailLens' ? m : m in LAMP ? 'lamps' : 'trim'));

export function pack(parts: { mat: string; shell: Shell & { uv?: number[] } }[], uv = false): Buf {
  let n = 0, k = 0; for (const p of parts) { n += p.shell.pos.length / 3; k += p.shell.idx.length; } const b: Buf = { pos: new Float32Array(n * 3), nor: new Int8Array(n * 3), idx: new Uint32Array(k), tris: k / 3 }, trim = parts.some(p => p.mat in TRIM), lamp = parts.some(p => p.mat in LAMP); if (trim) { b.col = new Uint8Array(n * 3); b.rm = new Float32Array(n * 2); } if (lamp) b.lid = new Float32Array(n); if (uv) b.uv = new Float32Array(n * 2);
  let v = 0, i = 0; for (const { mat, shell: s } of parts) { const m = s.pos.length / 3, t = TRIM[mat]; b.pos.set(s.pos, v * 3); for (let q = 0; q < m * 3; q++) b.nor[v * 3 + q] = Math.round(s.nor[q] * 127); for (let q = 0; q < m; q++) { if (b.col && t) { for (let c = 0; c < 3; c++) b.col[(v + q) * 3 + c] = Math.round(Math.sqrt(t[c]) * 255); b.rm![(v + q) * 2] = t[3]; b.rm![(v + q) * 2 + 1] = t[4]; } if (b.lid) b.lid[v + q] = LAMP[mat] ?? 0; if (b.uv && s.uv) { b.uv[(v + q) * 2] = s.uv[q * 2]; b.uv[(v + q) * 2 + 1] = s.uv[q * 2 + 1]; } } const P = s.pos, M = s.nor; for (let q = 0; q < s.idx.length; q += 3) { // winding always agrees with the shading normals
    const a = s.idx[q], c = s.idx[q + 1], d = s.idx[q + 2], ux = P[c * 3] - P[a * 3], uy = P[c * 3 + 1] - P[a * 3 + 1], uz = P[c * 3 + 2] - P[a * 3 + 2], wx = P[d * 3] - P[a * 3], wy = P[d * 3 + 1] - P[a * 3 + 1], wz = P[d * 3 + 2] - P[a * 3 + 2], k = (uy * wz - uz * wy) * (M[a * 3] + M[c * 3] + M[d * 3]) + (uz * wx - ux * wz) * (M[a * 3 + 1] + M[c * 3 + 1] + M[d * 3 + 1]) + (ux * wy - uy * wx) * (M[a * 3 + 2] + M[c * 3 + 2] + M[d * 3 + 2]); b.idx[i + q] = a + v; b.idx[i + q + 1] = (k >= 0 ? c : d) + v; b.idx[i + q + 2] = (k >= 0 ? d : c) + v; } v += m; i += s.idx.length; } return b;
}
export function packLod(parts: Part[]) { const g: Record<string, Part[]> = {}; for (const p of parts) if (p.shell.idx.length) (g[CLASS(p.mat)] ??= []).push(p); const o: Record<string, Buf> = {}; for (const k in g) o[k] = pack(g[k]); return o; }

export const WHEELS: Record<string, [WheelSpec, WheelSpec]> = {
  coupe: [{ R: 0.338, w: 0.255, rim: 0.246, style: 'twin5', disc: 0.186, caliperAng: 0.35 }, { R: 0.346, w: 0.295, rim: 0.250, style: 'twin5', disc: 0.176, caliperAng: Math.PI - 0.35 }],
  hatch: [{ R: 0.332, w: 0.255, rim: 0.238, style: 'mesh10', disc: 0.180, caliperAng: 0.35 }, { R: 0.332, w: 0.255, rim: 0.238, style: 'mesh10', disc: 0.166, caliperAng: Math.PI - 0.35 }],
};
const BODIES: Record<string, { body: (h: number, detail: boolean) => BodyModel; cabin: CabinSpec }> = { coupe: { body: buildCoupe, cabin: COUPE_CABIN }, hatch: { body: buildHatch, cabin: HATCH_CABIN } };
export function buildCarGeo(kind: 'coupe' | 'hatch'): CarGeo {
  const { body, cabin: spec } = BODIES[kind];
  const t0 = performance.now(), hi = body(0.025, true), mid = body(0.052, false), lo = body(0.105, false); const C = buildCabin(hi.f, spec), cabin: CabinGeo = { fixed: packLod(C.parts), driver: packLod(C.driver), wheel: packLod(C.wheel.rim), cluster: pack([{ mat: 'none', shell: C.cluster.geo }], true), centre: pack([{ mat: 'none', shell: C.centre }], true), pivot: C.wheel.pivot, tilt: C.wheel.tilt, eye: C.eye }; const lods = [packLod(hi.parts), packLod(mid.parts), packLod(lo.parts)];
  // shadow caster: coarse hull 3 cm inside the paint, glazing cut out, so sun reaches the cabin and nothing shadows itself
  const f = hi.f; let sh = mesh((x, y, z) => f(x, y, z) + 0.030, { x1: 1.0, y0: 0.08, y1: 1.45, z0: -2.35, z1: 2.4 }, 0.075, 'shadow'); for (const g of hi.info.cuts ?? []) sh = clip(sh, (x, y, z) => -g(x, y, z), 0, null); for (const [za, r] of [[hi.za[0], hi.arch[0]], [hi.za[1], hi.arch[1]]]) sh = clip(sh, (x, y, z) => Math.max(Math.hypot(z - za, y - 0.34) - r, 0.5 - x), 0, null); const shadow = pack([{ mat: 'none', shell: mirror(sh) }]);
  const wheels = WHEELS[kind].map(s => { const w = buildWheel(s), l = buildWheel(s, 28), set = (g: (x: Geo) => Geo) => ({ tyre: pack([{ mat: 'x', shell: g(w.tyre) }], true), metal: pack([{ mat: 'rim', shell: g(w.rim) }, { mat: 'barrel', shell: g(w.barrel) }, { mat: 'disc', shell: g(w.disc) }, { mat: 'hat', shell: g(w.hat) }, { mat: 'nuts', shell: g(w.nuts) }]), caliper: pack([{ mat: 'caliper', shell: g(w.caliper) }]), blur: pack([{ mat: 'rim', shell: g(w.blur) }]), tyreLo: pack([{ mat: 'x', shell: g(l.tyre) }], true), metalLo: pack([{ mat: 'rim', shell: g(l.rim) }, { mat: 'barrel', shell: g(l.barrel) }, { mat: 'hat', shell: g(l.hat) }]) }); return [set(flipX), set(x => x)]; });
  return { cabin, kind, lods, shadow, wheels, panels: [...new Set(hi.parts.map(p => p.shell.id))], ms: Math.round(performance.now() - t0) };
}
