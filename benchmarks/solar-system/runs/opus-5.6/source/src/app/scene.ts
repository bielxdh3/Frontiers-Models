// Turns the world, as seen through the scale map and the camera, into things to draw.
import type { Glare, DrawBody, LightDef } from '../render/renderer.ts';
import { AU } from '../sim/catalog.ts';
import { Mat } from '../sim/materials.ts';
import { type V3, add, clamp, cross, dist, dot, len, lerp, mad, mul, norm, sat, smooth, sub } from '../math.ts';
import { looksOf } from './looks.ts';
import type { ScaleMap } from './scale.ts';
import type { Body, World } from './world.ts';

export const STAR_RADIANCE = 34;

export function starColor(T: number): V3 { // T in 1000 K, relative to the Sun's own light as white
  const t = clamp(T, 2.4, 30), x = Math.log(t / 5.77);
  return x < 0 ? [1, Math.exp(0.62 * x), Math.exp(1.55 * x)] : [Math.exp(-0.42 * x), Math.exp(-0.18 * x), 1.02];
}

export interface Assembled { bodies: DrawBody[]; owner: Body[]; glares: Glare[]; lit: number }

export class SceneBuilder {
  /** strength of the soft neutral light used when no star exists, eased */
  neutral = 0;
  exposure = 1;
  private meter = 1;
  /** half the height of the picture at unit distance */
  half = 0.344;
  /** brightness of glowing matter on each body, set by the sandbox */
  glow = new Map<Body, number>();
  /** clouds of glowing gas that belong to no body: where, how large, how bright */
  embers: { c: V3; R: number; L: number }[] = [];

  constructor(private world: () => World, private scale: ScaleMap) {}

