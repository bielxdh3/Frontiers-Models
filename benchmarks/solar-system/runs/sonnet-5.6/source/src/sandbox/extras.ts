// What the tools leave in the scene besides bodies: swarm rocks, ring grains,
// impact marks, antimatter, a supernova's shell and painted (not yet falling)
// matter. Rocks and grains move under the same gravity as everything else.

import { G } from '../world/ephemeris';
import { AU } from '../world/catalog';
import { type V3, add, sub, mul, len, dot, norm, cross, addScaled, qRotate, qConj, clamp, perpendicular } from '../core/math';
import { FIELD } from '../physics/sph.wgsl';
import { SPRITE, type SpriteBatch } from '../gfx/sprites';
import { isCompact, type Sandbox } from './sandbox';
import type { Space } from './space';
import type { Body } from '../world/world';

export interface Rock {
  p: V3;
  v: V3;
  size: number;
  seed: number;
  ice: boolean;
}

export interface Ring {
  host: Body | null;
  /** Host state when the host was last there, for grains set free. */
  centre: V3;
  drift: V3;
  normal: V3;
  inner: number;
  outer: number;
  ice: boolean;
  /** x y z vx vy vz per grain, relative to `centre`. */
  data: Float64Array;
  alive: Uint8Array;
  count: number;
  /** A planet's own rings, with their brightness from band to band. */
  tone: Float32Array | null;
}

export interface Mark {
  body: Body;
  /** Direction from the centre in the body's own frame. */
  dir: V3;
  radius: number;
  age: number;
  seed: number;
}

export interface Blob {
  pos: V3;
  vel: V3;
  /** Kilograms of matter it can still annihilate. */
  mass: number;
  initial: number;
  radius: number;
  /** Radius when whole. */
  full: number;
  glow: number;
}

export interface Shell {
  centre: V3;
  drift: V3;
  radius: number;
  speed: number;
  age: number;
  struck: Set<number>;
  /** Planets already broken into particles by it. */
  broken: number;
}

/** A bead of glowing gas drawn off a star. */
export interface Ember {
  p: V3;
  v: V3;
  age: number;
  seed: number;
}

/** Where something sank into a star. */
export interface Ripple {
  body: Body;
  dir: V3;
  age: number;
}

export interface Paint {
  /** Centre of the empty canvas, in true space. */
  anchor: V3;
  spacing: number;
  points: V3[];
  keys: Set<string>;
}

const ROCK_LIMIT = 4000;

/** Saturn's bands by radius in planet radii: share of grains, brightness. */
function band(x: number): [number, number] {
  if (x < 1.58) return [0.35, 0.55];     // C ring
  if (x < 2.02) return [1, 1.12];        // B ring
  if (x < 2.1) return [0.08, 0.4];       // Cassini division
  return [0.78, 0.9];                    // A ring
}

export class Extras {
  rocks: Rock[] = [];
  rings: Ring[] = [];
  marks: Mark[] = [];
  blobs: Blob[] = [];
  shells: Shell[] = [];
  embers: Ember[] = [];
  ripples: Ripple[] = [];
  paint: Paint | null = null;
  private impacts = new Map<Body, { count: number; age: number }>();
  /** Screen wash from a nearby blast, fading. */
  flash = 0;
  private sinceBite = 0;

  constructor(private sb: Sandbox) {}

  clear(): void {
    this.rocks = [];
    this.rings = [];
    this.marks = [];
    this.blobs = [];
    this.shells = [];
    this.embers = [];
    this.ripples = [];
    this.paint = null;
    this.impacts.clear();
    this.flash = 0;
  }

  get busy(): boolean {
    return this.shells.length > 0;
  }

  // ------------------------------------------------------------ creating
  addRock(p: V3, v: V3, size: number, ice = false): void {
    if (this.rocks.length >= ROCK_LIMIT) this.rocks.shift();
    this.rocks.push({ p, v, size, seed: Math.random() * 100, ice });
  }

