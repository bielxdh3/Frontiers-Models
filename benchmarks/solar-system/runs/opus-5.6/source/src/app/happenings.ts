// Things in flight that are not bodies: thrown rocks, flashes, a piece of antimatter eating its way in, a star's last breath.
// What they do to a world always goes through its simulated matter; only light and very small marks are drawn on top.
import type { Arc, DrawBody } from '../render/renderer.ts';
import { type V3, add, clamp, cross, dist, dot, len, lerp, mad, mul, norm, perp, qConj, qRot, smooth, sub } from '../math.ts';
import { AU } from '../sim/catalog.ts';
import { G, Mat } from '../sim/materials.ts';
import type { Domain, Raw } from '../sim/matter.ts';
import { looksOf } from './looks.ts';
import type { Sandbox } from './sandbox.ts';
import { STAR_RADIANCE, starColor } from './scene.ts';
import { tauOf, vEsc } from './tools.ts';
import type { Body } from './world.ts';

interface Rock { id: number; x: V3; v: V3; r: number; age: number; T: number; near: Body | null }
interface Flash { b: Body | null; rel: V3; at: V3; r: number; color: V3; power: number; life: number; age: number }
interface Mark { b: Body; dir: V3; r: number; T: number; age: number; seed: number }
interface Anti { b: Body; rel: V3; v: V3; r: number; left: number; full: number; seed: number; age: number; inside: boolean }
interface Ripple { b: Body; dir: V3; age: number; amp: number }
/** A star close enough to a black hole for its gas to spill over. */
interface Drain { star: Body; hole: Body; t: number; m0: number; R0: number; next: number; D: Domain | null }
interface Nova { b: Body; age: number; R0: number; at: V3; vel: V3; r: number; seed: number; stage: 0 | 1; done: Set<Body>; lum: number; blow: Map<Body, number> }

/** Everything here, as one thing that can be put aside. */
export interface Things { rocks: Rock[]; flashes: Flash[]; marks: Mark[]; anti: Anti[]; nova: Nova | null; fed: Map<Body, { v: number; axis: V3 }>; ripples: Ripple[] }

const SHELL_SPEED = 18000; // Mm per ks: six per cent of the speed of light, about the fastest measured in young remnants

export class Happenings {
  rocks: Rock[] = []; private flashes: Flash[] = []; private marks: Mark[] = []; private anti: Anti[] = []; nova: Nova | null = null; private strikes: { b: Body; at: V3; v: V3; r: number }[] = []; private fed = new Map<Body, { v: number; axis: V3 }>();
  /** while a star is ending: the pace at which its shell can be watched */
  pace: number | null = null;
  private named = 0; private ripples: Ripple[] = []; private drains: Drain[] = [];
  constructor(private sb: Sandbox) {}

