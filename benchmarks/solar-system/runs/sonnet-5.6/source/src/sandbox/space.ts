// Between what is drawn and what is true. The display scale enlarges bodies and
// compresses distances, so previews, brushes and clicks go through here.

import { type V3, add, sub, mul, len, dot, cross, norm, addScaled, lerp3, smoothstep, clamp, perpendicular } from '../core/math';
import { project, type Projection } from '../view/labels';
import { FOV_Y, type CameraRig } from '../view/camera';
import { focusRadius, type ScaleSystem } from '../view/scale';
import type { Body, World } from '../world/world';

export interface ScreenPoint {
  x: number;
  y: number;
  /** Depth along the view direction; not visible when negative. */
  z: number;
  ok: boolean;
}

interface Near {
  body: Body;
  /** Extra drawn distance that keeps points outside the enlarged disc, and how fast it fades. */
  excess: number;
  fade: number;
}

export class Space {
  private near: Near[] = [];
  private parents: Body[] = [];
  private focus: Body | null = null;
  private focusWeight = 0;
  /** Bodies being carried by the pointer: they must not bend the map the pointer uses. */
  readonly ignore = new Set<Body>();

  constructor(
    private rig: CameraRig,
    private scale: ScaleSystem,
    private world: () => World,
  ) {}

  get projection(): Projection {
    return { pos: this.rig.pos, forward: this.rig.forward, up: this.rig.up, fovY: FOV_Y, width: window.innerWidth, height: window.innerHeight };
  }

  /** Call once per frame, after bodies have been placed. */
  prepare(): void {
    const bodies = this.world().bodies.filter((b) => !b.hidden && !this.ignore.has(b));
    this.parents = bodies.filter((b) => b.def.kind !== 'star' && b.def.kind !== 'asteroid' && b.def.kind !== 'comet' && b.mass > 1e22).sort((a, b) => b.mass - a.mass);
    this.focus = this.rig.focus();
    this.focusWeight = 0;
    const f = this.focus;
    if (f && f.alive) {
      const d = len(sub(f.dpos, this.rig.pos));
      const R = focusRadius(f);
      this.focusWeight = 1 - smoothstep(Math.log(60 * R), Math.log(600 * R), Math.log(Math.max(d, 1)));
    }
    this.near = [];
    for (const body of bodies) {
      const R = body.radius;
      const out = perpendicular([0, 0, 1]);
      const at = (d: number) => len(sub(this.general(addScaled(body.pos, out, d)), body.dpos));
      const g1 = at(1.5 * R);
      const excess = Math.max(0, body.drawn * 1.5 - g1);
      const slope = Math.max((at(3 * R) - g1) / (1.5 * R), 0.02);
      this.near.push({ body, excess, fade: Math.max((2.5 * excess) / slope, R) });
    }
  }

  /** The mapping without the near-field correction of individual bodies. */
  private general(p: V3): V3 {
    let out = this.scale.mapPoint(p);
    for (const parent of this.parents) {
      const reach = 5.5 * Math.cbrt(parent.mass);
      const rel = sub(p, parent.pos);
      const d = len(rel);
      if (d >= 2 * reach) continue;
      const w = 1 - smoothstep(reach, 2 * reach, d);
      out = lerp3(out, this.scale.mapAround(parent, rel), w);
    }
    const f = this.focus;
    if (f && this.focusWeight > 0) {
      const sep = len(sub(p, f.pos));
      const R = focusRadius(f);
      const w = this.focusWeight * (1 - smoothstep(300 * R, 600 * R, sep));
      if (w > 0) out = lerp3(out, add(f.dpos, sub(p, f.pos)), w);
    }
    return out;
  }

