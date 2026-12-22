// What makes some bodies worth the trip: plumes on Io, jets on Enceladus, a comet's tails, ring ice, arcs on the Sun.
import type { Arc, DrawBody } from '../render/renderer.ts';
import { ICE_CELL, type Extras, type PlumeDef } from '../render/extras.ts';
import { AU } from '../sim/catalog.ts';
import { DEG, type V3, add, clamp, cross, dist, dot, len, mad, mul, norm, perp, qAxis, qConj, qRot, sat, smooth, sub } from '../math.ts';
import { STAR_RADIANCE } from './scene.ts';
import type { ScaleMap } from './scale.ts';
import type { Body, World } from './world.ts';

const at = (lonE: number, lat: number): V3 => [Math.cos(lat * DEG) * Math.cos(lonE * DEG), Math.cos(lat * DEG) * Math.sin(lonE * DEG), Math.sin(lat * DEG)];
/** Plumes seen by Voyager, Galileo and New Horizons: west longitude, latitude, height in km. */
const IO: { name: string; dir: V3; h: number; dust: number }[] = ([['Pele', 255, -19, 330, 1], ['Tvashtar', 122, 62, 380, 1], ['Loki', 303, 18, 200, 0.8], ['Surt', 336, 45, 290, 0.8], ['Thor', 133, 39, 300, 0.8], ['Prometheus', 154, -2, 100, 1], ['Volund', 184, 25, 100, 0.8], ['Amirani', 115, 24, 95, 0.8], ['Marduk', 208, -27, 120, 0.9], ['Masubi', 55, -44, 110, 0.9], ['Ra', 325, -8, 105, 0.8], ['Kanehekili', 34, -18, 90, 0.7], ['Zal', 74, 40, 90, 0.6], ['Dazhbog', 302, 55, 300, 0.7]] as [string, number, number, number, number][]).map(([name, w, lat, h, dust]) => ({ name, dir: at(-w, lat), h: h / 1821.6, dust }));

/** Vents along the four "tiger stripes" at the south pole of Enceladus. */
const ENCELADUS: { dir: V3; axis: V3; h: number; w: number; s: number; b: number }[] = (() => {
  const out: { dir: V3; axis: V3; h: number; w: number; s: number; b: number }[] = []; let k = 7; const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) {
    const x = (s - 1.5) * 0.135, y = ((i + 0.5) / 7 - 0.5) * 0.52 + (r() - 0.5) * 0.05, d = norm([x + (r() - 0.5) * 0.02 + 0.05 * Math.sin(y * 7 + s), y, -1]);
    out.push({ dir: d, axis: norm(add(d, [(r() - 0.5) * 0.34, (r() - 0.5) * 0.34, 0])), h: 0.55 + 0.85 * r() * r(), w: 0.007 + 0.009 * r(), s: r() * 40, b: 0.22 + 1.25 * r() ** 3 });
  }
  return out;
})();

export class Places {
  arcs: Arc[] = [];
  /** 0..1: how far the ring sheet has opened into single pieces of ice */
  open = 0; ringBody: Body | null = null;
  private loops: { foot: V3; plane: V3; seed: number; h: number; w: number; b: number }[] = [];
  constructor(private ex: Extras, private scale: ScaleMap) {
    let k = 11; const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
    for (let i = 0; i < 22; i++) { const lon = r() * 360, lat = (i & 1 ? 1 : -1) * (8 + 24 * r()), big = r() ** 2; this.loops.push({ foot: at(lon, lat), plane: norm([r() - 0.5, r() - 0.5, r() - 0.5]), seed: r() * 50, h: 0.026 + 0.070 * big, w: 0.0018 + 0.0030 * big, b: 0.5 + r() }); }
  }

  /** The Io plume a camera direction would show standing on the lit limb, if any; used to compose the arrival. */
  static bestIo(b: Body, sun: V3, dir: V3, up: V3): number {
    let best = 0;
    for (const p of IO) { if (p.h < 0.1) continue; const n = qRot(b.q, p.dir), c = dot(n, dir), s = dot(n, sun), lat = Math.abs(dot(n, up)); best = Math.max(best, p.h * 4 * Math.exp(-(((c + 0.05) / 0.10) ** 2)) * smooth(-0.35, 0.05, s) * (1 - 0.45 * lat)); }
    return best;
  }