  /** A copy of everything in flight, for the replay. */
  note(): Things { const c = <T extends object>(l: T[]) => l.map((x) => ({ ...x })); return { rocks: c(this.rocks), flashes: c(this.flashes), marks: c(this.marks), anti: c(this.anti), nova: this.nova && { ...this.nova }, fed: new Map([...this.fed].map(([b, f]) => [b, { ...f }])), ripples: c(this.ripples) }; }
  /** Puts other things in place of the present ones, and hands those out. */
  swap(t: Things | null): Things { const was: Things = { rocks: this.rocks, flashes: this.flashes, marks: this.marks, anti: this.anti, nova: this.nova, fed: this.fed, ripples: this.ripples }; const n: Things = t ?? { rocks: [], flashes: [], marks: [], anti: [], nova: null, fed: new Map(), ripples: [] }; this.ripples = n.ripples; this.rocks = n.rocks; this.flashes = n.flashes; this.marks = n.marks; this.anti = n.anti; this.nova = n.nova; this.fed = n.fed; return was; }
  /** Shows noted things again, `f` of the way to the next note, `later` seconds after the first; `who` finds the bodies they belong to. */
  recall(a: Things, b: Things | null, h: number, f: number, later: number, who: (b: Body | null) => Body | null) {
    const next = new Map((b?.rocks ?? []).map((r) => [r.id, r])), on = <T extends { b: Body | null }>(l: T[]): T[] => l.flatMap((x) => { const w = who(x.b); return w || !x.b ? [{ ...x, b: w }] : []; });
    this.rocks = a.rocks.map((q) => ({ ...q, near: who(q.near), x: next.has(q.id) || h > 0 ? mad(q.x, next.has(q.id) ? mul(add(q.v, next.get(q.id)!.v), 0.5) : q.v, h * f) : q.x })); this.flashes = on(a.flashes).map((x) => ({ ...x, age: x.age + later })).filter((x) => x.age < x.life); this.marks = on(a.marks).map((x) => ({ ...x, age: x.age + later }));
    this.anti = on(a.anti).map((x, i) => { const n = b?.anti[i]; return n && b!.anti.length === a.anti.length ? { ...x, rel: add(mul(x.rel, 1 - f), mul(n.rel, f)) } : x; }); this.nova = a.nova && { ...a.nova, b: who(a.nova.b) ?? a.nova.b, age: a.nova.age + later, r: b?.nova && b.nova.stage === a.nova.stage ? lerp(a.nova.r, b.nova.r, f) : a.nova.r }; this.ripples = on(a.ripples).map((x) => ({ ...x, age: x.age + later })); this.fed = new Map([...a.fed].flatMap(([k, x]) => { const w = who(k); return w ? [[w, x] as const] : []; }));
  }
  clear() { this.pace = null; this.rocks = []; this.flashes = []; this.marks = []; this.anti = []; this.nova = null; this.strikes = []; this.fed.clear(); }
  get busy() { return this.rocks.length > 0 || this.anti.length > 0 || this.nova !== null; }

  flash(b: Body | null, rel: V3, r: number, color: V3, power: number, life: number) { this.flashes.push({ b, rel, at: b ? [...b.pos] as V3 : rel, r, color, power, life, age: 0 }); if (this.flashes.length > 60) this.flashes.shift(); }
  rock(x: V3, v: V3, r: number, near: Body | null) { if (this.rocks.length < 900) this.rocks.push({ id: ++this.named, x, v, r, age: 0, T: 0.2, near }); }
  drop(b: Body, rel: V3, n: V3, amount: number) { const r = b.radius * lerp(0.055, 0.20, amount), left = b.mass * lerp(0.0018, 0.055, amount ** 1.6); this.anti.push({ b, rel: mad(rel, n, b.radius * 0.55), v: mul(n, -vEsc(b) * 0.55), r, left, full: left, seed: Math.random() * 30, age: 0, inside: false }); this.sb.attend(b, 7, 5); }
  feed(hole: Body, mass: number, axis: V3) { const f = this.fed.get(hole) ?? { v: 0, axis }; f.v = Math.min(1, f.v + 0.05 + 6 * Math.sqrt(mass / Math.max(hole.mass, 1e-9))); f.axis = norm(add(mul(f.axis, 0.97), mul(axis, 0.03))); this.fed.set(hole, f); }