  /** Where a physical point is drawn. */
  toDisplay(p: V3): V3 {
    const g = this.general(p);
    let best: Near | null = null;
    let closest = 80;
    for (const n of this.near) {
      const dx = p[0] - n.body.pos[0], dy = p[1] - n.body.pos[1], dz = p[2] - n.body.pos[2];
      const q = Math.sqrt(dx * dx + dy * dy + dz * dz) / n.body.radius;
      if (q < closest) {
        closest = q;
        best = n;
      }
    }
    if (!best) return g;
    const b = best.body;
    const rel = sub(p, b.pos);
    const d = len(rel);
    if (d < 1) return b.dpos;
    const gd = sub(g, b.dpos);
    const gl = len(gd);
    const R = b.radius;
    const drawn = d <= 1.5 * R ? Math.max(gl, b.factor * d) : gl + best.excess * Math.exp(-(d - 1.5 * R) / best.fade);
    const own = mul(rel, 1 / d);
    const dir = gl > 0 ? norm(lerp3(own, mul(gd, 1 / gl), smoothstep(2 * R, 20 * R, d))) : own;
    return addScaled(b.dpos, dir, drawn);
  }

  /** Screen position of a point already in display space. */
  screenOfDisplay(d: V3): ScreenPoint {
    const p = this.projection;
    const f = norm(p.forward);
    const right = norm(cross(f, p.up));
    const up = cross(right, f);
    const rel = sub(d, p.pos);
    const z = dot(rel, f);
    const k = p.height / 2 / Math.tan(p.fovY / 2);
    if (z <= 0) return { x: -1e5, y: -1e5, z, ok: false };
    return { x: p.width / 2 + (dot(rel, right) / z) * k, y: p.height / 2 - (dot(rel, up) / z) * k, z, ok: true };
  }

  screen(p: V3): ScreenPoint {
    return this.screenOfDisplay(this.toDisplay(p));
  }

  /** Screen position and radius of a body's disc. */
  disc(b: Body): { x: number; y: number; r: number; visible: boolean } {
    return project(this.projection, b);
  }

  /** View ray through a screen pixel, in display space. */
  ray(x: number, y: number): { origin: V3; dir: V3 } {
    const p = this.projection;
    const f = norm(p.forward);
    const right = norm(cross(f, p.up));
    const up = cross(right, f);
    const k = Math.tan(p.fovY / 2) / (p.height / 2);
    const dir = norm(add(f, add(mul(right, (x - p.width / 2) * k), mul(up, -(y - p.height / 2) * k))));
    return { origin: p.pos, dir };
  }

  /** Camera axes in world directions. */
  axes(): { forward: V3; right: V3; up: V3 } {
    const f = norm(this.rig.forward);
    const right = norm(cross(f, this.rig.up));
    return { forward: f, right, up: cross(right, f) };
  }

  /** Screen radius a body of this true radius would have if it stood at `p`. */
  pixelsFor(p: V3, radius: number, star = false): number {
    const d = Math.max(len(sub(this.toDisplay(p), this.rig.pos)), 1);
    return this.scale.estimate(radius, d, star) / d / this.pixelAngle;
  }

  /** Radians per screen pixel. */
  get pixelAngle(): number {
    return (2 * Math.tan(FOV_Y / 2)) / Math.max(window.innerHeight, 1);
  }

  /** The point of a body's drawn surface under a pixel, in true space. */
  onBody(b: Body, x: number, y: number, slack = 0): { point: V3; dir: V3 } | null {
    const { origin, dir } = this.ray(x, y);
    const oc = sub(b.dpos, origin);
    const t = dot(oc, dir);
    if (t <= 0) return null;
    const miss2 = dot(oc, oc) - t * t;
    const R = b.drawn;
    const reach = R + slack * this.pixelAngle * t;
    if (miss2 > reach * reach) return null;
    const hit = addScaled(origin, dir, t - Math.sqrt(Math.max(0, R * R - miss2)));
    const out = norm(sub(hit, b.dpos));
    return { point: addScaled(b.pos, out, b.radius), dir: out };
  }

