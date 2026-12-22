// Twelve situations. Each only places bodies and gives them their first push; the same live simulation does the rest.
import { DEG, type V3, add, clamp, cross, dot, len, mad, mul, norm, perp, qAxis, qMul, qRot, sub } from '../math.ts';
import { AU } from '../sim/catalog.ts';
import { approach, mutualEscape } from '../sim/encounter.ts';
import { G, Mat } from '../sim/materials.ts';
import { START_JD } from './app.ts';
import type { Sandbox } from './sandbox.ts';
import { heap } from './shapes.ts';
import { type Body, World, newBody } from './world.ts';

/** An otherwise empty scene, lit by a distant Sun. */
function lit(sb: Sandbox): { w: World; sun: Body } { const w = new World(); w.jd = START_JD; w.beltGone = true; const sun = sb.make('sun', [0, 0, 0], [0, 0, 0]); w.bodies.push(sun); return { w, sun }; }
/** Even motion around the Sun at a place, so that the Sun matters as little as it should. */
const drift = (x: V3): V3 => { const r = len(x); return mul(norm(cross([0, 0, 1], x)), Math.sqrt((G * 1.98841e6) / r)); };
/** Turns a body about its own axis until a certain longitude and latitude look towards a direction. */
function face(b: Body, lon: number, lat: number, to: V3) {
  const axis = len(b.omega) > 0 ? norm(b.omega) : ([0, 0, 1] as V3), f = qRot(b.q, [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)]), flat = (v: V3) => norm(mad(v, axis, -dot(v, axis))), a = flat(f), c = flat(to); b.q = qMul(qAxis(axis, Math.atan2(dot(cross(a, c), axis), dot(a, c))), b.q);
}
/** The line between two bodies at contact: across the sunlight, so that both show a day and a night side. */
const ACROSS: V3 = [Math.cos(64 * DEG), Math.sin(64 * DEG), 0], HERE: V3 = [AU, 0, 0];
const plane = (x: number, y: number): V3 => [ACROSS[0] * x - ACROSS[1] * y, ACROSS[1] * x + ACROSS[0] * y, 0];

/** Two bodies that will meet with a given speed (in mutual escape speeds) and angle, worked back from the moment of contact under their own gravity. */
function meet(sb: Sandbox, big: string, small: string, times: number, angle: number, gap: number, look: [number, number]) {
  const { w } = lit(sb), a = sb.make(big, HERE, drift(HERE)), b = sb.make(small, HERE, drift(HERE)), v = times * mutualEscape(a.mass, a.radius, b.mass, b.radius), s = approach(a.mass, a.radius, b.mass, b.radius, v, angle, gap), M = a.mass + b.mass, r = plane(s.x, s.y), u = plane(s.vx, s.vy);
  a.pos = mad(a.pos, r, -b.mass / M); a.vel = mad(a.vel, u, -b.mass / M); b.pos = mad(b.pos, r, a.mass / M); b.vel = mad(b.vel, u, a.mass / M); w.bodies.push(a, b); sb.stage(w); const dir = sb.film(a, b, s.time); face(a, look[0], look[1], dir); return { a, b };
}