  /** A wave that runs around a star from the place where something fell in. */
  ripple(b: Body, rel: V3, amp: number) { const dir = qRot(qConj(b.q), norm(rel)), last = this.ripples.filter((r) => r.b === b).sort((p, q) => p.age - q.age)[0]; if (last && last.age < 0.9) { last.amp = Math.min(1, Math.max(last.amp, amp)); return; } this.ripples.push({ b, dir, age: 0, amp: Math.min(1, amp) }); if (this.ripples.length > 8) this.ripples.shift(); }
  /** Gas torn from a star. From here on it is simulated matter: it rises, arches over, and falls back, or is carried off. */
  tear(star: Body, at: V3, vel: V3, r: number, mass: number, count: number, long = 1, into: Domain | null = null): Domain | null {
    const M = this.sb.matter; if (M.used() + count > 88000) return null; const e = norm(vel), s = Math.cbrt((((4 / 3) * Math.PI * r ** 3 * long) / count) * Math.SQRT2), h = s * 0.8660254, l = s * 0.8164966, pts: V3[] = [], k = Math.cbrt(long), a = r / Math.sqrt(k) * 1.0, c = r * long / k, n1 = perp(e), n2 = cross(e, n1), N = Math.ceil(Math.max(a, c) / l) + 1;
    for (let z = -N; z <= N; z++) for (let y = -Math.ceil(a / h) - 1; y <= Math.ceil(a / h) + 1; y++) for (let x = -Math.ceil(a / s) - 1; x <= Math.ceil(a / s) + 1; x++) { const X: V3 = [(x + 0.5 * (y & 1) + 0.5 * (z & 1)) * s, (y + (z & 1) / 3) * h, z * l]; if ((X[0] ** 2 + X[1] ** 2) / (a * a) + X[2] ** 2 / (c * c) <= 1) pts.push(X); } if (pts.length < 40) return null;
    const n = pts.length, V = s ** 3 * Math.SQRT1_2, m = mass / n, H = 2.25 * Math.cbrt(V), v = len(vel), raw: Raw = { pos: new Float32Array(n * 4), vel: new Float32Array(n * 4), mat: new Uint32Array(n * 4), hold: new Float32Array(n * 4), ref: new Uint32Array(n * 4) }, mf = new Float32Array(raw.mat.buffer), rf = new Float32Array(raw.ref.buffer), D = into && M.domains.includes(into) ? into : M.open(add(star.pos, at), add(star.vel, vel), r * 1.4, Math.sqrt(star.radius ** 3 / (G * star.mass))); D.free = true; D.near = star; const o = sub(add(star.pos, at), D.org), u = sub(add(star.vel, vel), D.vel), T = clamp(star.starTemp, 4, 14);
    pts.forEach((X, i) => { const j = () => (Math.random() - 0.5) * s * 0.9, q = add(add(mul(n1, X[0] + j()), mul(n2, X[1] + j())), mul(e, X[2] + j())), f = X[2] / c, w = add(u, add(mul(e, v * 0.22 * f), mul(add(mul(n1, X[0] / a), mul(n2, X[1] / a)), v * 0.10))), rough = v * 0.05; for (let a = 0; a < 3; a++) w[a] += (Math.random() - 0.5) * rough; raw.pos.set([...add(o, q), m], i * 4); raw.vel.set([...w, H], i * 4); mf[i * 4] = V; mf[i * 4 + 1] = (m / V) * Math.max((0.04 * vEsc(star)) ** 2, (0.55 * G * mass) / r); /* warm enough not to fall together under its own weight */ mf[i * 4 + 2] = 11 * T; raw.mat[i * 4 + 3] = Mat.Gas; raw.hold[i * 4 + 2] = H; rf.set(q, i * 4); raw.ref[i * 4 + 3] = Mat.Gas; });
    return M.inject(D, raw, { id: star.id, seed: star.seed, R: r, gas: true }) ? D : null;
  }

  /** A star at the end: it falls inward for a breath, then blows apart. */
  explode(b: Body) { if (this.nova) return; this.nova = { b, age: 0, R0: b.radius, at: [...b.pos] as V3, vel: [...b.vel] as V3, r: 0, seed: Math.random() * 20, stage: 0, done: new Set(), lum: b.lum, blow: new Map() }; }

  update(real: number, sim: number) {
    this.flyRocks(sim); this.strike(); for (const f of this.flashes) f.age += real; this.flashes = this.flashes.filter((f) => f.age < f.life); for (const m of this.marks) m.age += real; this.marks = this.marks.filter((m) => m.age < 90 && m.b.alive && m.b.matter === null && m.b.rest === null);
    for (const [b, f] of this.fed) { f.v *= Math.exp(-real / 14); if (!b.alive || f.v < 0.004) this.fed.delete(b); } this.eat(real, sim); this.burst(real, sim); this.drain(real, sim); for (const r of this.ripples) r.age += real; this.ripples = this.ripples.filter((r) => r.age < 6.5 && r.b.alive);
  }

