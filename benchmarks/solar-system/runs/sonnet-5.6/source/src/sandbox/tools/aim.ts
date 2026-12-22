// Turning a gesture on screen into a throw: which world is aimed at, where on it,
// how fast, and the path real gravity will give.

import { G } from '../../world/ephemeris';
import { type V3, add, sub, mul, len, dot, norm, cross, addScaled, rotateAround, clamp, perpendicular } from '../../core/math';
import type { Body } from '../../world/world';
import type { Overlay, Point } from '../../ui/overlay';
import { predict, influencers, type Ghost, type Path } from '../predict';
import { ToolContext, kmsText } from './context';
import { say } from './words';

export const ghost = (b: Body): Ghost => ({ pos: b.pos, vel: b.vel, mass: b.mass, radius: b.radius, uid: b.uid });

export const escapeSpeed = (m1: number, m2: number, r1: number, r2: number, g = 1): number => Math.sqrt((2 * G * Math.max(g, 0.2) * (m1 + m2)) / (r1 + r2));

export interface Throw {
  vel: V3;
  path: Path;
  target: Body | null;
  label: string;
}

/** The world the gesture points at on screen, and how far off its centre. */
function aimed(ctx: ToolContext, body: Body, sx: number, sy: number): { target: Body; off: number; side: V3 } | null {
  const from = ctx.space.disc(body);
  const s = Math.hypot(sx, sy) || 1;
  const ux = sx / s, uy = sy / s;
  let best: { target: Body; off: number; px: number; py: number } | null = null;
  let score = 1;
  for (const o of ctx.world.bodies) {
    if (o === body || o.hidden || o.mass < 1e18) continue;
    const d = ctx.space.disc(o);
    if (!d.visible) continue;
    const vx = d.x - from.x, vy = d.y - from.y;
    const L = Math.hypot(vx, vy);
    if (L < 4) continue;
    const angle = Math.acos(clamp((ux * vx + uy * vy) / L, -1, 1));
    // generous for small or distant worlds, exact for large ones
    const snap = Math.max(1.5 * Math.atan((from.r + d.r) / L), 0.17);
    if (angle / snap < score) {
      score = angle / snap;
      // the part of the gesture across the line to the target
      const along = (ux * vx + uy * vy) / (L * L);
      best = { target: o, off: angle / snap, px: ux - vx * along, py: uy - vy * along };
    }
  }
  if (!best) return null;
  // the direction in space that looks like that sideways offset at the target
  const target = best.target;
  const forward = norm(sub(target.pos, body.pos));
  let p1 = cross(forward, [0, 0, 1]);
  p1 = len(p1) < 1e-6 ? perpendicular(forward) : norm(p1);
  const p2 = norm(cross(p1, forward));
  const reach = 2 * target.radius + body.radius;
  const at = ctx.space.screen(target.pos);
  const j1 = ctx.space.screen(addScaled(target.pos, p1, reach)), j2 = ctx.space.screen(addScaled(target.pos, p2, reach));
  const a = j1.x - at.x, b = j2.x - at.x, c = j1.y - at.y, d = j2.y - at.y;
  const det = a * d - b * c;
  let side = p1;
  if (Math.abs(det) > 1e-6) side = norm(add(mul(p1, (d * best.px - b * best.py) / det), mul(p2, (a * best.py - c * best.px) / det)));
  return { target, off: best.off, side };
}

/**
 * Works out a throw from a screen gesture. Pointing near a world makes it the
 * target: speed is then relative to it and the aim settles onto a hit, from dead
 * centre to grazing edge. Otherwise the speed is relative to the surroundings.
 */
