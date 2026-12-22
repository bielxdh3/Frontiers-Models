// The last ten seconds once more, slowly, while the camera goes wherever it likes.
//
// While the sandbox runs, everything in it is noted several times a second: particles, ring grains and the wounds of
// skins on the graphics card (see sim/record.ts), bodies and sparks here. The replay puts a second cast on the stage,
// made from those notes. The living bodies, their matter and their clock wait untouched until it is over.
import type { RingSet } from '../sim/rings.ts';
import { type V3, clamp, damp, lerp, len, mul, qAxis, qConj, qMul, qNorm, qSlerp, sat } from '../math.ts';
import { type Instant, type Range, Recorder, type ShownShell } from '../sim/record.ts';
import { type Adrift, BLOCK, type Domain, type Relic, type Resting, type Shell, type Tracked } from '../sim/matter.ts';
import { GRAINS, ROWS } from '../sim/rings.ts';
import { MAX_ROOTS } from '../sim/wgsl.ts';
import type { App } from './app.ts';
import type { Things } from './happenings.ts';
import type { Sandbox } from './sandbox.ts';
import type { Cluster } from './scale.ts';
import { type Body, World } from './world.ts';

/** seconds kept, how fast they are shown again, and room for particles in bytes */
export const KEEP = 10.4, SLOW = 1 / 3, ROOM = 170e6;

interface State {
  seen: number; layout: number; time: number; jd: number; beltGone: boolean; origin: V3; rate: number; alive: number;
  bodies: Body[]; domains: Domain[]; resting: Resting[]; adrift: Adrift[]; relics: (Relic | undefined)[]; shells: { s: Shell; owner: number; rest: boolean; side: number }[];
  clusters: { main: number; members: number[]; extent: number; weight: number }[]; rings: (RingSet & { at: { pos: V3; vel: V3 } })[]; belt: (RingSet & { at: { pos: V3; vel: V3 } }) | null; things: Things; flares: Sandbox['flares'];
}
interface Shot { i: Instant; s: State }
const v = (a: V3): V3 => [a[0], a[1], a[2]];
/** A smooth way between two places whose velocities are known. */
function curve(p: V3, u: V3, q: V3, w: V3, h: number, f: number): V3 { const f2 = f * f, f3 = f2 * f, a = 2 * f3 - 3 * f2 + 1, b = (f3 - 2 * f2 + f) * h, c = 3 * f2 - 2 * f3, d = (f3 - f2) * h; return [p[0] * a + u[0] * b + q[0] * c + w[0] * d, p[1] * a + u[1] * b + q[1] * c + w[1] * d, p[2] * a + u[2] * b + q[2] * c + w[2] * d]; }
const mix = (a: V3, b: V3, f: number): V3 => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];

export class Replay {
  readonly rec: Recorder; private shots: Shot[] = []; private last: State | null = null; private seen = 0; private due = 0;
  active = false; playing = true; /** place in the recorded seconds */ t = 0; private rest = 0; clusters: Cluster[] = []; private saved: { restore: () => void } | null = null;
  // the second cast
  private world = new World(); private cast = new Map<number, Body>(); private groups = new Map<number, Domain>(); private skins = new Map<Shell, { shell: Shell; out: GPUBuffer; used: number }>(); private outs: GPUBuffer[] = []; private turn = 0;
  constructor(private app: App, private sb: Sandbox, rec: Recorder) { this.rec = rec; const M = sb.matter; M.onLayout = (enc) => this.close(enc); M.onForget = () => this.forget(); }