  build(cam: V3, basis: { right: V3; up: V3; fwd: V3 }, px: number, simStep: number, dt: number): Assembled {
    const w = this.world(), out: DrawBody[] = [], owner: Body[] = [], glares: Glare[] = [];
    const stars = w.bodies.filter((b) => b.kind === 'star' && b.presence > 0.01);
    this.neutral = lerp(this.neutral, stars.some((s) => !s.leaving) ? 0 : 1, 1 - Math.exp(-dt * 1.6));
    const at = (b: Body) => this.scale.drawn.get(b)!;
    for (const b of w.bodies) {
      const d = at(b); if (!d || b.presence <= 0.001) continue;
      const L = looksOf(b), center = sub(d.x, cam), D = len(center), R = d.R * smooth(0, 1, b.presence);
      const lights: LightDef[] = [];
      for (const s of stars) {
        if (s === b || !at(s)) continue;
        const ds = at(s), to = sub(ds.x, d.x), true_ = dist(s.pos, b.pos), flux = (s.lum * s.presence) / Math.max(1e-9, (true_ / AU) ** 2);
        const c = starColor(s.starTemp); lights.push({ dir: norm(mad(norm(to), norm(center), -0.62 * this.scale.w)), /* in the wide view the light leans a little towards the viewer, so near planets are not all night */ ang: Math.min(0.12, s.radius / true_), color: mul(c, flux) });
      }
      lights.sort((a, c) => c.color[0] + c.color[1] + c.color[2] - a.color[0] - a.color[1] - a.color[2]); lights.length = Math.min(lights.length, 2);
      if (lights.length) { // exposure follows the subject, so the brightest star always counts as full light until it is truly remote
        const m = Math.max(...lights[0].color), k = (1 / m) * smooth(0, 3e-5, m); for (const l of lights) l.color = mul(l.color, k * (1 - this.neutral));
      }
      if (this.neutral > 0.01) lights.unshift({ dir: norm(add(add(mul(basis.right, -0.62), mul(basis.up, 0.5)), mul(basis.fwd, -0.72))), ang: 0.16, color: mul([0.92, 0.95, 1.0], 0.78 * this.neutral) });
      if (b.kind === 'blackhole') { out.push({ type: 'planet', textures: 'none', center, R: 1e-9, q: b.q, look: 0, material: 0, flag: 0, lights: [], occluders: [], polar: 1, relief: 0, blur: 0, lump: 0, air: 0, airScale: 1, night: 0, tint: [0, 0, 0, 0], temperature: 0, frost: 0, heat: 0, px: 0, hidden: true, sunlit: 1 }); owner.push(b); continue; }
      if (b.kind === 'star') {
        const c = starColor(b.starTemp);
        out.push({ type: 'star', textures: 'none', center, R, q: b.q, look: 0, material: 0, flag: 0, lights: [], occluders: [], polar: b.polar, relief: 0, blur: 0, lump: 0, air: 0, airScale: 1, night: 0, tint: [c[0], c[1], c[2], b.seed], temperature: STAR_RADIANCE * (1 - 0.86 * this.scale.w), frost: 0, heat: 0, px: R / D / px, sunlit: 1 });
        owner.push(b);
        const vis = this.starVisible(b, cam), core = Math.max(R / D, px * 1.6);
        glares.push({ center, color: mul(c, STAR_RADIANCE * 0.15 * (1 - 0.80 * this.scale.w) * vis * b.presence), core: core * 1.15, reach: Math.min(1.1, core * 26 + 0.12) });
        continue;
      }
      const occ: { rel: V3; r: number }[] = [];
      let bounce: DrawBody['bounce'], bb = 0.0006, sunlit = 1;
      for (const o of w.bodies) {
        if (o === b || o.presence < 0.5 || o.kind === 'star' || o.kind === 'blackhole') continue;
        const dO = at(o); if (!dO) continue; const rel = sub(dO.x, d.x), l = len(rel);
        if (lights.length && l > 0) {
          const t = dot(rel, lights[0].dir), lat = len(mad(rel, lights[0].dir, -t)), reach = b.ring ? (b.ring.outer / b.radius) * d.R : d.R;
          if (this.scale.w < 0.2 && t > 0 && lat < reach + dO.R + t * lights[0].ang && dO.R > t * lights[0].ang * 0.04) occ.push({ rel: mul(rel, 1 / d.R), r: (dO.R / d.R) * (1 - smooth(0.05, 0.2, this.scale.w)) });
          if (t > 0 && this.scale.w < 0.2) sunlit = Math.min(sunlit, smooth(dO.R - d.R, dO.R + d.R, lat));
          const s = 0.45 * (dO.R / Math.max(l, dO.R + d.R)) ** 2 * (0.5 - 0.5 * dot(mul(rel, 1 / l), lights[0].dir)) * smooth(0.55, 0.95, l / (dO.R + d.R)); // how much of its lit side the neighbour shows
          if (s > bb) { bb = s; bounce = { dir: mul(rel, 1 / l), strength: s, color: bounceColor(o) }; }
        }
      }
      occ.sort((a, c) => c.r - a.r);
      out.push({
        type: 'planet', textures: L.tex, center, R, q: b.q, look: L.look, material: b.material ?? 0, flag: L.flag, lights, bounce, occluders: occ,
        ring: b.ring && b.ring.strength > 0 ? { normal: b.ring.normal, inner: b.ring.inner / b.radius, outer: b.ring.outer / b.radius, kind: b.ring.kind, strength: b.ring.strength, open: 0 } : undefined,
        polar: b.polar, relief: L.relief, blur: Math.min(2 * Math.PI, len(b.omega) * Math.abs(simStep)), lump: L.lump, air: L.air, airScale: L.airScale, night: L.night, tint: L.tint,
        temperature: b.material === Mat.Lava ? 1.7 : Math.max(b.heat, 0.2), frost: b.frost, heat: b.heat, px: R / D / px, hidden: b.matter !== null || b.rest !== null || R / D < px * 0.15, sunlit,
      });
      owner.push(b);
    }
    this.meterScene(out, owner, basis, cam, px, dt);
    return { bodies: out, owner, glares: glares.map((g) => ({ ...g, color: mul(g.color, this.exposure) })), lit: 0 };
  }

  /** Share of a star's disc not covered by nearer bodies, as seen from the camera. */
  private starVisible(s: Body, cam: V3): number {
    const d = this.scale.drawn.get(s)!, v = sub(d.x, cam), D = len(v), a = Math.asin(Math.min(1, d.R / D)), dir = mul(v, 1 / D); let vis = 1;
    for (const b of this.world().bodies) {
      if (b === s || b.presence < 0.5) continue; const q = this.scale.drawn.get(b); if (!q) continue; const u = sub(q.x, cam), l = len(u); if (l >= D) continue;
      const r = Math.asin(Math.min(1, q.R / l)), sep = Math.acos(clamp(dot(u, dir) / l, -1, 1)); vis *= 1 - Math.min(1, (r / a) ** 2) * (1 - smooth(r - a, r + a, sep));
    }
    return vis;
  }

