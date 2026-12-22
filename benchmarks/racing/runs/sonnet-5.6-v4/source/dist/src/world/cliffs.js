// The rock face on the inland side of the cliff road, as a grid of points laid
// just in front of the carved terrain. DOM-free: the renderer builds the mesh
// from it, and the vegetation pass plants shrubs on its ledges.
import { saturate } from '../core/math.js';
import { createNoise2D } from '../core/rng.js';

export const CLIFF_ROWS = 18;
const FOOT = 3.6;   // metres beyond the asphalt where the face starts (behind the curb)

export function buildCliffs(world) {
  const { track, terrain } = world;
  const zone = track.zones.find((z) => z.id === 'Z2');
  const noise = createNoise2D(world.seed + '/cliffs');
  const length = track.deltaS(zone.s0, zone.s1);
  const runs = [];
  let run = null;
  for (let a = 0; a <= length; a += 1.3) {
    const s = track.wrapS(zone.s0 + a);
    const rise = terrain.rockRise[track.index(s)];
    if (rise < 0.9) { run = null; continue; }
    if (!run) runs.push((run = []));
    const f = track.at(s);
    const height = (d) => terrain.height(f.x + f.rx * d, f.z + f.rz * d);
    const top = f.halfW + 9.2;
    const yBase = f.y - 0.45, yTop = Math.max(f.y + 0.6, height(top) + 0.35);
    const column = [];
    for (let r = 0; r < CLIFF_ROWS; r++) {
      const t = r / (CLIFF_ROWS - 1);
      const y = yBase + (yTop - yBase) * t;
      // where the carved slope reaches this height; the face stays in front of it
      let reach = f.halfW + FOOT;
      while (reach < top && height(reach) < y - 0.15) reach += 0.2;
      const lean = f.halfW + FOOT + t * 4.4;
      let d = Math.min(lean, Math.max(f.halfW + FOOT, reach - 0.35));
      // ledges, buttresses and gullies
      const u = a * 0.11, v = y * 0.55;
      // beds of rock that jut or recede as units, cut by vertical fissures
      const bed = Math.floor((y + noise(a * 0.04, 5.5) * 4) / 2.1);
      const ledge = noise(bed * 3.7 + 0.5, a * 0.07) - 0.5;
      const fissure = (1 - Math.abs(noise(a * 0.23 + y * 0.04, 9.1) * 2 - 1)) ** 5;
      const bulge = (noise(u, v) - 0.5) * 1.5 + (noise(u * 3.1 + 7, v * 1.7) - 0.5) * 0.8 + ledge * 1.6 - fissure * 1.1;
      d -= bulge * saturate(t * 5) * saturate((1 - t) * 4);
      d = Math.max(f.halfW + FOOT - 0.1, Math.min(d, reach - 0.2));
      const lip = r === CLIFF_ROWS - 1;
      if (lip) d = top;
      const yy = lip ? height(top) - 0.1 : y + (noise(u * 2, v * 2) - 0.5) * 0.45 * saturate(t * 6) * saturate((1 - t) * 4);
      column.push([f.x + f.rx * d, yy, f.z + f.rz * d]);
    }
    run.push({ s, a, column, rise });
  }
  return runs.filter((r) => r.length > 2);
}