  /** The nearest body surface under a pixel. */
  surface(x: number, y: number, accept: (b: Body) => boolean = () => true): { body: Body; point: V3; dir: V3 } | null {
    let best: { body: Body; point: V3; dir: V3 } | null = null;
    let near = Infinity;
    for (const b of this.world().bodies) {
      if (b.hidden || this.ignore.has(b) || !accept(b)) continue;
      const hit = this.onBody(b, x, y, 6);
      if (!hit) continue;
      const d = len(sub(b.dpos, this.rig.pos)) - b.drawn;
      if (d < near) {
        near = d;
        best = { body: b, ...hit };
      }
    }
    return best;
  }

  /**
   * The true point on the plane through `origin` with normal `normal` that is
   * drawn under a pixel. Solved numerically, since the mapping is not linear.
   */
  onPlane(x: number, y: number, origin: V3, normal: V3, guess: V3 = origin): V3 {
    let n = norm(normal);
    // a plane seen edge on cannot be pointed at: face the camera instead
    if (Math.abs(dot(n, norm(this.rig.forward))) < 0.2) n = norm(this.rig.forward);
    const a = perpendicular(n);
    const b = cross(n, a);
    let s = dot(sub(guess, origin), a), t = dot(sub(guess, origin), b);
    const at = (u: number, v: number) => add(origin, add(mul(a, u), mul(b, v)));
    const miss = (u: number, v: number): [number, number] => {
      const sc = this.screen(at(u, v));
      return sc.ok ? [sc.x - x, sc.y - y] : [1e5, 1e5];
    };
    let f = miss(s, t);
    let err = Math.hypot(f[0], f[1]);
    for (let i = 0; i < 40 && err > 0.4; i++) {
      const size = Math.max(Math.hypot(s, t), len(sub(this.rig.pos, this.toDisplay(at(s, t)))) * 0.05, 1e4);
      const h = size * 1e-4;
      const fs = miss(s + h, t), ft = miss(s, t + h);
      const j00 = (fs[0] - f[0]) / h, j01 = (ft[0] - f[0]) / h, j10 = (fs[1] - f[1]) / h, j11 = (ft[1] - f[1]) / h;
      const det = j00 * j11 - j01 * j10;
      let du: number, dv: number;
      if (Math.abs(det) < 1e-30) {
        du = -(j00 * f[0] + j10 * f[1]) * size * size;
        dv = -(j01 * f[0] + j11 * f[1]) * size * size;
      } else {
        du = (-f[0] * j11 + f[1] * j01) / det;
        dv = (-f[1] * j00 + f[0] * j10) / det;
      }
      const step = Math.hypot(du, dv);
      const limit = size * 1.5;
      if (step > limit) {
        du *= limit / step;
        dv *= limit / step;
      }
      let k = 1;
      let next = miss(s + du, t + dv);
      while (Math.hypot(next[0], next[1]) > err && k > 1 / 64) {
        k /= 2;
        next = miss(s + du * k, t + dv * k);
      }
      if (Math.hypot(next[0], next[1]) >= err) break;
      s += du * k;
      t += dv * k;
      f = next;
      err = Math.hypot(f[0], f[1]);
    }
    return at(s, t);
  }

  /** Screen-space circle around a surface point, drawn on the sphere (brush outline). */
  surfaceCircle(b: Body, dir: V3, radius: number, steps = 40): [number, number][] {
    const out: [number, number][] = [];
    const a = perpendicular(dir);
    const c = cross(dir, a);
    const angle = clamp(radius / b.radius, 0.01, 1.5);
    for (let i = 0; i <= steps; i++) {
      const w = (i / steps) * 2 * Math.PI;
      const tangent = add(mul(a, Math.cos(w)), mul(c, Math.sin(w)));
      const n = add(mul(dir, Math.cos(angle)), mul(tangent, Math.sin(angle)));
      // only the part facing the camera is shown
      const p = addScaled(b.dpos, n, b.drawn * 1.01);
      if (dot(n, sub(this.rig.pos, p)) < 0) {
        out.push([NaN, NaN]);
        continue;
      }
      const s = this.screenOfDisplay(p);
      out.push([s.x, s.y]);
    }
    return out;
  }
}