  /** Grains in circular orbits between two radii around a body. */
  addRing(host: Body, normal: V3, inner: number, outer: number, ice: boolean, count: number, natural = false): void {
    // a ring made around a ringed planet first turns its own into grains
    if (!natural && host.def.appearance.rings) this.breakDisc(host);
    const tone = natural ? new Float32Array(count) : null;
    const a = perpendicular(normal);
    const b = cross(normal, a);
    const data = new Float64Array(count * 6);
    const g = Math.max(this.sb.gravity, 0);
    let j = 0;
    for (let i = 0; i < count; i++) {
      // uniform over the area, with a few darker lanes
      let r = 0, th = Math.random() * 2 * Math.PI;
      if (natural) {
        // an even (low-discrepancy) spread, so that from afar it reads as one sheet
        for (;;) {
          j++;
          const u = (0.5 + j * 0.8191725133961645) % 1, v = (0.5 + j * 0.6710436067037893) % 1, w = (0.5 + j * 0.5497004779019703) % 1;
          r = Math.sqrt(inner * inner + u * (outer * outer - inner * inner));
          th = v * 2 * Math.PI;
          if (w < band(r / host.radius)[0]) break;
        }
      } else {
        for (let k = 0; k < 6; k++) {
          r = Math.sqrt(inner * inner + Math.random() * (outer * outer - inner * inner));
          const lanes = Math.sin((r / host.radius) * 19) + 0.6 * Math.sin((r / host.radius) * 47);
          if (lanes > -0.9 || Math.random() < 0.2) break;
        }
      }
      if (tone) tone[i] = band(r / host.radius)[1] * (0.85 + 0.3 * ((i * 0.6180339) % 1));
      const z = (Math.random() - 0.5) * host.radius * 0.004;
      const radial = add(mul(a, Math.cos(th)), mul(b, Math.sin(th)));
      const tangent = add(mul(a, -Math.sin(th)), mul(b, Math.cos(th)));
      const v = Math.sqrt((g * G * host.mass) / r);
      data.set([...addScaled(mul(radial, r), normal, z), ...mul(tangent, v)], i * 6);
    }
    this.rings = this.rings.filter((x) => x.host !== host || (x.tone && !natural));
    this.rings.push({ host, centre: [...host.pos], drift: [...host.vel], normal, inner, outer, ice, data, alive: new Uint8Array(count).fill(1), count, tone });
  }

  /** Saturn's rings stay a smooth disc until disturbed; from then on they are grains. */
  private breakDisc(host: Body): void {
    host.def = { ...host.def, appearance: { ...host.def.appearance, rings: false } };
    const k = host.radius / 5.8232e7;
    this.addRing(host, qRotate(host.orientation, [0, 0, 1]), 7.45e7 * k, 1.368e8 * k, true, 16000, true);
  }

  private watchDiscs(): void {
    const all = this.sb.world.bodies;
    for (const b of all) {
      if (!b.def.appearance.rings || b.hidden) continue;
      const outer = 1.368e8 * (b.radius / 5.8232e7);
      // an intact planet turned into particles leaves its ice alone
      const disturbed = (b.matter && b.hurt > 0.08) || all.some((o) => {
        if (o === b || o.hidden) return false;
        const d = len(sub(o.pos, b.pos));
        // its own moons orbit outside; only one moved in among the ice counts
        if (o.def.parent === b.def.id && o.def.kind === 'moon') return d < 1.15 * outer;
        return o.mass > 1e19 && d < 4 * outer;
      });
      if (disturbed) this.breakDisc(b);
    }
  }

  addBlob(pos: V3, vel: V3, mass: number, radius: number): void {
    this.blobs.push({ pos, vel, mass, initial: mass, radius, full: radius, glow: 0 });
  }

  addShell(centre: V3, drift: V3, radius: number, speed: number): void {
    this.shells.push({ centre, drift, radius, speed, age: 0, struck: new Set(), broken: 0 });
  }

  addEmber(p: V3, v: V3): void {
    if (this.embers.length >= 2400) this.embers.shift();
    this.embers.push({ p, v, age: 0, seed: Math.random() * 100 });
  }

  addRipple(body: Body, worldDir: V3): void {
    if (this.ripples.length >= 12 || this.ripples.some((r) => r.body === body && r.age < 0.25)) return;
    this.ripples.push({ body, dir: worldDir, age: 0 });
  }

  /** A scorch left where something landed. */
  addMark(body: Body, worldDir: V3, radius: number): void {
    if (this.marks.length > 900) this.marks.shift();
    this.marks.push({ body, dir: qRotate(qConj(body.orientation), worldDir), radius, age: 0, seed: Math.random() * 100 });
  }