  update(world: World, cam: V3, px: number, bodies: DrawBody[], owner: Body[], fwd: V3, exploring: number) {
    const ex = this.ex, S = this.scale; ex.plumes = []; ex.ribbons = []; ex.comas = []; ex.belt = null; ex.ice = null; this.arcs = []; let nearRing: Body | null = null, open = 0;
    const sun = world.bodies.filter((b) => b.kind === 'star' && b.alive).sort((a, b) => b.lum - a.lum)[0];
    for (let i = 0; i < owner.length; i++) {
      const b = owner[i], D = bodies[i], d = S.drawn.get(b); if (!d || b.matter !== null) continue;
      const size = D.R / Math.max(len(D.center), 1e-9) / px, light = D.lights[0]?.dir ?? ([0, 0, 1] as V3), lit = D.lights.length ? Math.max(...D.lights[0].color) * D.sunlit : 0, natural = b.material === null && b.heat < 0.6 && b.frost < 0.5 && b.rest === null;
      if (b.kind === 'star' && size > 60) for (const l of this.loops) this.arcs.push({ foot: l.foot, body: i, plane: l.plane, seed: l.seed, height: l.h, width: l.w, bright: STAR_RADIANCE * 0.42 * l.b * smooth(60, 240, size) });
      if (b.id === 'io' && natural && size > 24) for (const p of IO) {
        const n = qRot(b.q, p.dir); if (dot(n, norm(D.center)) < -0.75) continue;
        ex.plumes.push(this.plume(D, n, n, p.h * D.R * 1.02, 0, light, false, mul([0.56, 0.70, 1.0], 0.30 * p.dust * lit * smooth(24, 70, size)), p.h * 97 + p.dust * 13));
      }
      if (b.id === 'enceladus' && natural && size > 24) {
        const s = lit * smooth(24, 70, size), pole = qRot(b.q, [0, 0, -1]);
        for (const j of ENCELADUS) ex.plumes.push(this.plume(D, qRot(b.q, j.dir), qRot(b.q, j.axis), j.h * D.R, j.w, light, true, mul([0.86, 0.94, 1.0], 0.92 * j.b * s), j.s));
        for (let k = 0; k < 3; k++) ex.plumes.push(this.plume(D, pole, norm(add(pole, mul(qRot(b.q, [Math.cos(k * 2.1), Math.sin(k * 2.1), 0]), 0.13))), D.R * 1.5, 0.11, light, true, mul([0.80, 0.90, 1.0], 0.060 * s), k * 9 + 3)); // the haze all jets feed together
      }
      if (b.kind === 'comet' && sun) this.comet(b, sun, d.x, d.R, D.center, world, cam, exploring);
      if (b.ring && b.ring.strength > 0.05 && S.w < 0.02) { // among the ring's own ice
        const c = D.center, n = b.ring.normal, h = -dot(c, n), flat = mad(mul(c, -1), n, -h), r = len(flat);
        const inside = smooth(b.ring.inner - 1, b.ring.inner + 0.5, r) * smooth(b.ring.outer + 1, b.ring.outer - 0.2, r), o = smooth(3.0, 0.75, Math.abs(h)) * inside;
        if (o > 0.001 && o > open) {
          open = o; nearRing = b; const seed: V3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = norm(cross(seed, n)), y = cross(n, x);
          ex.ice = { center: c, R: D.R, normal: n, light, ix: dot(flat, x) / ICE_CELL, iy: dot(flat, y) / ICE_CELL, height: h, strength: Math.min(1, b.ring.strength) * smooth(0, 0.5, o), inner: b.ring.inner / b.radius, outer: b.ring.outer / b.radius, kind: b.ring.kind };
        }
      }
    }
    this.open = open; this.ringBody = nearRing;
    if (sun && sun.id === 'sun' && !world.beltGone) ex.belt = { cam, w: S.w, host: sub(sun.pos, world.origin), time: world.time, bright: 0.115 * (0.30 + 0.70 * exploring) * smooth(0.0, 0.4, Math.max(S.w, 1 - exploring)) + 0.03 };
    void fwd;
  }
  private plume(D: DrawBody, n: V3, axis: V3, height: number, width: number, light: V3, jet: boolean, color: V3, seed: number): PlumeDef { return { base: mad(D.center, n, D.R * 0.998), height, axis, width, planet: D.center, R: D.R, light, jet, color, seed }; }