  // ---------------------------------------------------------------- rocks
  private pull(x: V3): V3 { const a: V3 = [0, 0, 0], g = G * this.sb.app.nbody.gravity; for (const b of this.sb.world.bodies) { if (!b.alive || b.leaving) continue; const dx = b.pos[0] - x[0], dy = b.pos[1] - x[1], dz = b.pos[2] - x[2], r2 = Math.max(dx * dx + dy * dy + dz * dz, b.radius * b.radius * 0.6), k = (g * b.mass) / (r2 * Math.sqrt(r2)); a[0] += dx * k; a[1] += dy * k; a[2] += dz * k; } return a; }
  private flyRocks(sim: number) {
    if (!this.rocks.length || sim <= 0) return; const { world } = this.sb, list = world.bodies.filter((b) => b.alive && !b.leaving && b.presence > 0.4), keep: Rock[] = [];
    for (const q of this.rocks) {
      let near: Body | null = null, nd = Infinity; for (const b of list) { const d = dist(b.pos, q.x) - b.radius; if (d < nd) { nd = d; near = b; } } let hit = false;
      const sp = near ? len(sub(q.v, near.vel)) : len(q.v), n = clamp(Math.ceil(sim / Math.max(1e-6, Math.min(near ? 0.08 * Math.sqrt(Math.max(nd + near.radius, near.radius) ** 3 / (G * near.mass + 1e-12)) : sim, near ? (0.35 * Math.max(nd, near.radius * 0.35)) / Math.max(sp, 1e-9) : sim))), 1, 24), h = sim / n;
      for (let i = 0; i < n && !hit; i++) { // positions of the bodies during the frame follow from where they are now
        const back = (n - i - 1) * h; q.v = mad(q.v, this.pull(q.x), h); const was = near ? sub(q.x, mad(near.pos, near.vel, -(back + h))) : q.x; q.x = mad(q.x, q.v, h); if (!near) continue; const now = sub(q.x, mad(near.pos, near.vel, -back)), seg = sub(now, was), t = clamp(-dot(was, seg) / Math.max(dot(seg, seg), 1e-12), 0, 1), c = mad(was, seg, t); if (len(c) < near.radius) { hit = true; const e = norm(len(was) > near.radius ? was : c); this.strikes.push({ b: near, at: mul(e, near.radius), v: sub(q.v, near.vel), r: q.r }); }
      }
      q.age += sim; if (!hit && q.age < 4e4 && (nd < 3000 || q.age < 400)) keep.push(q);
    }
    this.rocks = keep;
  }
  /** Rocks that land: on matter they dig, on a world that is still whole and far away they leave a glowing mark. */
  private strike() {
    const M = this.sb.matter; let n = 0; const rest: typeof this.strikes = [];
    for (const s of this.strikes) {
      const { b } = s; if (!b.alive) continue; const v = len(s.v), out = norm(s.at), k = v / Math.max(vEsc(b), 1e-6); if (b.kind === 'blackhole') { this.feed(b, 1e-6 * b.mass, [0, 0, 1]); continue; } if (b.kind === 'star') { this.sb.flare(b, add(b.pos, s.at), 0.5); this.flash(b, s.at, b.radius * 0.12, [1, 0.9, 0.7], 14, 0.5); continue; }
      if (n >= 9) { rest.push(s); continue; } this.flash(b, s.at, s.r * 11, [1.0, 0.80, 0.55], 5, 0.45); const px = this.sb.app.project(b).r;
      if (b.matter === null && px < 40) { this.marks.push({ b, dir: qRot(qConj(b.q), out), r: s.r * 5.5, T: 2.6, age: 0, seed: Math.random() * 50 }); if (this.marks.length > 400) this.marks.shift(); continue; }
      const D = M.wake([b], looksOf), t = D?.bodies.find((x) => x.body === b); if (!D || !t) continue; n++; const r = Math.max(3.2 * s.r, 0.085 * b.radius); M.act(D, { shape: 'ball', soft: 1, at: mad(add(t.c, s.at), out, -0.45 * r), radius: r, heat: 5 + 9 * clamp(k * k * 0.25, 0, 3), out: 0.16 * vEsc(b) * clamp(k, 0.4, 2.6), crack: true });
    }
    this.strikes = rest.slice(0, 120);
  }