  // ------------------------------------------------------------ motion
  advance(span: number, dtReal: number): void {
    this.flash = Math.max(0, this.flash - dtReal * 1.6);
    for (const m of this.marks) m.age += dtReal;
    this.marks = this.marks.filter((m) => m.body.alive && !m.body.matter);
    for (const [b, i] of this.impacts) {
      i.age += dtReal;
      if (!b.alive || i.age > 30) this.impacts.delete(b);
    }
    for (const b of this.sb.world.bodies) if (b.glow > 0) b.glow = Math.max(0, b.glow - dtReal * 90 - b.glow * dtReal * 0.05);
    for (const blob of this.blobs) blob.glow = Math.max(0, blob.glow - dtReal * 2.5);
    this.consume();
    this.watchDiscs();
    this.sinceBite += dtReal;
    if (span > 0 && this.sinceBite > 0.12) {
      this.sinceBite = 0;
      this.annihilate();
    }
    for (const r of this.ripples) r.age += dtReal;
    this.ripples = this.ripples.filter((r) => r.age < 1.8 && r.body.alive);
    if (span > 0) {
      this.moveEmbers(span, dtReal);
      this.moveRocks(span);
      this.moveRings(span);
      this.moveShells(span);
    }
    this.moveBlobs(span);
  }

  private attractors(): Body[] {
    return this.sb.world.bodies
      .filter((b) => b.mass > 1e18 && !b.hidden)
      .sort((a, b) => b.mass - a.mass)
      .slice(0, 24);
  }

  private pull(p: V3, list: Body[], g: number, offset: number): V3 {
    let x = 0, y = 0, z = 0;
    for (const b of list) {
      const dx = b.pos[0] - b.vel[0] * offset - p[0], dy = b.pos[1] - b.vel[1] * offset - p[1], dz = b.pos[2] - b.vel[2] * offset - p[2];
      let r2 = dx * dx + dy * dy + dz * dz;
      r2 = Math.max(r2, b.radius * b.radius);
      const k = (g * G * b.mass) / (r2 * Math.sqrt(r2));
      x += dx * k;
      y += dy * k;
      z += dz * k;
    }
    return [x, y, z];
  }

  private moveRocks(span: number): void {
    if (!this.rocks.length) return;
    const bodies = this.attractors();
    const solid = this.sb.world.bodies.filter((b) => !b.hidden && b.radius > 3e4);
    const steps = clamp(Math.ceil(span / 120), 1, 14);
    const h = span / steps;
    const g = this.sb.gravity;
    const kept: Rock[] = [];
    for (const r of this.rocks) {
      let p = r.p, v = r.v;
      let landed = false;
      for (let s = 0; s < steps && !landed; s++) {
        const back = span - (s + 1) * h;
        v = addScaled(v, this.pull(p, bodies, g, back), h);
        const next = addScaled(p, v, h);
        for (const b of solid) {
          const c: V3 = [b.pos[0] - b.vel[0] * back, b.pos[1] - b.vel[1] * back, b.pos[2] - b.vel[2] * back];
          // did the step pass through the body?
          const d = sub(next, p);
          const t = clamp(dot(sub(c, p), d) / Math.max(dot(d, d), 1), 0, 1);
          const near = addScaled(p, d, t);
          if (len(sub(near, c)) > b.radius + r.size) continue;
          this.land(b, norm(sub(near, c)), r);
          landed = true;
          break;
        }
        p = next;
      }
      if (!landed && Number.isFinite(p[0]) && len(p) < 3e13) kept.push({ ...r, p, v });
    }
    this.rocks = kept;
  }