  // ---------------------------------------------------------------- taking notes
  /** seconds that can be seen again */
  get length() { return this.shots.length > 1 ? this.shots[this.shots.length - 1].s.seen - this.shots[0].s.seen : 0; }
  get ready() { return this.length > 0.8; }
  forget() { for (const s of this.shots.splice(0)) this.rec.release(s.i); this.rec.forget(); this.last = null; this.sb.matter.memory = null; this.due = 0; }
  /** Called once per frame when everything has moved. Seconds in which time stood still are not counted. */
  note(enc: GPUCommandEncoder, dt: number, done: number, clusters: Cluster[]) {
    const M = this.sb.matter; this.rec.begin(); if (this.last && this.last.layout !== M.layout) this.close(enc); if (done <= 0 && this.last) { this.last = this.state(clusters); return; }
    this.seen += dt; const s = (this.last = this.state(clusters)); if (this.seen >= this.due || this.shots.length === 0 || this.shots[this.shots.length - 1].i.layout !== M.layout) this.shoot(enc, s);
    while (this.shots.length > 2 && this.shots[1].s.seen < this.seen - KEEP) this.rec.release(this.shots.shift()!.i); M.memory = { now: this.seen, oldest: this.shots[0]?.s.seen ?? this.seen };
  }
  /** The particles are about to be laid out anew: note the old arrangement as it was last seen, so that no moment is missing. */
  private close(enc: GPUCommandEncoder) { const s = this.last, n = this.shots[this.shots.length - 1]; if (this.active || !s || !n || n.s.seen >= s.seen || s.seen === 0) return; this.shoot(enc, s); }
  private shoot(enc: GPUCommandEncoder, s: State) {
    const ranges: Range[] = s.domains.filter((D) => D.end > D.start).map((D) => ({ at: D.start, count: D.end - D.start, scale: D.scale, id: -D.id, bank: 0 })); let at = ranges.reduce((a, r) => Math.max(a, r.at + r.count), 0);
    for (const A of s.adrift) { const n = Math.ceil(A.count / BLOCK) * BLOCK; if (at + n > MAX_ROOTS * BLOCK) continue; ranges.push({ at, count: A.count, scale: Math.max(A.near?.radius ?? 6, 1e-3), id: A.id, bank: A.start }); at += n; }
    const i = this.rec.take_(enc, { time: s.time, seen: s.seen, ranges, shells: s.shells.map((x) => x.s), calm: (k) => { const r = s.rings.find((x) => x.index === k); return !!r && r.calm > 0.9995 && !r.domain; } }); i.layout = s.layout; this.shots.push({ i, s }); this.due = s.seen + Math.max(1 / 16, (KEEP * at * 16) / ROOM);
  }
  /** Bodies, groups, rings and sparks, copied. What is only ever replaced as a whole may be shared. */
  private state(clusters: Cluster[]): State {
    const { app, sb } = this, M = sb.matter, w = sb.world, ring = (r: RingSet) => ({ ...r, phase: r.phase.slice(), at: { pos: v(r.frame.pos), vel: v(r.frame.vel) } });
    return { seen: this.seen, layout: M.layout, time: w.time, jd: w.jd, beltGone: w.beltGone, origin: v(w.origin), rate: app.clock.rate, alive: M.alive, bodies: w.bodies.map((b) => ({ ...b, ring: b.ring && { ...b.ring } })), domains: M.domains.map((D) => ({ ...D, org: v(D.org), vel: v(D.vel), pieces: [], clumps: [], bodies: D.bodies.map((t) => ({ ...t })) })), resting: M.resting.map((r) => ({ ...r })), adrift: M.adrift.map((a) => ({ ...a, org: v(a.org), vel: v(a.vel) })), relics: M.relics.map((r) => r && { ...r, cuts: [...r.cuts] }),
      shells: M.shells.filter((s) => s.visible && !s.fresh).map((s) => ({ s, owner: s.owner.id, rest: !('pieces' in s.owner), side: s.side })), clusters: clusters.map((c) => ({ main: c.main.uid, members: [...c.members].map((b) => b.uid), extent: c.extent, weight: c.weight })), rings: app.rings.sets.map(ring), belt: app.rings.belt && ring(app.rings.belt), things: sb.things.note(), flares: sb.flares.map((f) => ({ ...f })) };
  }