  // ---------------------------------------------------------------- antimatter
  /** Where it meets matter both vanish, and the energy bursts out; it goes on until nothing is left of it. */
  private eat(real: number, sim: number) {
    const M = this.sb.matter;
    for (const a of this.anti) {
      const { b } = a; a.age += real; if (!b.alive) { a.left = 0; continue; } const d = len(a.rel), g = (G * b.mass * this.sb.app.nbody.gravity) / Math.max(d, b.radius) ** 2 * Math.min(1, d / b.radius); a.v = mad(a.v, norm(a.rel), -g * sim); if (a.inside) { const top = 0.30 * vEsc(b), s = len(a.v); if (s > top) a.v = mul(a.v, top / s); } a.rel = mad(a.rel, a.v, sim);
      if (d > b.radius * 12) { a.left = 0; continue; } const reach = a.r * (0.55 + 0.75 * Math.cbrt(a.left / a.full)); if (d > b.radius + reach * 0.4) continue; this.sb.attend(b, 6, 6);
      if (b.kind === 'star') { const m = Math.min(a.left, a.full * real * 0.8); b.mass = Math.max(b.mass * 0.2, b.mass - m); a.left -= m; this.sb.flare(b, add(b.pos, a.rel), real * 3); this.flash(b, a.rel, b.radius * 0.35, [0.8, 0.88, 1.0], 5, 0.25); continue; }
      const D = M.wake([b], looksOf), t = D?.bodies.find((x) => x.body === b); if (!D || !t || sim <= 0) continue; if (!a.inside) { a.inside = true; this.flash(b, a.rel, b.radius * 0.9, [0.86, 0.92, 1.0], 6, 0.6); } const at = add(t.c, a.rel), v = vEsc(b), k = Math.min(1, real * 60);
      // matter falls onto it as fast as it is consumed; only a little of the energy is left to throw things about
      M.act(D, { shape: 'ball', soft: 0.35, at, radius: reach, remove: 0.65 * k, onEaten: (m) => { a.left -= m; } }); M.act(D, { shape: 'ball', soft: 0.6, at, radius: reach * 1.5, toT: 5.5, crack: true }); M.act(D, { shape: 'ball', soft: 0.8, at, radius: reach * 1.6, out: 0.010 * v * k, open: true }); a.left -= a.full * real * 0.03;
      this.flash(b, a.rel, reach * 3.2, [0.80, 0.88, 1.0], 3.2, 0.10);
    }
    for (const a of this.anti) if (a.left <= 0 && a.inside) this.flash(a.b, a.rel, a.b.radius * 0.8, [0.9, 0.94, 1.0], 6, 0.5); this.anti = this.anti.filter((a) => a.left > 0);
  }