  /** Coma and two tails: dust that lags behind on its own orbits, and gas blown straight away from the star. */
  private comet(b: Body, sun: Body, x: V3, R: number, center: V3, world: World, cam: V3, exploring: number) {
    const r = dist(b.pos, sun.pos) / AU, act = smooth(4.2, 1.2, r) * b.presence * clamp(sun.lum, 0, 3), D = len(center); if (act < 0.01) return;
    const away = norm(sub(b.pos, sun.pos)), v = sub(b.vel, sun.vel), vt = mad(v, away, -dot(v, away)), lag = len(vt) > 0 ? mul(norm(vt), -1) : perp(away);
    const S = this.scale, wide = 1 + 2.6 * S.w, full = 0.16 * AU * Math.pow(clamp(1.4 / r, 0.3, 1.8), 1.2) * wide, base = S.base(b.pos, world.origin), shift = sub(x, base);
    // both tails look alike at every distance, so they are sampled over a length that follows the camera
    const L = Math.min(full, Math.max(D * 5, R * 40)), near = smooth(full * 0.5, full * 0.01, D), N = 56, k0 = R * 0.9;
    const put = (p: V3): V3 => sub(add(S.base(add(b.pos, p), world.origin), shift), cam);
    const strip = (lead: number, bend: number, w0: number, spread: number, reach: number): Float32Array => {
      const f = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), s = L * u * u * reach, q = s / full, side = (0.10 + 0.55 * Math.sqrt(Math.min(1, q))) * s * bend;
        f.set([...put(add(mul(away, s * lead), mul(lag, side))), k0 * w0 + spread * (s + 0.30 * Math.sqrt(s * L * 0.05))], i * 4);
      }
      return f;
    };
    const g = act * (0.32 + 0.68 * (1 - near)), dim = 0.55 + 0.45 * exploring, add_ = (points: Float32Array, c: V3, k: number, seed: number, streak: number) => { if (k * g * dim > 0.002) this.ex.ribbons.push({ points, color: mul(c, k * g * dim), seed, streak }); };
    add_(strip(1, 1.0, 1.5, 0.085, 1), [1.0, 0.89, 0.72], 0.34, 3.1, 0.45); add_(strip(0.94, 1.7, 1.7, 0.125, 0.8), [1.0, 0.86, 0.67], 0.15, 8.7, 0.6); add_(strip(1, 0.55, 1.2, 0.045, 0.6), [1.0, 0.93, 0.80], 0.30, 6.2, 0.3);
    add_(strip(1, -0.10, 0.8, 0.016, 1.35), [0.34, 0.60, 1.0], 0.34, 5.3, 0.85); add_(strip(1, -0.02, 1.2, 0.045, 1.25), [0.28, 0.52, 1.0], 0.13, 1.9, 0.95);
    const coma = (rad: number, k: number, sharp: number, tint: V3) => { const f = k * act * smooth(rad * 0.75, rad * 1.5, D); if (f > 0.001) this.ex.comas.push({ center, radius: rad, color: mul(tint, f), sharp }); };
    coma(Math.min(0.05 * wide * full, D * 0.16), 0.55 * (1 - near) + 0.05, 9, [1.0, 0.98, 0.90]); coma(Math.min(0.14 * full, D * 0.40), 0.05 - 0.03 * near, 4, [0.78, 0.90, 0.86]); coma(R * 6, 0.035, 2.2, [1.0, 0.93, 0.84]);
  }
}
void qAxis; void qConj; void sat;
