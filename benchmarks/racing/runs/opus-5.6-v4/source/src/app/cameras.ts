// Staged cameras: menu backdrop, grid intro, finish orbit and garage. Every pose is derived from the spline.
import { lerp, smooth, smoother } from '../core/math.ts';
import type { FreeCam, Game } from '../game.ts';

type V3 = [number, number, number];
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export class Cameras {
  G: Game; constructor(G: Game) { this.G = G; }
  /** World point at (s, t), h metres above the finished ground. */
  at(s: number, t: number, h: number): V3 { const W = this.G.world, p = W.track.point(s, t); return [p.x, Math.max(W.groundY(p.x, p.z), Math.abs(t) < p.f.hw ? p.y : -1e9) + h, p.z]; }
  private car(i = 0): V3 { const c = this.G.physics.cars[i]; return c ? [c.px, c.py, c.pz] : this.at(this.G.world.track.startS, 0, 1); }
  /** Slow travelling shots around the lap behind the menu; returns pose and how dark the cut is. */
  menu(time: number): { cam: FreeCam; dip: number } {
    const F = this.G.world.track.features, S = this.G.world.track.startS, br = (F.bridge.from + F.bridge.to) / 2, pz = (F.plaza.from + F.plaza.to) / 2, A = (s: number, t: number, h: number) => this.at(s, t, h); const L: { d: number; f: (u: number) => FreeCam }[] = [
      { d: 9, f: u => ({ pos: mix(A(S - 66, -15.5, 1.9), A(S - 34, -14.0, 2.5), u), look: mix(A(S + 6, 2, 2.2), A(S + 26, 0, 2.4), u), fov: 46 }) },
      { d: 9, f: u => ({ pos: mix(A(F.church - 62, 2.6, 2.0), A(F.church - 40, 1.4, 3.4), u), look: mix(A(F.church - 4, -8, 6.5), A(F.church - 2, -12, 8), u), fov: 48 }) },
      { d: 8, f: u => ({ pos: mix(A(br - 14, 46, 11), A(br + 6, 48, 13.5), u), look: mix(A(br, 0, -5.5), A(br + 4, 0, -4), u), fov: 50 }) },
      { d: 8, f: u => ({ pos: mix(A(F.overlook.to + 6, 2.4, 2.6), A(F.overlook.to + 26, 3.2, 3.6), u), look: mix(A(F.overlook.to + 60, 60, 16), A(F.overlook.to + 70, 70, 22), u), fov: 52 }) },
      { d: 9, f: u => ({ pos: mix(A(pz + 22, 12.5, 3.0), A(pz + 4, 13.5, 4.6), u), look: mix(A(pz - 6, -30, 6), A(pz - 8, -32, 7), u), fov: 52 }) },
      { d: 8, f: u => { const c = this.car(), h = this.G.physics.cars[0]?.heading ?? 0, a = h + 2.5 + u * 0.7; return { pos: [c[0] + Math.sin(a) * 9, c[1] + 2.4 + u, c[2] - Math.cos(a) * 9], look: [c[0], c[1] + 0.2, c[2]], fov: 44 }; } },
    ]; const total = L.reduce((a, b) => a + b.d, 0); let t = time % total, i = 0; while (t > L[i].d) t -= L[i++].d; const dip = 1 - smooth(0, 0.35, t) * smooth(0, 0.35, L[i].d - t); return { cam: L[i].f(t / L[i].d), dip: dip * 0.9 };
  }
  /** Five seconds over the grid that hand over to the chase camera. */
  intro(t: number, slot: number): FreeCam {
    const S = this.G.world.track.startS, back = 9.5 + slot * 8, A = (s: number, k: number, h: number) => this.at(S + s, k, h); if (t < 1.9) { const u = smoother(0, 1.9, t); return { pos: mix(A(3, -4.4, 0.62), A(-22, -4.9, 0.95), u), look: mix(A(-12, 0.8, 0.75), A(-37, 0.6, 0.7), u), fov: 44 }; }
    if (t < 3.5) { const u = smoother(1.9, 3.5, t); return { pos: mix(A(26, 9, 9.5), A(17, 3, 5.4), u), look: mix(A(-14, 0, 1), A(-20, 0, 0.8), u), fov: 50 }; } const c = this.G.physics.cars[this.G.player], h = c.heading, u = smoother(3.5, 5.2, t), a = h + Math.PI + lerp(-1.35, 0, u), r = lerp(4.6, 5.9, u); void back; return { pos: [c.px + Math.sin(a) * r, c.py - 0.47 + lerp(0.95, 2.32, u), c.pz - Math.cos(a) * r], look: [c.px + Math.sin(h) * lerp(0, 8, u), c.py + lerp(0.05, 0.62, u), c.pz - Math.cos(h) * lerp(0, 8, u)], fov: lerp(46, 60, u) };
  }
  finish(t: number): FreeCam { const c = this.G.physics.cars[this.G.player], a = c.heading + 0.55 + t * 0.16, r = 6.4, g = this.G.world, x = c.px + Math.sin(a) * r, z = c.pz - Math.cos(a) * r; return { pos: [x, Math.max(c.py + 0.75, g.groundY(x, z) + 0.6), z], look: [c.px, c.py + 0.15, c.pz], fov: 47 }; }
  /** Showcase spot on the belvedere; the car sits right of the menu column. */
  garageSpot() { const F = this.G.world.track.features.belvedere, s = lerp(F.from, F.to, 0.62); return { s, t: this.G.world.track.frame(s).hw + 9.2 }; }
  garage(time: number): FreeCam { const q = this.garageSpot(), c = this.at(q.s, q.t, 0), f = this.G.world.track.frame(q.s), a = Math.atan2(f.tx, -f.tz) + Math.PI * 0.86 + Math.sin(time * 0.13) * 0.05, r = 6.6, p: V3 = [c[0] + Math.sin(a) * r, c[1] + 1.32, c[2] - Math.cos(a) * r], rx = Math.cos(a), rz = Math.sin(a), sh = 1.55; return { pos: p, look: [c[0] + rx * sh, c[1] + 0.72, c[2] + rz * sh], fov: 42 }; }
}