export function solveThrow(ctx: ToolContext, body: Body, sx: number, sy: number, speed: number, base = ctx.orbitVelocity(body.pos, body.mass, body)): Throw {
  const g = ctx.sb.gravity;
  const found = aimed(ctx, body, sx, sy);
  const all = ctx.world.bodies.filter((b) => !b.hidden && b !== body).map(ghost);
  const mover = ghost(body);
  if (!found) {
    const dir = ctx.worldDirection(body.pos, sx, sy);
    const vel = add(base, mul(dir, speed));
    const dom = ctx.dominantOf(body.pos, body.mass, body);
    const d = dom ? len(sub(body.pos, dom.pos)) : 1e11;
    const horizon = dom ? Math.min(4e7, 2 * Math.PI * Math.sqrt(d ** 3 / (G * Math.max(g, 0.05) * dom.mass)) * 1.2) : (4 * d) / Math.max(speed, 1000);
    const path = predict({ ...mover, vel }, influencers(all, mover, dom ? [dom.uid] : []), g, { frame: dom?.uid, horizon });
    return { vel, path, target: null, label: kmsText(speed) };
  }

  const { target, side } = found;
  const to = sub(target.pos, body.pos);
  const D = len(to);
  const forward = norm(to);
  const Rc = body.radius + target.radius;
  const mu = G * g * (body.mass + target.mass);
  const s = Math.max(speed, 300);
  const vc = Math.sqrt(Math.max(s * s + 2 * mu * (1 / Rc - 1 / D), 1));
  // pointing further from the middle moves the hit from the centre to the edge
  const b = clamp(found.off, 0, 0.96);
  const sinPhi = clamp((b * Rc * vc) / (D * s), 0, 0.9);
  const axis = norm(cross(forward, side));
  let aimDir = rotateAround(forward, axis, Math.asin(sinPhi));
  let vel = add(target.vel, mul(aimDir, s));
  const others = influencers(all, mover, [target.uid]);
  const horizon = clamp((3 * D) / s, 2000, 4e7);
  let path = predict({ ...mover, vel }, others, g, { frame: target.uid, watch: target.uid, horizon });
  // settle the aim against the pull of everything else
  for (let k = 0; k < 3; k++) {
    if (path.hit?.uid === target.uid && Math.abs(Math.sin(path.hit.angle) - b) < 0.1) break;
    const closest = path.closest;
    if (!closest) break;
    const offset = closest.offset;
    const want = mul(norm(offset), b * Rc * 0.9);
    const error = sub(offset, path.hit?.uid === target.uid ? mul(norm(offset), closest.distance * (b / Math.max(Math.sin(path.hit.angle), 0.05))) : want);
    vel = addScaled(vel, error, -0.85 / Math.max(closest.time, 1));
    path = predict({ ...mover, vel }, others, g, { frame: target.uid, watch: target.uid, horizon });
  }
  aimDir = norm(sub(vel, target.vel));
  const hit = path.hit?.uid === target.uid ? path.hit : null;
  const angle = hit ? (hit.angle * 180) / Math.PI : (Math.asin(b) * 180) / Math.PI;
  const label = `${say('impact')} ${kmsText(hit ? hit.speed : vc)} · ${Math.round(angle)}°`;
  return { vel, path, target, label: dot(aimDir, forward) > 0 ? label : kmsText(s) };
}

export function drawPath(ctx: ToolContext, o: Overlay, path: Path): void {
  const step = Math.max(1, Math.floor(path.points.length / 420));
  const pts: Point[] = [];
  for (let i = 0; i < path.points.length; i += step) {
    const s = ctx.space.screen(path.points[i]);
    pts.push(s.ok ? [s.x, s.y] : [NaN, NaN]);
  }
  const last = ctx.space.screen(path.points[path.points.length - 1]);
  if (last.ok) pts.push([last.x, last.y]);
  o.path(pts, 'aim-path');
  if (path.hit && last.ok) o.circle(last.x, last.y, 5, 'aim-hit');
}

/** The path, the lit target and the label of a throw being lined up. */
export function drawThrow(ctx: ToolContext, o: Overlay, shot: Throw, x: number, y: number): void {
  drawPath(ctx, o, shot.path);
  if (shot.target) {
    const t = ctx.space.disc(shot.target);
    o.circle(t.x, t.y, t.r + 9, 'target');
  }
  o.tag(x + 16, y + 12, shot.label);
}