export const SCENARIOS: Record<string, (sb: Sandbox) => void> = {
  slow: (sb) => { meet(sb, 'earth', 'theia', 1, 0, 4.6, [5, 15]); },
  graze: (sb) => { meet(sb, 'earth', 'theia', 2, 55, 5, [-75, 10]); },
  fast: (sb) => { meet(sb, 'earth', 'theia', 5, 0, 7, [95, 15]); },
  birth: (sb) => { meet(sb, 'earth', 'theia', 1, 45, 4.6, [-20, 15]); },

  /** A parabola whose lowest point lies inside the distance where tides win over the planet's own gravity. */
  hole: (sb) => {
    const { w } = lit(sb), H = sb.make('blackhole', HERE, drift(HERE)), e = sb.make('earth', HERE, drift(HERE)), rp = 265, r = 1250, mu = G * (H.mass + e.mass), nu = -2 * Math.atan(Math.sqrt(r / rp - 1)), v = Math.sqrt((2 * mu) / r), h = Math.sqrt(2 * mu * rp), x: V3 = plane(r * Math.cos(nu), r * Math.sin(nu)), er = norm(x), et: V3 = [-er[1], er[0], 0], vt = h / r, vr = -Math.sqrt(Math.max(0, v * v - vt * vt));
    e.pos = add(H.pos, x); e.vel = add(H.vel, add(mul(er, vr), mul(et, vt))); w.bodies.push(H, e); sb.stage(w); const dir = norm(add(add(mul(er, 0.55), mul(et, -0.72)), [0, 0, 0.62])); sb.fall(e, H, dir, 34); face(e, 20, 10, dir);
  },

  moonfall: (sb) => {
    const { w } = lit(sb), e = sb.make('earth', HERE, drift(HERE)), r0 = 384.4, m = sb.make('moon', mad(HERE, ACROSS, r0), drift(HERE)), M = e.mass + m.mass, rc = e.radius + m.radius, k = rc / r0, t = Math.sqrt(r0 ** 3 / (2 * G * M)) * (Math.acos(Math.sqrt(k)) + Math.sqrt(k * (1 - k))); m.omega = [0, 0, 0]; m.vel = mad(m.vel, ACROSS, -0.002); w.bodies.push(e, m); sb.stage(w);
    const dir = sb.film(e, m, t); face(e, -60, 15, dir);
  },

  intruder: (sb) => {
    const at: V3 = [9.55 * AU, 0, 0], { w } = lit(sb), s = sb.make('saturn', at, drift(at)), n = norm(s.ring!.normal), R = 9, p = newBody({ id: 'rogue', kind: 'ice', mass: 1.55e-3 * (4 / 3) * Math.PI * R ** 3, radius: R, pos: at, vel: s.vel, material: Mat.Ice, omega: [0, 0, 0.09], seed: 5 });
    // down through the middle of the rings on the side that faces us, fast enough not to be caught
    const lit_ = dot(n, [-1, 0, 0]) > 0 ? 1 : -1, sunward = norm(mad([-1, 0, 0], n, -dot([-1, 0, 0], n))), er = norm(add(sunward, mul(cross(n, sunward), -1.25))), et = cross(n, er), top = mul(n, lit_); let x = mul(er, 104), u = mul(norm(add(add(mul(top, -0.80), mul(et, 0.55)), mul(er, -0.12))), 36), t = 0; const mu = G * (s.mass + p.mass);
    while (dot(x, top) < 190 && t < 40) { const h = -0.01; u = mad(u, x, (-mu / len(x) ** 3) * h * 0.5); x = mad(x, u, h); u = mad(u, x, (-mu / len(x) ** 3) * h * 0.5); t -= h; }
    p.pos = add(at, x); p.vel = add(s.vel, u); w.bodies.push(s, p); sb.stage(w); const dir = norm(add(add(mul(er, 0.85), mul(et, 0.35)), mul(top, 0.46))); sb.film(s, null, 0, 430, dir); sb.pass(s, p, t, dir);
  },

  doughnut: (sb) => {
    const { w } = lit(sb), s = 0.44, big = 13.5, thin = 3.9, h = s * 0.8660254, l = s * 0.8164966, pts: V3[] = []; for (let z = -9; z <= 9; z++) for (let y = -41; y <= 41; y++) for (let x = -42; x <= 42; x++) { const X: V3 = [(x + 0.5 * (y & 1) + 0.5 * (z & 1)) * s, (y + (z & 1) / 3) * h, z * l]; if ((Math.hypot(X[0], X[1]) - big) ** 2 + X[2] ** 2 < thin * thin) pts.push(X); }
    // it stands upright towards us, and turns just enough to make the end interesting
    const n = norm([-0.42, -0.62, 0.66] as V3), a = perp(n), c = cross(n, a), body = newBody({ id: 'ringworld', kind: 'rock', mass: 1, radius: big, pos: [...HERE] as V3, vel: drift(HERE) }); w.bodies.push(body); sb.stage(w); sb.shape(body, heap(pts.map((p) => add(add(mul(a, p[0]), mul(c, p[1])), mul(n, p[2]))), Mat.Rock, s, mul(n, 0.075))); sb.film(body, null, 0, 58, norm(add(n, mul(a, 0.35)))); sb.attend(body, 14, 1.5);
  },

  jupiter: (sb) => { meet(sb, 'jupiter', 'earth', 1, 38, 3.6, [-90, -10]); },

  storm: (sb) => {
    const { w } = lit(sb), e = sb.make('earth', HERE, drift(HERE)); w.bodies.push(e); sb.stage(w); const dir = sb.film(e, null, 0, 34, norm([-0.62, -0.60, 0.42])); face(e, 15, 10, dir);
    const from = norm(add(add(mul(dir, 0.40), mul(norm(cross([0, 0, 1], dir)), -0.95)), [0, 0, 0.45])), p = perp(from), q = cross(from, p), rnd = () => Math.random();
    for (let i = 0; i < 460; i++) { const d = 26 + 240 * rnd() ** 0.8, a = rnd() * 2 * Math.PI, s = e.radius * 1.35 * Math.sqrt(rnd()) * (1 + d / 400), v = 13 + 8 * rnd(), off = add(mul(p, Math.cos(a) * s), mul(q, Math.sin(a) * s)); sb.rock(add(add(e.pos, mul(from, d)), off), add(e.vel, mul(norm(sub(mul(off, 0.05 * rnd()), mul(from, d))), v)), e.radius * (0.009 + 0.034 * rnd() ** 3.2), e); }
    sb.attend(e, 16, 1.2);
  },

  twosuns: (sb) => {
    const w = new World(); w.jd = START_JD; w.beltGone = true; const a = sb.make('star', [0, 0, 0], [0, 0, 0]), b = sb.make('star', [0, 0, 0], [0, 0, 0]); b.mass *= 0.72; b.radius *= 0.74; b.starTemp = 4.5; b.lum = 0.30; b.id = 'star'; const d = 0.42 * AU, M = a.mass + b.mass, v = Math.sqrt((G * M) / d);
    a.pos = [(-d * b.mass) / M, 0, 0]; b.pos = [(d * a.mass) / M, 0, 0]; a.vel = [0, (-v * b.mass) / M, 0]; b.vel = [0, (v * a.mass) / M, 0]; const r = 1.06 * AU, e = sb.make('earth', [0, r, 0], [-Math.sqrt((G * M) / r) * 0.985, 0, 0]); w.bodies.push(a, b, e); sb.stage(w); sb.wide(); sb.app.selected = e.uid;
  },

  nosun: (sb) => { const w = World.solarSystem(START_JD); sb.stage(w); sb.wide(); sb.later(1.6, () => { const s = sb.world.byId('sun'); if (s) sb.remove(s); }); },
};
void clamp;