  // ---------------------------------------------------------------- on and off
  start(): boolean {
    if (this.active || !this.ready) return false; const { app, sb } = this, M = sb.matter, R = app.rings, cam = app.cam, world = app.world, anchor = cam.anchor, view = { ...cam, offset: v(cam.offset), up: v(cam.up), q: [...cam.q] as typeof cam.q, shift: [...cam.shift] as [number, number], lead: [...cam.lead] as [number, number] };
    const domains = [...M.domains], resting = [...M.resting], adrift = [...M.adrift], relics = [...M.relics], shells = M.shells, alive = M.alive, sets = R.sets, belt = R.belt, things = sb.things.swap(null), flares = sb.flares, left = app.input.left, scale = app.scale.save(), rate = app.clock.rate, selected = app.selected;
    this.saved = { restore: () => {
      M.domains.splice(0, Infinity, ...domains); M.resting.splice(0, Infinity, ...resting); M.adrift.splice(0, Infinity, ...adrift); relics.forEach((r, i) => { M.relics[i] = r; }); M.shells = shells; M.alive = alive; R.sets = sets; R.belt = belt; sb.things.swap(things); sb.flares = flares; app.world = sb.world = world; app.input.left = left; app.clock.rate = rate; app.selected = selected;
      const keys = cam.keys; Object.assign(cam, view); cam.keys = keys; cam.anchor = anchor; cam.flight = null; if (cam.mode === 'flight') cam.mode = 'orbit'; app.scale.drawn.clear(); app.scale.restore(scale);
    } };
    this.active = true; this.playing = true; this.rest = 0; this.t = this.shots[0].s.seen; app.input.left = null; cam.flight = null; if (cam.mode === 'flight') cam.mode = 'orbit'; cam.auto = null; M.shells = []; this.cast.clear(); this.groups.clear();
    app.matterView.other(this.rec); app.ringView.use(this.rec); this.stage(0, 0); app.world = sb.world = this.world; app.scale.drawn.clear(); cam.anchor = anchor ? (this.world.byUid(anchor.uid) ?? null) : null; if (anchor && !cam.anchor) { cam.offset = [...view.offset] as V3; const n = this.world.bodies[0]; if (n) cam.anchor = n; } return true;
  }
  /** Back to the present: exactly the scene that was left, seen from where it was left. */
  stop() { if (!this.active) return; this.active = false; this.saved?.restore(); this.saved = null; this.app.matterView.other(null); this.app.ringView.use(null); for (const s of this.skins.values()) this.outs.push(s.out); this.skins.clear(); this.clusters = []; }
  toggle() { if (this.playing) this.playing = false; else { this.playing = true; if (this.place >= 1) this.t = this.shots[0].s.seen; } }
  /** 0..1 through the recorded seconds */
  get place() { return this.length > 0 ? sat((this.t - this.shots[0].s.seen) / this.length) : 0; }
  seek(p: number) { this.t = this.shots[0].s.seen + sat(p) * this.length; this.rest = 0; }