  // ---------------------------------------------------------------- a star next to a black hole
  /** Once the star fills the space in which its own gravity rules, it spills over. The gas is simulated; the star shrinks by what it has lost. */
  private drain(real: number, sim: number) {
    const { sb } = this, W = sb.world, near = (s: Body, h: Body) => { const c = Math.cbrt(s.mass / h.mass), lobe = (0.49 * c * c) / (0.6 * c * c + Math.log(1 + c)); return s.radius > lobe * dist(s.pos, h.pos); };
    for (const s of W.bodies) if (s.kind === 'star' && s.alive && !s.leaving && !s.grabbed && s.presence > 0.9 && !this.drains.some((d) => d.star === s)) { const h = W.bodies.find((x) => x.kind === 'blackhole' && x.alive && !x.grabbed && x.mass > 0.01 * s.mass && near(s, x)); if (h) { this.drains.push({ star: s, hole: h, t: 0, m0: s.mass, R0: s.radius, next: 0, D: null }); sb.feast(s, h); } }
    for (const x of this.drains) {
      const { star: s, hole: h } = x; if (!s.alive || !h.alive || sim <= 0) continue; x.t += real; const M = s.mass + h.mass, r = sub(h.pos, s.pos), d = len(r), n = mul(r, 1 / d), u = sub(h.vel, s.vel), T = 8, f = Math.min(1, x.t / T);
      // tides turn a plunge into a circle; here they are given a hand, so that there is something to see
      let t = mad(u, n, -dot(u, n)); t = len(t) > 1e-3 * len(u) ? norm(t) : norm(cross([0, 0, 1], n)); const goal = add(mul(t, Math.sqrt((G * sb.app.nbody.gravity * M) / d)), mul(n, d < 1.5 * s.radius ? 0.35 * Math.sqrt((G * M) / d) : 0)), k = 1 - Math.exp(-real / 0.4), dv = mul(sub(goal, u), k); s.vel = mad(s.vel, dv, -h.mass / M); h.vel = mad(h.vel, dv, s.mass / M);
      const now = x.m0 * (1 - 0.97 * f), dm = Math.max(0, s.mass - now); s.mass = now; s.radius = x.R0 * Math.pow(now / x.m0, 0.5); h.mass += dm * 0.15; h.radius = sb.holeRadius(h.mass); this.feed(h, dm * 0.4, cross(r, u));
      if ((x.next -= real) <= 0 && f < 0.92) { x.next = 0.5; const got = this.tear(s, mul(n, s.radius * 1.10), add(mul(n, vEsc(s) * 0.20), mul(t, (Math.sqrt((G * M) / d) * s.radius) / d)), Math.max(s.radius, 0.5 * x.R0) * 0.15, (x.m0 * 0.85 * 0.5) / T, 2300, 2.6, x.D); if (got) x.D = got; } // it leaves by the point where the two pulls balance, still turning with the star
      if (x.D) x.D.near = s; if (f >= 1) { if (x.D) x.D.near = h; this.flash(h, mul(n, -d * 0.3), s.radius * 2.4, [1, 0.9, 0.75], 6, 0.9); sb.absorb(h, s); sb.after_feast(h, x.R0); }
    }
    this.drains = this.drains.filter((x) => x.star.alive && x.hole.alive);
  }

