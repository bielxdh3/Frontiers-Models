// The settled interiors shipped with the build: one particle arrangement per
// composition and resolution, in units of the body's radius. Any mass and radius
// reuses the same arrangement, because the solver's calibration is self-similar.
//
// File layout (assets/templates.bin), per template: int16 xyz for every particle
// (scaled by 1/POS_SCALE), then one layer byte per particle, padded to 4 bytes.

import { COMPOSITIONS, MATERIALS, type CompositionName } from './compositions';
import type { Template } from './templates';

export const POS_SCALE = 24000;

export interface TemplateSpec {
  key: string;
  composition: CompositionName;
  count: number;
}

// Sizes are chosen so that particles of two colliding bodies weigh about the same.
const ladder = (composition: CompositionName, counts: number[]): TemplateSpec[] => counts.map((count) => ({ key: `${composition}-${count}`, composition, count }));

export const TEMPLATE_SPECS: TemplateSpec[] = [
  ...ladder('rocky', [28000, 16000, 9000, 5000, 3000, 1600]),
  ...ladder('dense', [9000, 4000, 1600]),
  ...ladder('silicate', [12000, 6000, 3000, 1600]),
  ...ladder('icy', [12000, 6000, 3000, 1600]),
  ...ladder('gas', [24000, 12000, 5000]),
  ...ladder('icegiant', [16000, 8000, 3000]),
  ...ladder('iron', [9000, 3000, 1600]),
  ...ladder('rock', [16000, 6000, 3000, 1600]),
  ...ladder('ice', [9000, 3000, 1600]),
  ...ladder('lava', [9000, 3000]),
];

/** The settled template of this composition with the particle count nearest to `count`. */
export function pickTemplate(library: Map<string, Template>, composition: CompositionName, count: number): [string, Template] {
  let best: [string, Template] | undefined;
  let score = Infinity;
  for (const [key, t] of library) {
    if (t.composition !== composition) continue;
    const s = Math.abs(Math.log(t.count / count));
    if (s < score) {
      score = s;
      best = [key, t];
    }
  }
  if (!best) throw new Error(`no template for ${composition}`);
  return best;
}

export interface TemplateMeta {
  key: string;
  composition: CompositionName;
  count: number;
  v0: number;
  b0: [number, number];
  rho0: [number, number];
  spacing: number;
  offset: number;
}

export async function loadTemplates(): Promise<Map<string, Template>> {
  const [meta, bin] = await Promise.all([
    fetch('assets/templates.json').then((r) => r.json() as Promise<TemplateMeta[]>),
    fetch('assets/templates.bin').then((r) => r.arrayBuffer()),
  ]);
  const out = new Map<string, Template>();
  for (const m of meta) {
    const q = new Int16Array(bin, m.offset, m.count * 3);
    const pos = new Float32Array(m.count * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] / POS_SCALE;
    const layer = new Uint8Array(bin.slice(m.offset + m.count * 6, m.offset + m.count * 7));
    const c = COMPOSITIONS[m.composition];
    out.set(m.key, {
      composition: m.composition,
      count: m.count,
      pos,
      layer,
      v0: m.v0,
      b0: m.b0,
      rho0: m.rho0,
      materials: [MATERIALS[c.core], MATERIALS[c.mantle]],
      spacing: m.spacing,
    });
  }
  return out;
}