  /** One frame of the past. */
  play(enc: GPUCommandEncoder, dt: number) {
    const L = this.shots, end = L[L.length - 1].s.seen; if (this.playing) { this.t += dt * SLOW; if (this.t >= end) { this.t = end; if ((this.rest += dt) > 1.4) { this.rest = 0; this.t = L[0].s.seen; } } }
    const lead = this.app.cam.lead; lead[0] = damp(lead[0], 0, 0.5, dt); lead[1] = damp(lead[1], 0, 0.5, dt); // nobody directs the view now
    let k = 0; while (k + 2 < L.length && L[k + 1].s.seen <= this.t) k++; const B = L[k], C = L[k + 1], f = sat((this.t - B.s.seen) / Math.max(C.s.seen - B.s.seen, 1e-6)); this.rec.begin(); this.stage(k, f);
    const shells: ShownShell[] = this.sb.matter.shells.map((s) => { const o = [...this.skins.entries()].find(([, x]) => x.shell === s)!, live = 'pieces' in s.owner, D = s.owner as Domain, R = s.owner as Resting; return { mark: B.i.marks.find((m) => m.shell === o[0])!, relic: s.relic, side: s.side, lo: s.owner.start, hi: live ? D.end : R.start + R.count, live, out: s.buf }; });
    this.rec.show(enc, L[k - 1]?.i ?? null, B.i, C?.i ?? null, L[k + 2]?.i ?? null, f, this.sb.matter.resting.map((r) => ({ start: r.start, count: r.count, id: r.id })), shells);
    const now = { time: this.world.time, seen: this.t }, sets = [...B.s.rings, ...(B.s.belt ? [B.s.belt] : [])].map((r) => ({ index: r.index, normal: r.normal, gm: Math.max(r.gm, 0), inner: r.inner, outer: r.outer, count: r.phase.length ? GRAINS : r.alive, rows: r.phase.length ? r.phase.map((p, i) => { const g = (i + 0.5) / ROWS, d = Math.sqrt(r.inner * r.inner * (1 - g) + r.outer * r.outer * g); return p + Math.sqrt(Math.max(r.gm, 0) / d ** 3) * (now.time - B.s.time); }) : null }));
    this.rec.showRings(enc, B.i, C?.i ?? null, now, sets, (index, after) => { for (const s of L) { const g = s.i.grains[index]; if (g && g.seen > after) return g; } return null; });
    this.app.matterView.alt!.n = B.i.total;
  }