  // ---------------------------------------------------------------- supernova
  private burst(real: number, sim: number) {
    const n = this.nova; if (!n) return; const { sb } = this, { app, world } = sb; n.age += real; if (n.b.alive && n.stage === 0) { n.at = [...n.b.pos] as V3; n.vel = [...n.b.vel] as V3; }
    if (n.stage === 0) { // the core gives way
      const t = n.age / 1.25; n.b.radius = n.R0 * (1 - 0.62 * smooth(0, 1, t)); n.b.starTemp = lerp(n.b.starTemp, 14, Math.min(1, real * 1.6)); this.pace = 900; if (!n.b.alive) { this.nova = null; this.pace = null; return; } if (t < 1) return; n.stage = 1; n.age = 0; const b = n.b, m = b.mass;
      const rest = sb.make('remnant', b.pos, b.vel); rest.mass = Math.min(m * 0.55, 1.1e7); rest.radius = 7; rest.presence = 1; sb.place(rest); if (b.id === 'sun') sb.looseBelt(b); b.alive = false; b.leaving = true; b.presence = 0.001; if (app.selected === b.uid) app.selected = rest.uid; if (app.cam.anchor === b) app.cam.rebase(rest);  this.flash(rest, [0, 0, 0], n.R0 * 26, [0.95, 0.97, 1.0], 60, 2.4); app.clock.paused = false; return;
    }
    n.at = mad(n.at, n.vel, sim); n.r += SHELL_SPEED * sim * (1 + 0); this.pace = app.clock.touched > app.real - n.age ? null : clamp((n.r * 1000) / (SHELL_SPEED * 3.4), 1100, 400000);
    for (const b of world.bodies) { // the shell reaches one body after another, and falls on its matter
      if (!b.alive || b.leaving || n.done.has(b) || b.kind === 'star' || b.kind === 'blackhole') continue; const d = dist(b.pos, n.at); if (n.r < d) continue; n.done.add(b); if (d < 14 * AU && b.kind !== 'comet' && b.radius > 0.6) n.blow.set(b, 0); else if (b.kind === 'asteroid') b.heat = Math.max(b.heat, 1.4); else if (b.kind === 'comet') sb.remove(b);
    }
    for (const [b, t0] of n.blow) {
      const t = t0 + real; if (!b.alive || t > 1.5) { n.blow.delete(b); continue; } n.blow.set(b, t); const d = dist(b.pos, n.at) / AU, s = clamp(1.35 / (0.35 + d * d * 1.5), 0.02, 2.2) * (b.kind === 'gas' ? 0.8 : 1); if (s < 0.035) { b.heat = Math.max(b.heat, 0.5 * s); continue; } const seen = app.project(b).r, D = sb.matter.used() < 90000 || b.matter !== null ? sb.matter.wake([b], looksOf, 0, seen > 90 ? undefined : seen > 24 ? 24576 : 6144) : null, k = D?.bodies.find((x) => x.body === b); if (!D || !k) { b.heat = Math.max(b.heat, Math.min(2.2, 2.2 * s)); continue; }
      const w = norm(sub(b.pos, n.at)), v = vEsc(b), f = real / 1.5; sb.matter.act(D, { shape: 'ball', soft: 0.75, at: mad(k.c, w, -0.95 * b.radius), radius: b.radius * 1.5, axis: w, along: 2.0 * s * v * f, out: 0, heat: s * f * (b.kind === 'gas' ? 160 : b.kind === 'ice' ? 9 : 26), open: true, crack: s > 0.4 }); if (d < 6) this.flash(b, mul(w, -b.radius), b.radius * 2.2, [1.0, 0.75, 0.6], 1.6 * s, 0.12);
    }
    if (n.r > 70 * AU || n.age > 60) { this.nova = null; this.pace = null; }
  }