  /** A rock reaches a body: a mark, and after many of them the ground catches fire. */
  private land(body: Body, dir: V3, rock: Rock): void {
    if (body.def.kind === 'blackhole') return;
    if (isCompact(body)) {
      this.sb.flash(addScaled(body.pos, dir, body.radius), body.radius * 0.05, 0.8, 0.8);
      return;
    }
    const radius = clamp(rock.size * 26, body.radius * 0.012, body.radius * 0.07);
    if (!body.matter) this.addMark(body, dir, radius);
    this.sb.flash(addScaled(body.pos, dir, body.radius * 1.01), radius * 1.3, 0.55, 0.7);
    const hit = this.impacts.get(body) ?? { count: 0, age: 0 };
    hit.count++;
    this.impacts.set(body, hit);
    body.hurt = Math.max(body.hurt, clamp(hit.count / 160, 0, 0.5));
    // enough of them set the world alight: the surface is handed to the particles
    if (hit.count >= 40 && hit.count % 12 === 0 && body.radius > 2e5) {
      const c = this.sb.matter.clusterOf(body) ?? this.sb.matter.engage([body], this.sb.world, this.sb.gravity);
      if (c) {
        if (hit.count === 40) this.sb.linger(`storm:${body.uid}`, 3600, 600);
        const spots = [dir, ...this.marks.filter((m) => m.body === body).slice(-5).map((m) => qRotate(body.orientation, m.dir))];
        this.sb.matter.blast(c, spots.slice(0, 6).map((n) => ({ kind: FIELD.impulse, pos: addScaled(body.pos, n, body.radius * 0.93), radius: body.radius * 0.2, strength: 300, extra: 3.2e6 })), 12000);
      }
    }
  }

  private moveEmbers(span: number, dtReal: number): void {
    if (!this.embers.length) return;
    const bodies = this.attractors();
    const holes = this.sb.world.bodies.filter((b) => b.def.kind === 'blackhole');
    const steps = clamp(Math.ceil(span / 60), 1, 12);
    const h = span / steps;
    const kept: Ember[] = [];
    for (const e of this.embers) {
      let p = e.p, v = e.v;
      let gone = false;
      for (let s = 0; s < steps && !gone; s++) {
        v = addScaled(v, this.pull(p, bodies, this.sb.gravity, span - (s + 1) * h), h);
        p = addScaled(p, v, h);
        gone = holes.some((b) => len(sub(p, b.pos)) < b.radius);
      }
      e.age += dtReal;
      if (!gone && e.age < 14) kept.push({ ...e, p, v });
    }
    this.embers = kept;
  }

  private moveRings(span: number): void {
    if (!this.rings.length) return;
    const g = this.sb.gravity;
    const all = this.sb.world.bodies;
    for (const ring of this.rings) {
      const host = ring.host && ring.host.alive && all.includes(ring.host) ? ring.host : null;
      if (host) {
        ring.centre = [...host.pos];
        ring.drift = [...host.vel];
      } else {
        // the planet is gone: the grains fly on
        ring.host = null;
        ring.centre = addScaled(ring.centre, ring.drift, span);
      }
      const near = all.filter((b) => b !== host && !b.hidden && b.mass > 1e18 && len(sub(b.pos, ring.centre)) < ring.outer * 30);
      const far = host ? all.filter((b) => b !== host && !b.hidden && b.mass > 1e26 && !near.includes(b)) : [];
      const perturbed = near.some((b) => len(sub(b.pos, ring.centre)) < ring.outer * 4);
      const mu = host ? g * G * host.mass : 0;
      const period = host && mu > 0 ? 2 * Math.PI * Math.sqrt(ring.inner ** 3 / mu) : Infinity;
      let steps = Math.ceil(span / Math.min(period / 60, 900));
      if (!Number.isFinite(steps)) steps = Math.ceil(span / 600);
      const d = ring.data;
      // undisturbed grains may simply turn along their circles
      if (host && !perturbed && steps > 10) {
        const n = ring.normal;
        for (let i = 0; i < ring.count; i++) {
          if (!ring.alive[i]) continue;
          const p: V3 = [d[i * 6], d[i * 6 + 1], d[i * 6 + 2]];
          const r = len(p);
          const a = Math.sqrt(mu / (r * r * r)) * span;
          const c = Math.cos(a), s = Math.sin(a);
          const turn = (u: V3): V3 => {
            const k = dot(n, u);
            const x = cross(n, u);
            return [u[0] * c + x[0] * s + n[0] * k * (1 - c), u[1] * c + x[1] * s + n[1] * k * (1 - c), u[2] * c + x[2] * s + n[2] * k * (1 - c)];
          };
          d.set([...turn(p), ...turn([d[i * 6 + 3], d[i * 6 + 4], d[i * 6 + 5]])], i * 6);
        }
        continue;
      }
      steps = clamp(steps, 1, 14);
      const h = span / steps;
      const frame = [...near, ...far];
      // pull of other bodies on the host itself, to subtract (only tides move grains)
      const base = frame.map((b) => {
        const s = sub(b.pos, ring.centre);
        const r = len(s);
        return mul(s, (g * G * b.mass) / (r * r * r));
      });
      const damp = Math.min(1, h * 2e-7);
      for (let i = 0; i < ring.count; i++) {
        if (!ring.alive[i]) continue;
        let x = d[i * 6], y = d[i * 6 + 1], z = d[i * 6 + 2], vx = d[i * 6 + 3], vy = d[i * 6 + 4], vz = d[i * 6 + 5];
        for (let s = 0; s < steps; s++) {
          let ax = 0, ay = 0, az = 0;
          const r2 = x * x + y * y + z * z;
          const r = Math.sqrt(r2);
          if (host) {
            if (r < host.radius * 1.002) {
              ring.alive[i] = 0;
              break;
            }
            const k = -mu / (r2 * r);
            ax = x * k;
            ay = y * k;
            az = z * k;
          }
          for (let j = 0; j < frame.length; j++) {
            const b = frame[j];
            const dx = b.pos[0] - ring.centre[0] - x, dy = b.pos[1] - ring.centre[1] - y, dz = b.pos[2] - ring.centre[2] - z;
            const q2 = dx * dx + dy * dy + dz * dz;
            const q = Math.sqrt(q2);
            if (q < b.radius) {
              ring.alive[i] = 0;
              break;
            }
            const k = (g * G * b.mass) / (q2 * q);
            ax += dx * k - (host ? base[j][0] : 0);
            ay += dy * k - (host ? base[j][1] : 0);
            az += dz * k - (host ? base[j][2] : 0);
          }
          vx += ax * h;
          vy += ay * h;
          vz += az * h;
          x += vx * h;
          y += vy * h;
          z += vz * h;
        }
        if (host && mu > 0 && ring.alive[i]) {
          // grains jostling each other settle back towards circles, slowly
          const r = Math.hypot(x, y, z);
          const n = ring.normal;
          let tx = n[1] * z - n[2] * y, ty = n[2] * x - n[0] * z, tz = n[0] * y - n[1] * x;
          const tl = Math.hypot(tx, ty, tz) || 1;
          const vc = Math.sqrt(mu / r) / tl;
          tx *= vc;
          ty *= vc;
          tz *= vc;
          vx += (tx - vx) * damp;
          vy += (ty - vy) * damp;
          vz += (tz - vz) * damp;
        }
        d[i * 6] = x;
        d[i * 6 + 1] = y;
        d[i * 6 + 2] = z;
        d[i * 6 + 3] = vx;
        d[i * 6 + 4] = vy;
        d[i * 6 + 5] = vz;
      }
    }
  }