  /** Metering like a photographer: only what is lit or shining counts, the black around it does not. */
  private meterScene(list: DrawBody[], owner: Body[], b: { right: V3; up: V3; fwd: V3 }, cam: V3, px: number, dt: number) {
    let sum = 0, sum2 = 0, cover = 0, fierce = false; const N = 13, half = this.half; void px;
    for (let j = 0; j < N; j++) for (let i = 0; i < N * 2 - 1; i++) {
      const x = (i / (N - 1) - 1) * 1.55, y = (j / (N - 1)) * 2 - 1, d = norm(add(add(b.fwd, mul(b.right, x * half)), mul(b.up, y * half))), wgt = 1 / (1 + 0.7 * (x * x + y * y));
      let best = Infinity, hit = -1, N0: V3 = [0, 0, 1];
      for (let k = 0; k < list.length; k++) { const B = list[k]; if (B.R / Math.max(len(B.center), 1e-9) < half * 0.05) continue; const t = dot(B.center, d), q = t * t - dot(B.center, B.center) + B.R * B.R; if (t > 0 && q > 0) { const h = t - Math.sqrt(q); if (h > 0 && h < best) { best = h; hit = k; N0 = norm(sub(mul(d, h), B.center)); } } }
      for (const B of list) if (B.ring && B.ring.strength > 0.1 && B.lights[0]) { // rings are bright too
        const n = B.ring.normal, dn = dot(d, n), t = Math.abs(dn) > 1e-5 ? dot(B.center, n) / dn : -1; if (t <= 0 || t >= best) continue; const r = len(sub(mul(d, t), B.center)) / B.R; if (r < B.ring.inner * 1.15 || r > B.ring.outer) continue;
        const mu0 = dot(B.lights[0].dir, n), same = mu0 * -dn > 0, a = Math.abs(mu0), Lr = same ? 0.55 * a / (a + Math.abs(dn) + 0.02) : 0.05; sum += Lr * wgt * 0.8; sum2 += Lr * Lr * wgt * 0.8; cover += wgt * 0.8; break;
      }
      for (const e of this.embers) { const t = dot(e.c, d), q = t * t - dot(e.c, e.c) + e.R * e.R; if (t > 0 && q > 0 && t - Math.sqrt(q) < best) { const w = wgt * 0.30; sum += e.L * w; sum2 += e.L * e.L * w; cover += w; } fierce = true; }
      if (hit < 0) continue;
      const B = list[hit]; let L = 0;
      if (B.type === 'star') L = STAR_RADIANCE * 0.70;
      else { const m = B.lights[0] ? sat(dot(N0, B.lights[0].dir) * 1.05 + 0.02) * Math.max(...B.lights[0].color) : 0; L = 0.42 * Math.pow(looksOf(owner[hit]).bright / 0.42, 0.75) * m + (B.night > 0 ? 0.022 : 0.010) + (owner[hit].heat > 0.9 || owner[hit].material === 4 ? 0.45 : 0) + (this.glow.get(owner[hit]) ?? 0); }
      sum += L * wgt; sum2 += L * L * wgt; cover += wgt;
    }
    const total = N * (N * 2 - 1) * 0.55, share = Math.max(sat(cover / total / 0.16), fierce ? 0.94 * sat(cover / total / 0.004) : 0); // next to the open fire of a star nobody opens the aperture
    const mean = cover > 0 ? 0.5 * (sum / cover + sum2 / Math.max(sum, 1e-9)) : 0.3; // average brightness of what is there, leaning towards the lit parts
    const goal = clamp(lerp(1.0, 0.345 / Math.max(mean, 1e-4), share), 0.010, 3.6);
    const rate = goal < this.exposure ? 2.6 : 1.1; this.meter = goal;
    this.exposure = Math.exp(lerp(Math.log(this.exposure), Math.log(goal), 1 - Math.exp(-dt * rate)));
  }
}

function bounceColor(b: Body): V3 {
  switch (b.id) { case 'earth': return [0.62, 0.78, 1.0]; case 'jupiter': return [1.0, 0.88, 0.74]; case 'saturn': return [1.0, 0.92, 0.74]; case 'mars': return [1.0, 0.66, 0.45]; case 'neptune': return [0.55, 0.75, 1.0]; case 'uranus': return [0.7, 0.95, 1.0]; default: return [0.95, 0.93, 0.9]; }
}
void cross;