  /** Puts bodies and groups where they were, `f` of the way from one note to the next. */
  private stage(k: number, f: number) {
    const B = this.shots[k].s, C = this.shots[k + 1]?.s, i = this.shots[k].i, { sb, app } = this, M = sb.matter, h = C ? C.time - B.time : 0, w = this.world, cast = this.cast, dt = C ? (C.seen - B.seen) * f : 0;
    w.time = B.time + h * f; w.jd = B.jd; w.beltGone = B.beltGone; w.origin = B.origin; app.clock.rate = B.rate;
    const later = new Map((C?.bodies ?? []).map((b) => [b.uid, b])), who = (b: Body | null): Body | null => (b ? (cast.get(b.uid) ?? null) : null); w.bodies = [];
    for (const b of B.bodies) {
      let o = cast.get(b.uid); if (!o) cast.set(b.uid, (o = { ...b })); Object.assign(o, b); const c = later.get(b.uid); w.bodies.push(o); if (!c || f <= 0) continue; o.pos = curve(b.pos, b.vel, c.pos, c.vel, h, f); o.vel = mix(b.vel, c.vel, f);
      // the body goes on turning as it did; what is left over at the next note is spread evenly
      const s = len(b.omega), turned = (q: Body['q'], t: number) => (s > 0 ? qMul(qAxis(mul(b.omega, 1 / s), (s * t) % (2 * Math.PI)), q) : q), off = qMul(c.q, qConj(turned(b.q, h))); o.q = qNorm(qMul(qSlerp([0, 0, 0, 1], off, f), turned(b.q, h * f)));
      o.radius = lerp(b.radius, c.radius, f); o.mass = lerp(b.mass, c.mass, f); o.presence = lerp(b.presence, c.presence, f); o.heat = lerp(b.heat, c.heat, f); o.frost = lerp(b.frost, c.frost, f); o.lum = lerp(b.lum, c.lum, f); o.starTemp = lerp(b.starTemp, c.starTemp, f);
    }
    M.domains.splice(0, Infinity, ...B.domains.map((D) => {
      const E = C?.domains.find((x) => x.id === D.id); let o = this.groups.get(D.id); if (!o) this.groups.set(D.id, (o = { ...D })); Object.assign(o, D); if (E) { o.org = curve(D.org, D.vel, E.org, E.vel, h, f); o.vel = mix(D.vel, E.vel, f); }
      o.bodies = D.bodies.map((t): Tracked => { const e = E?.bodies.find((x) => x.body.uid === t.body.uid), b = who(t.body)!, n: Tracked = { ...t, body: b }; if (e) { n.c = curve(t.c, t.v, e.c, e.v, h, f); n.v = mix(t.v, e.v, f); n.R = lerp(t.R, e.R, f); n.round = lerp(t.round, e.round, f); n.glow = lerp(t.glow, e.glow, f); n.hot = mix(t.hot, e.hot, f); } b.pos = [o!.org[0] + n.c[0], o!.org[1] + n.c[1], o!.org[2] + n.c[2]]; b.vel = [o!.vel[0] + n.v[0], o!.vel[1] + n.v[1], o!.vel[2] + n.v[2]]; return n; }); return o;
    }));
    M.resting.splice(0, Infinity, ...B.resting.map((r) => ({ ...r, body: who(r.body) ?? r.body, coolAt: r.coolAt + h * f }))); M.alive = B.alive; B.relics.forEach((r, j) => { M.relics[j] = r; });
    M.adrift.splice(0, Infinity, ...B.adrift.flatMap((a) => { const p = i.ranges.find((x) => x.id === a.id), e = C?.adrift.find((x) => x.id === a.id); return p ? [{ ...a, near: who(a.near), start: p.at, org: e ? curve(a.org, a.vel, e.org, e.vel, h, f) : a.org, moved: true }] : []; }));
    // skins, fitted to the replayed particles in buffers of their own
    this.turn++; M.shells = B.shells.flatMap((x) => {
      if (!i.marks.some((m) => m.shell === x.s)) return []; const owner = x.rest ? M.resting.find((r) => r.id === x.owner) : M.domains.find((D) => D.id === x.owner), relic = B.relics[x.s.relic.slot]; if (!owner || !relic?.tpl || relic.uid !== x.s.relic.uid) return []; let o = this.skins.get(x.s);
      if (!o) { const size = relic.tpl.skin.verts * 64, n = this.outs.findIndex((b) => b.size === Math.ceil(size / 16) * 16), out = n >= 0 ? this.outs.splice(n, 1)[0] : app.gpu.device.createBuffer({ label: 'replay-skin', size: Math.ceil(size / 16) * 16, usage: 0x80 | 0x4 | 0x8 }); o = { out, used: 0, shell: { relic, owner, side: x.side, buf: out, uni: out, fresh: false, done: true, left: 0, visible: true, groups: new Map() } }; this.skins.set(x.s, o); }
      o.used = this.turn; o.shell.relic = relic; o.shell.owner = owner; o.shell.side = x.side; return [o.shell];
    }); for (const [s, o] of this.skins) if (o.used < this.turn - 90) { this.skins.delete(s); this.outs.push(o.out); if (this.outs.length > 8) this.outs.shift()!.destroy(); }
    const ring = (r: State['rings'][number], e: State['rings'][number] | null | undefined): RingSet => { const at = e && e.key === r.key ? { pos: curve(r.at.pos, r.at.vel, e.at.pos, e.at.vel, h, f), vel: r.at.vel } : r.at; return { ...r, host: who(r.host), domain: r.domain ? (M.domains.find((D) => D.id === r.domain!.id) ?? null) : null, frame: at }; };
    app.rings.sets = B.rings.map((r) => ring(r, C?.rings.find((x) => x.index === r.index))); app.rings.belt = B.belt && ring(B.belt, C?.belt); sb.flares = B.flares.flatMap((x) => { const b = who(x.b); return b ? [{ ...x, b, age: x.age + dt }] : []; }); sb.things.recall(B.things, C?.things ?? null, h, f, dt, who);
    this.clusters = B.clusters.flatMap((c) => { const m = cast.get(c.main), e = C?.clusters.find((x) => x.main === c.main); return m ? [{ main: m, members: new Set(c.members.map((u) => cast.get(u)).filter((b): b is Body => !!b)), extent: lerp(c.extent, e?.extent ?? c.extent, f), weight: clamp(lerp(c.weight, e?.weight ?? c.weight, f), 0, 1) }] : []; });
  }
}