  private moveBlobs(span: number): void {
    if (!this.blobs.length || span <= 0) return;
    const bodies = this.attractors();
    const steps = clamp(Math.ceil(span / 60), 1, 20);
    const h = span / steps;
    for (const blob of this.blobs) {
      for (let s = 0; s < steps; s++) {
        blob.vel = addScaled(blob.vel, this.pull(blob.pos, bodies, this.sb.gravity, span - (s + 1) * h), h);
        blob.pos = addScaled(blob.pos, blob.vel, h);
      }
      // drag inside a body keeps it eating rather than shooting through
      for (const b of this.sb.world.bodies) {
        if (b.hidden || isCompact(b) || len(sub(blob.pos, b.pos)) > b.radius * 1.1) continue;
        const k = Math.min(1, span / 500);
        blob.vel = [blob.vel[0] + (b.vel[0] - blob.vel[0]) * k, blob.vel[1] + (b.vel[1] - blob.vel[1]) * k, blob.vel[2] + (b.vel[2] - blob.vel[2]) * k];
      }
    }
  }

  /** Antimatter destroys what it touches, and is used up doing it. */
  private annihilate(): void {
    const sb = this.sb;
    for (const blob of this.blobs) {
      for (const b of [...sb.world.bodies]) {
        if (b.hidden || b.def.kind === 'blackhole') continue;
        const d = len(sub(blob.pos, b.pos));
        if (d > blob.radius + b.radius) continue;
        blob.glow = 1;
        if (b.def.kind === 'star') {
          const bite = Math.min(blob.mass, blob.initial * 0.01);
          blob.mass -= bite;
          b.mass = Math.max(b.mass * 0.2, b.mass - bite);
          sb.flash(addScaled(b.pos, norm(sub(blob.pos, b.pos)), b.radius), blob.radius * 3, 2.2, 0.6);
          continue;
        }
        if (sb.matter.clusterOf(b) === undefined && !sb.matter.engage([b], sb.world, sb.gravity)) continue;
      }
      for (const c of sb.matter.clusters) {
        const reach = 40 * Math.max(...[...c.pieces].map((p) => p.radius), 1);
        if (len(sub(blob.pos, c.pos)) > reach) continue;
        sb.matter.blast(c, [{ kind: FIELD.annihilate, pos: blob.pos, radius: blob.radius, strength: 230, extra: 6e5 }], 12000);
        sb.flash(blob.pos, blob.radius * 1.3, 0.8, 0.3);
      }
    }
  }

