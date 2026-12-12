// Screen-space picking. Bodies far smaller than a pixel are still selectable through a pointer
// tolerance; when several candidates are equally plausible the caller shows a chooser instead of guessing.
import { v3 } from '../core/units.js';

const p = { x: 0, y: 0, z: 0 };

/**
 * @returns {{ best: string|null, candidates: {id:string, d:number, inside:boolean}[], ambiguous: boolean }}
 */
export function pickAt(engine, x, y, tolerance = 12) {
  const hits = [];
  const ray = engine.rayThrough(x, y);
  for (const v of engine.viewList) {
    if (!engine.isShown(v.def)) continue;
    engine.project(v.state.pos, p);
    if (p.z <= 0) continue;
    const d = Math.hypot(p.x - x, p.y - y), r = v.pixelRadius;
    let inside = d <= r;
    if (!inside && v.ring && v.ring.visible && !v.ringDef.faint) {       // a click on bright rings selects the planet
      const s = v.state, n = s.ay, denom = v3.dot(ray, n);
      if (Math.abs(denom) > 1e-6) {
        const rel = v3.sub(s.pos, engine.rig.pos), t = v3.dot(rel, n) / denom;
        if (t > 0) {
          const hit = v3.addScaled(v3.scale(rel, -1), ray, t), rr = v3.len(hit) / s.radius;
          if (rr >= v.ringDef.inner && rr <= v.ringDef.outer) inside = true;
        }
      }
    }
    if (inside || d <= tolerance) hits.push({ id: v.id, d, r, depth: v.distance, inside });
  }
  if (!hits.length) return { best: null, candidates: [], ambiguous: false };
  const solid = hits.filter((h) => h.inside).sort((a, b) => a.depth - b.depth)[0];
  let pool = hits;
  if (solid) pool = hits.filter((h) => h === solid || (h.depth < solid.depth && !h.inside));   // nothing behind a disc is pickable
  pool.sort((a, b) => (a.inside === b.inside ? a.d - b.d : (a.inside ? 1 : -1)));             // small nearby targets first
  let best = pool[0];
  if (solid && !best.inside && best.d > tolerance * 0.6) best = solid;
  const near = pool.filter((h) => !h.inside);
  const ambiguous = !best.inside && near.length > 1 && near[1].d - near[0].d < Math.max(5, tolerance * 0.45);
  const order = [best, ...pool.filter((h) => h !== best)];
  return { best: best.id, candidates: order.slice(0, 7).map((h) => ({ id: h.id, d: h.d, inside: h.inside })), ambiguous };
}
