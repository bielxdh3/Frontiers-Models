// Orbit lines, computed from the present motion of every body, so they follow whatever happens to it.
import type { Line } from '../render/renderer.ts';
import { AU } from '../sim/catalog.ts';
import { type V3, add, dist, len, lerp, mul, smooth, sub } from '../math.ts';
import type { ScaleMap } from './scale.ts';
import { type Body, type World, orbitAbout, orbitPoint } from './world.ts';

const N = 220;
export function orbitLines(world: World, scale: ScaleMap, cam: V3, gravity: number, focus: Body | null): Line[] {
  const out: Line[] = [];
  for (const b of world.bodies) {
    if (b.kind === 'star' || !b.alive || b.presence < 0.05 || b.matter !== null) continue;
    const host = world.hostOf(b); if (!host) continue;
    const o = orbitAbout(b, host, gravity), db = scale.drawn.get(b), dh = scale.drawn.get(host); if (!o || !db || !dh) continue;
    const planet = host.kind === 'star', size = dist(db.x, dh.x), dc = dist(cam, dh.x), db_ = dist(cam, db.x);
    // seen in the overview or from outside a moon system; gone when we stand next to the body it belongs to
    let a = planet ? smooth(0.01, 0.30, scale.w * scale.mode + (1 - scale.mode) * smooth(Math.log(3e4), Math.log(1e6), Math.log(scale.s))) : smooth(0.7, 1.6, dc / Math.max(size, 1e-6)) * smooth(90, 16, dc / Math.max(size, 1e-6));
    a *= smooth(7, 30, db_ / db.R) * b.presence; if (b.kind === 'asteroid') a *= focus === b ? 1 : 0.35 * (1 - 0.8 * scale.w); if (b.kind === 'comet') a *= 0.6; if (!planet && scale.w > 0.6) a *= 0.8;
    if (a < 0.01) continue;
    const bound = o.e < 1 && o.a > 0, pts = new Float32Array((N + 1) * 4), hosts = [host], from = o.nu;
    const lim = bound ? Math.PI : Math.acos(Math.max(-1, -1 / Math.max(o.e, 1.0001))) * 0.985;
    // sampled evenly in eccentric anomaly, starting at the body and running back along where it came from
    const E0 = 2 * Math.atan(Math.sqrt(Math.max(0, (1 - o.e) / (1 + o.e))) * Math.tan(from / 2));
    let fix: V3 | null = null;
    for (let i = 0; i <= N; i++) {
      let nu: number;
      if (bound) { const E = E0 - (2 * Math.PI * i) / N; nu = 2 * Math.atan2(Math.sqrt(1 + o.e) * Math.sin(E / 2), Math.sqrt(1 - o.e) * Math.cos(E / 2)); }
      else nu = lerp(lim, -lim, i / N);
      const P = orbitPoint(o, host.pos, nu); let x = len(sub(P, host.pos)) < 200 * AU ? scale.point(P, world.origin, hosts, b.radius, db.R) : null;
      if (!x) { pts.set([1e30, 0, 0, 0], i * 4); continue; }
      if (bound && i === 0) fix = sub(db.x, x); // absorb any small nudge the body got from other neighbours
      if (fix) { const t = i / N, k = Math.max(0, 1 - Math.min(t, 1 - t) * 6); x = add(x, mul(fix, k * k)); }
      const t = i / N, trail = bound ? 0.20 + 0.80 * Math.pow(1 - t, 2.2) : 0.6;
      pts[i * 4] = x[0] - cam[0]; pts[i * 4 + 1] = x[1] - cam[1]; pts[i * 4 + 2] = x[2] - cam[2]; pts[i * 4 + 3] = trail * (bound ? 1 : smooth(0, 0.12, Math.min(t, 1 - t)));
    }
    const lit = focus === b ? 1.5 : 1, c = 0.105 * a * lit;
    out.push({ points: pts, color: [c, c * 0.90, c * 0.72, 1], width: 1.15, dash: 0 });
  }
  return out;
}