  private consume(): void {
    const eaten = this.sb.matter.annihilated;
    this.sb.matter.annihilated = 0;
    if (eaten > 0 && this.blobs.length) {
      const share = eaten / this.blobs.length;
      for (const blob of this.blobs) {
        blob.mass -= share;
        blob.glow = 1;
      }
    }
    for (const blob of this.blobs) blob.radius = blob.full * Math.cbrt(Math.max(0, blob.mass / blob.initial));
    this.blobs = this.blobs.filter((b) => b.mass > b.initial * 0.03);
  }

  private moveShells(span: number): void {
    const sb = this.sb;
    for (const shell of this.shells) {
      const before = shell.radius;
      shell.radius += shell.speed * span;
      shell.age += span;
      shell.centre = addScaled(shell.centre, shell.drift, span);
      const reached = sb.world.bodies
        .filter((b) => !b.hidden && !isCompact(b) && !shell.struck.has(b.uid))
        .map((b) => ({ b, d: len(sub(b.pos, shell.centre)) }))
        .filter((x) => x.d - x.b.radius <= shell.radius && x.d + x.b.radius >= before)
        .sort((a, b) => a.d - b.d);
      for (const { b, d } of reached) {
        shell.struck.add(b.uid);
        this.strike(shell, b, d);
      }
    }
    this.shells = this.shells.filter((s) => s.radius < 80 * AU);
  }

  /** The blast reaches a world: it is heated, pushed and, close in, stripped. */
  private strike(shell: Shell, body: Body, d: number): void {
    const sb = this.sb;
    const out = norm(sub(body.pos, shell.centre));
    const flux = clamp((0.75 * AU) / Math.max(d, AU * 0.05), 0.02, 1) ** 2;
    const push = 5200 * flux;
    body.vel = addScaled(body.vel, out, push);
    body.hurt = Math.max(body.hurt, clamp(flux * 1.6, 0, 1));
    sb.thrown.add(body);
    if (body.radius > 4e5 && shell.broken < 4 && flux > 0.08) {
      const c = sb.matter.clusterOf(body) ?? sb.matter.engage([body], sb.world, sb.gravity);
      if (c) {
        shell.broken++;
        const escape = Math.sqrt((2 * G * body.mass) / body.radius);
        sb.matter.blast(
          c,
          [{ kind: FIELD.impulse, pos: addScaled(body.pos, out, -body.radius * 0.75), radius: body.radius * 1.55, strength: escape * (0.35 + 1.2 * Math.sqrt(flux)), extra: 9e6 * Math.sqrt(flux) }],
          30000,
        );
      }
    }
    body.glow = Math.max(body.glow, 2600 * Math.sqrt(flux));
    sb.flash(addScaled(body.pos, out, -body.radius), body.radius * (1.5 + 2 * flux), 1.5 + flux * 2, 2);
  }

  // ------------------------------------------------------------ drawing
  /** Where a ring's grains are drawn: their origin and the scale about it. */
  private ringFrame(ring: Ring, camera: V3, space: Space): { base: V3; f: number } {
    const host = ring.host;
    if (host) return { base: sub(host.dpos, camera), f: host.factor };
    const at = space.toDisplay(ring.centre);
    const rim = space.toDisplay(addScaled(ring.centre, space.axes().right, ring.outer));
    return { base: sub(at, camera), f: len(sub(rim, at)) / ring.outer };
  }

  /** Grains, rocks and beads of gas: simulated here, not in the particle solver. */
  get dotCount(): number {
    let n = this.rocks.length + this.embers.length;
    for (const ring of this.rings) for (let i = 0; i < ring.count; i++) n += ring.alive[i];
    return n;
  }