  // ---------------------------------------------------------------- drawing
  draw(bodies: DrawBody[], owner: Body[], arcs: Arc[], px: number) {
    const { app } = this.sb, { fx, scale, camPos: cam } = app, place = (b: Body, rel: V3): { at: V3; k: number } | null => { const d = scale.drawn.get(b); return d ? { at: add(sub(d.x, cam), mul(rel, d.k)), k: d.k } : null; }, free = (x: V3, near: Body | null): { at: V3; k: number } => { const d = near && scale.drawn.get(near); return d ? { at: add(sub(d.x, cam), mul(sub(x, near!.pos), d.k)), k: d.k } : { at: sub(scale.base(x, app.world.origin), cam), k: 1 }; };
    const sun = app.world.stars().sort((a, b) => b.lum - a.lum)[0], light = bodies.find((b) => b.type === 'planet' && b.lights.length)?.lights[0]?.dir ?? ([0, 0, 1] as V3);
    for (const q of this.rocks) { let near = q.near; if (!near?.alive || dist(near.pos, q.x) > 60 * near.radius) near = null; const p = free(q.x, near); fx.rocks.push({ at: p.at, r: q.r * p.k, L: sun && near ? norm(sub(sun.pos, near.pos)) : light, light: sun ? 1 : 0.8, tint: [0.34, 0.29, 0.25], T: q.T }); }
    for (const a of this.anti) { const p = place(a.b, a.rel); if (p && !a.inside) { fx.rocks.push({ at: p.at, r: a.r * p.k * 0.8, L: light, light: 1, tint: [1, 1, 1], T: -1 }); fx.glows.push({ at: p.at, r: a.r * p.k * 3.4, color: [0.45, 0.65, 1.1], sharp: 3 }); } }
    for (const f of this.flashes) { const p = f.b ? place(f.b, f.rel) : { at: sub(scale.base(f.at, app.world.origin), cam), k: 1 }; if (!p) continue; const t = f.age / f.life, e = Math.min(1, f.age / 0.05) * (1 - t) ** 2; fx.glows.push({ at: p.at, r: f.r * p.k * (0.45 + 0.75 * Math.sqrt(t)), color: mul(f.color, f.power * e), sharp: 6 }); }
    for (const m of this.marks) { const n = qRot(m.b.q, m.dir), p = place(m.b, mul(n, m.b.radius * 1.0015)); if (p) fx.decals.push({ at: p.at, r: m.r * p.k, n, T: m.T * Math.exp(-m.age / 14), ash: 1 - smooth(60, 90, m.age), seed: m.seed }); }
    for (const r of this.ripples) { const i = owner.indexOf(r.b); if (i >= 0 && bodies[i].type === 'star' && bodies[i].occluders.length < 4) bodies[i].occluders.push({ rel: mul(r.dir, r.amp * Math.exp(-r.age * 0.42) * smooth(6.5, 5, r.age)), r: 0.04 + r.age * 0.52 }); }
    // gas thrown up from the surface of a star, standing in loops along its magnetic field
    for (const f of this.sb.flares) { const i = owner.indexOf(f.b); if (i < 0) continue; const e = smooth(0, 0.5, f.age) * smooth(6, 2.2, f.age); for (let k = 0; k < 4; k++) arcs.push({ foot: norm(add(f.dir, mul(perp(f.dir), 0.05 * (k - 1.5)))), body: i, plane: norm([Math.sin(f.seed + k), Math.cos(f.seed * 1.7 + k * 2), Math.sin(f.seed * 0.6 + k * 3)]), seed: f.seed + k * 5, height: (0.08 + 0.30 * f.power * (0.5 + 0.5 * Math.sin(f.seed * 3 + k))) * smooth(0, 1.4, f.age), width: 0.006 + 0.008 * f.power, bright: STAR_RADIANCE * 1.1 * e * Math.min(1.4, f.power) }); const p = place(f.b, mul(qRot(f.b.q, f.dir), f.b.radius)); if (p) fx.glows.push({ at: p.at, r: f.b.radius * p.k * (0.25 + 0.2 * f.power), color: mul(starColor(f.b.starTemp), STAR_RADIANCE * 0.28 * e * Math.min(1.3, f.power)), sharp: 5 }); }
    const n = this.nova; fx.shell = null; if (n && n.stage === 1) { const c = scale.base(n.at, app.world.origin), q = scale.base(add(n.at, [n.r, 0, 0]), app.world.origin); fx.shell = { at: sub(c, cam), r: Math.max(len(sub(q, c)), 1), color: [0.9, 0.92, 1.0], power: 1.1 * smooth(68, 9, n.r / AU) * smooth(0, 0.3, n.age) / Math.max(1, app.scene.exposure), thick: 0.055, seed: n.seed }; }
    app.holes.holes = []; for (const b of app.world.bodies) if (b.kind === 'blackhole' && b.presence > 0.05) { const d = scale.drawn.get(b), f = this.fed.get(b); if (d) app.holes.holes.push({ at: sub(d.x, cam), r: Math.max(d.R * b.presence, 2.2 * px * len(sub(d.x, cam))), axis: f?.axis ?? norm([0.25, -0.12, 1]), fed: smooth(0, 1, f?.v ?? 0) }); }
  }
}
void cross; void tauOf; void Mat;