  /** The particle view: one dot for each of them. */
  dots(batch: SpriteBatch, camera: V3, space: Space): void {
    const put = (x: number, y: number, z: number, c: V3) => batch.add(SPRITE.glow, x, y, z, 0, c[0], c[1], c[2], 0.85, 2.3);
    for (const r of this.rocks) {
      const d = sub(space.toDisplay(r.p), camera);
      put(d[0], d[1], d[2], [0.68, 0.55, 1.0]);
    }
    for (const ring of this.rings) {
      const { base, f } = this.ringFrame(ring, camera, space);
      const d = ring.data;
      for (let i = 0; i < ring.count; i++) if (ring.alive[i]) put(base[0] + d[i * 6] * f, base[1] + d[i * 6 + 1] * f, base[2] + d[i * 6 + 2] * f, [0.35, 0.93, 0.93]);
    }
    for (const e of this.embers) {
      const d = sub(space.toDisplay(e.p), camera);
      put(d[0], d[1], d[2], [0.92, 0.92, 0.92]);
    }
  }

  sprites(batch: SpriteBatch, camera: V3, space: Space): void {
    const rel = (p: V3): V3 => sub(p, camera);
    const right = space.axes().right;
    const scaleAt = (p: V3, r: number): number => len(sub(space.toDisplay(addScaled(p, right, r)), space.toDisplay(p)));

    for (const r of this.rocks) {
      const d = rel(space.toDisplay(r.p));
      const near = len(d);
      const colour: V3 = r.ice ? [0.74, 0.8, 0.9] : [0.33, 0.27, 0.22];
      batch.add(SPRITE.rock, d[0], d[1], d[2], Math.min(r.size * 6, near * 0.016), colour[0], colour[1], colour[2], 0.92, 1.7, r.seed);
    }
    for (const ring of this.rings) {
      const host = ring.host;
      const { base, f } = this.ringFrame(ring, camera, space);
      const size = (host ? host.radius : ring.inner) * (ring.tone ? 0.0075 : 0.0065) * f;
      const c: V3 = ring.tone ? [0.52, 0.45, 0.34] : ring.ice ? [0.8, 0.83, 0.88] : [0.55, 0.45, 0.36];
      const d = ring.data;
      // a planet's own ring seen from afar reads as a smooth sheet, as the
      // whole planet drew it; only close by do the separate pieces show
      const smooth = ring.tone !== null;
      // grains are spread thinner in the faint bands: size patches for the dense one
      const spacing = Math.sqrt((Math.PI * (ring.outer ** 2 - ring.inner ** 2)) / ring.count / 1.3) * f;
      const near = size * space.pixelAngle ** -1 / 5;
      const sun = smooth ? this.sb.world.bodies.find((b) => b.def.kind === 'star' && !b.hidden) : undefined;
      const toSun = host && sun ? norm(sub(sun.pos, ring.centre)) : null;
      const haze: [number, number, number, number] = [ring.normal[0], ring.normal[1], ring.normal[2], 1];
      for (let i = 0; i < ring.count; i++) {
        if (!ring.alive[i]) continue;
        const tone = ring.tone ? ring.tone[i] : 0.75 + 0.5 * ((i * 0.6180339) % 1);
        const x = base[0] + d[i * 6] * f, y = base[1] + d[i * 6 + 1] * f, z = base[2] + d[i * 6 + 2] * f;
        if (smooth && x * x + y * y + z * z > near * near) {
          haze[3] = 1;
          if (toSun && host) {
            const px = d[i * 6], py = d[i * 6 + 1], pz = d[i * 6 + 2];
            const along = px * toSun[0] + py * toSun[1] + pz * toSun[2];
            if (along < 0 && px * px + py * py + pz * pz - along * along < host.radius * host.radius) haze[3] = 0.06;
          }
          // darker and browner in the thin inner ring, cream in the dense one
          const t2 = tone * tone;
          // where the grains are sparse each patch is larger and thinner, so no rows show
          const share = host ? Math.max(band(Math.hypot(d[i * 6], d[i * 6 + 1], d[i * 6 + 2]) / host.radius)[0], 0.3) : 1;
          batch.add(SPRITE.haze, x, y, z, (spacing * 1.3) / Math.sqrt(share), 0.34 * t2 + 0.03, 0.29 * t2 + 0.02, 0.22 * t2 + 0.015, (0.14 + 0.28 * tone) * (0.6 + 0.4 * share), 1.1, 0, haze);
        } else batch.add(SPRITE.rock, x, y, z, size * (0.6 + ((i * 0.754877) % 1)), c[0] * tone, c[1] * tone, c[2] * tone, 1, 1.15, i % 97);
      }
    }
    for (const m of this.marks) {
      const b = m.body;
      if (b.hidden) continue;
      const n = qRotate(b.orientation, m.dir);
      const at = rel(addScaled(b.dpos, n, b.drawn * 1.0015));
      const radius = m.radius * (b.drawn / b.radius);
      batch.add(SPRITE.scorch, at[0], at[1], at[2], radius, 0.05, 0.035, 0.03, 0.82, 0, m.seed, n);
      const heat = Math.exp(-m.age / 5);
      if (heat > 0.03) batch.add(SPRITE.ember, at[0] * 0.9999, at[1] * 0.9999, at[2] * 0.9999, radius * 0.8, 3.2, 1.15, 0.3, heat, 0, m.seed, n);
    }
    for (const blob of this.blobs) {
      const d = rel(space.toDisplay(blob.pos));
      const r = Math.max(scaleAt(blob.pos, blob.radius), len(d) * 0.004);
      batch.add(SPRITE.glow, d[0], d[1], d[2], r * 2.4, 0.6, 0.85, 1.4, 0.55 + 0.45 * blob.glow, 6);
      batch.add(SPRITE.glow, d[0], d[1], d[2], r, 2.2, 2.6, 3.4, 0.9, 3);
    }
    for (const shell of this.shells) {
      const centre = space.toDisplay(shell.centre);
      const radius = scaleAt(shell.centre, shell.radius);
      const d = rel(centre);
      const fade = clamp(1.3 - shell.radius / (45 * AU), 0.12, 1);
      // the seed slot carries the wall's thickness as a share of the radius
      batch.add(SPRITE.shell, d[0], d[1], d[2], radius, 1.6, 0.85, 0.55, fade, 0, 0.055);
    }
    for (const flash of this.sb.flashes) {
      const d = rel(space.toDisplay(flash.pos));
      const k = flash.age / flash.life;
      const r = Math.max(scaleAt(flash.pos, flash.radius), len(d) * 0.006) * (0.45 + 0.9 * Math.min(1, flash.age * 6));
      const s = Math.min(2, flash.strength) * (1 - k) * (1 - k);
      batch.add(SPRITE.glow, d[0], d[1], d[2], r * 2, 1.5, 0.85, 0.45, s * 0.55, 3);
      batch.add(SPRITE.glow, d[0], d[1], d[2], r * 0.55, 4.0, 3.0, 2.0, s, 2);
    }
    if (this.paint) {
      const p = this.paint;
      const radius = scaleAt(p.anchor, p.spacing) * 0.72;
      for (let i = 0; i < p.points.length; i++) {
        const d = rel(space.toDisplay(p.points[i]));
        const tone = 0.8 + 0.4 * ((i * 0.6180339) % 1);
        batch.add(SPRITE.rock, d[0], d[1], d[2], radius, 0.55 * tone, 0.42 * tone, 0.32 * tone, 0.55, 1, i % 89);
      }
    }
    for (const e of this.embers) {
      const d = rel(space.toDisplay(e.p));
      const fade = Math.min(1, (14 - e.age) / 3);
      batch.add(SPRITE.glow, d[0], d[1], d[2], len(d) * 0.0052, 3.2, 1.7, 0.6, 0.5 * fade, 2.2, e.seed);
    }
    for (const r of this.ripples) {
      const b = r.body;
      const at = rel(addScaled(b.dpos, r.dir, b.drawn * 1.002));
      batch.add(SPRITE.ripple, at[0], at[1], at[2], b.drawn * (0.05 + 0.4 * r.age), 2.6, 1.9, 1.0, 1 - r.age / 1.8, 0, 0, r.dir);
    }
    // black holes: the glow of what they are swallowing
    for (const b of this.sb.world.bodies) {
      if (b.def.kind !== 'blackhole' || b.hidden) continue;
      const d = rel(b.dpos);
      batch.add(SPRITE.glow, d[0], d[1], d[2], b.drawn * 2.3, 1.1, 0.55, 0.2, 0.04 + 0.32 * clamp(this.sb.feeding(b), 0, 1), 0);
    }
  }
}
