// Computer drivers. They see the racing line, the road edges and the other cars, and they act only through the same four controls as the player.
import { Rng, clamp, lerp, ringDiff, sat, smooth } from '../core/math.ts';
import { Vehicle } from '../physics/vehicle.ts';
import type { PhysicsWorld } from '../physics/world.ts';
import type { RacingLine } from './line.ts';
import type { Frame } from '../world/track.ts';

export type Difficulty = 'easy' | 'normal' | 'hard';
/** pace: share of the speed profile; spread: difference between the quickest and slowest rival; bold: willingness to dive into a gap */
export const LEVELS: Record<Difficulty, { pace: number; spread: number; /** throttle on the straights */ power: number; bold: number; nitro: number; react: [number, number] }> = {
  easy: { pace: 0.775, spread: 0.050, power: 0.86, bold: 0.35, nitro: 0.25, react: [0.35, 0.8] }, normal: { pace: 0.850, spread: 0.050, power: 0.95, bold: 0.65, nitro: 0.6, react: [0.22, 0.55] }, hard: { pace: 0.920, spread: 0.040, power: 1, bold: 1, nitro: 1, react: [0.12, 0.32] },
};
const WIDE = 2.25; // centre distance at which two cars pass each other without touching

export class Driver {
  car: number; pace: number; bold: number; nitroUse: number; react: number; power: number; shift = 0; want = 0; mode: 'line' | 'pass' | 'follow' | 'yield' = 'line'; target = -1; side = 0; private hold = 0; private g: Rng; private mood = 0; private moodT = 0; private P: PhysicsWorld; private L: RacingLine; private boost = false; limit = 1;
  constructor(P: PhysicsWorld, L: RacingLine, car: number, o: { pace: number; bold: number; nitro: number; react: number; power?: number; seed: string }) { this.P = P; this.L = L; this.car = car; this.pace = o.pace; this.bold = o.bold; this.nitroUse = o.nitro; this.react = o.react; this.power = o.power ?? 1; this.g = new Rng(o.seed); }
  /** Field of rivals for one race: quick ones start behind slower ones, so there is something to watch. */
  static field(P: PhysicsWorld, L: RacingLine, cars: number[], level: Difficulty, seed: string) { const D = LEVELS[level], g = new Rng(seed + level); return cars.map((c, i) => new Driver(P, L, c, { pace: D.pace + D.spread * (i / Math.max(1, cars.length - 1) - 0.5) + g.spread() * 0.006, bold: D.bold * g.range(0.85, 1.1), nitro: D.nitro, react: g.range(...D.react), power: D.power, seed: seed + c })); }
  static autopilot(P: PhysicsWorld, L: RacingLine, car: number, pace = 0.97) { return new Driver(P, L, car, { pace, bold: 1, nitro: 1, react: 0.1, seed: 'auto' + car }); }

  /** Curvature of the lane this car will really take: racing line plus shift, bounded by the road edge. */
  private fr = [0, 0, 0, 0].map(() => ({}) as Frame);
  private laneCurv(s: number) { const T = this.P.track, L = this.L, F = this.fr[3]; let ax = 0, az = 0, bx = 0, bz = 0, cx = 0, cz = 0; for (let i = 0; i < 3; i++) { const q = s - 6 + i * 6, f = T.frame(q, F), t = clamp(L.offset(q) + this.shift, -(f.hw - 1.05), f.hw - 1.05); ax = bx; az = bz; bx = cx; bz = cz; cx = f.x + f.rx * t; cz = f.z + f.rz * t; } const x1 = bx - ax, z1 = bz - az, x2 = cx - bx, z2 = cz - bz, l1 = Math.sqrt(x1 * x1 + z1 * z1), l2 = Math.sqrt(x2 * x2 + z2 * z2); return Math.abs(Math.asin(clamp((x1 * z2 - z1 * x2) / (l1 * l2), -1, 1))) / ((l1 + l2) / 2); }
  update(dt: number, go: number) {
    const P = this.P, L = this.L, T = P.track, N = T.length, c = P.cars[this.car], st = P.state[this.car], v = Math.max(c.speed, 0), f = T.frame(st.s, this.fr[0]), edge = f.hw - 1.05; if (go < this.react) { c.ctl.throttle = 0.6; c.ctl.brake = 0; c.ctl.steer = 0; c.ctl.nitro = false; return; }
    if ((this.moodT -= dt) < 0) { this.moodT = this.g.range(2.5, 6); this.mood = this.g.spread() * 0.014; }
    // --- who is around -------------------------------------------------------------------------------------
    let cap = 99, ahead = -1, gapA = 1e9; const base = (s: number) => L.offset(s); let push = 0, beside = false;
    for (let j = 0; j < P.cars.length; j++) { if (j === this.car) continue; const o = P.state[j], w = P.cars[j], ds = ringDiff(o.s, st.s, N); if (ds < -9 || ds > 70) continue; const dv = v - w.speed, len = 4.6; if (Math.abs(ds) < 5.6) { beside = true; const d = st.t - o.t, need = WIDE + 0.25; if (Math.abs(d) < need) push += (d >= 0 ? 1 : -1) * (need - Math.abs(d)) * smooth(5.6, 3.2, Math.abs(ds)); continue; } if (ds > 0 && ds - len < gapA && ds - len < 5 + v * 0.55 + Math.max(0, dv) * 1.5) { ahead = j; gapA = ds - len; } }
    const sOff = base(st.s + 6 + v * 0.35); this.hold -= dt;
    if (ahead >= 0) {
      const o = P.state[ahead], w = P.cars[ahead], dv = v - w.speed, myLane = clamp(sOff + this.shift, -edge, edge), blocks = Math.abs(myLane - o.t) < WIDE - 0.15 || Math.abs(st.t - o.t) < WIDE - 0.35;
      const right = edge - o.t, left = o.t + edge, look = st.s + gapA + 25 + v * 0.7, kc = L.curv(look), quicker = dv > 0.3 || gapA < 11;
      const ok = (d: number) => { const lane = o.t + d * WIDE; for (let j = 0; j < P.cars.length; j++) { if (j === this.car || j === ahead) continue; const q = P.state[j], ds = ringDiff(q.s, st.s, N); if (ds > -6.5 && ds < gapA + 9 && Math.abs(q.t - lane) < WIDE - 0.35) return false; } return (d > 0 ? right : left) > WIDE - 0.12; };
      if (blocks) {
        if (this.mode !== 'pass' || this.target !== ahead || this.hold <= 0 || !ok(this.side)) { const r = ok(1), l = ok(-1), tight = Math.abs(kc) > 1 / 60 && gapA > 6 && this.bold < 0.9; if (quicker && !tight && (r || l)) { const inside = Math.sign(kc) || 0, score = (d: number) => (d > 0 ? right : left) + (d === inside ? 1.6 * smooth(1 / 200, 1 / 50, Math.abs(kc)) : 0) - Math.abs(o.t + d * WIDE - st.t) * 0.55; this.side = r && l ? (score(1) > score(-1) ? 1 : -1) : r ? 1 : -1; this.mode = 'pass'; this.target = ahead; this.hold = 1.6; } else { this.mode = 'follow'; this.target = ahead; } }
      } else if (this.mode === 'follow') this.mode = 'line';
      if (this.mode === 'pass' && this.target === ahead) { this.want = clamp(o.t + this.side * (WIDE + 0.15), -edge, edge) - sOff; if (Math.abs(st.t - o.t) < WIDE - 0.55 && gapA < 2.5 + Math.max(0, dv) * 0.75) cap = Math.min(cap, w.speed + Math.max(0, gapA - 0.6) * 0.8); } // not clear yet: do not run into the bumper
      else if (this.mode === 'follow') { const safe = 1.2 + v * 0.10; cap = Math.min(cap, w.speed + (gapA - safe) * 0.75); this.want *= 0.97; }
    } else { if (this.mode === 'pass' && this.hold < -0.35 || this.mode === 'follow') { this.mode = 'line'; this.target = -1; } if (this.mode === 'line') this.want = 0; }
    const speedLat = 1.3 + smooth(5, 20, v) * (1.8 + 1.5 * this.bold); this.shift += clamp(this.want + push * 1.4 - this.shift, -speedLat * dt, speedLat * dt);
    // --- steering: pure pursuit on the shifted line, with understeer compensation -----------------------------
    const la = 5 + v * 0.42, sl = st.s + la, F = T.frame(sl, this.fr[1]), lane = clamp(base(sl) + this.shift, -(F.hw - 1.05), F.hw - 1.05), tx = F.x + F.rx * lane - c.px, tz = F.z + F.rz * lane - c.pz, hd = c.heading, lat = tx * Math.cos(hd) + tz * Math.sin(hd), k = 2 * lat / (tx * tx + tz * tz), need = Math.atan(c.spec.wheelbase * k) + k * v * v * 0.0032; c.ctl.steer = clamp(need / Vehicle.maxSteer(v), -1, 1);
    // --- speed: profile ahead, corrected for a tighter line, traffic and grip that is already used up ------------
    const s1 = st.s + v * 0.12 + 1, kk = L.curv(s1), off = this.shift * Math.sign(kk), tighter = off > 0 ? 1 - Math.min(0.10, off * 0.020) * smooth(1 / 200, 1 / 60, Math.abs(kk)) : 1; let vt = L.brakeSpeed(s1) * (this.pace + this.mood) * tighter * this.limit; if (Math.abs(this.shift) > 0.35) for (const d of [0, 9, 19, 31, 46]) { const vk = Math.sqrt(13.1 / Math.max(this.laneCurv(s1 + d), 1e-4)); vt = Math.min(vt, Math.sqrt(vk * vk + 17 * d) * (this.pace + this.mood)); } if (beside && Math.abs(kk) > 1 / 110) vt *= 0.965; const stray = Math.abs(st.t) - f.hw; if (stray > -0.4) vt *= lerp(0.93, 0.62, sat(stray / 3)); vt = Math.min(vt, Math.max(cap, 2)); const e = vt - v;
    let thr = e > 0 ? Math.min(1, e * 0.6 + 0.25) : 0, brk = e < -0.4 ? Math.min(1, -e * 0.28) : 0; const slip = Math.abs(c.beta); if (slip > 0.16) { thr *= smooth(0.42, 0.16, slip); brk *= 0.6; } if (v < 1.5 && !brk) thr = 1; if (Math.abs(kk) < 1 / 260) thr = Math.min(thr, this.power); c.ctl.throttle = thr; c.ctl.brake = brk;
    const clearRun = Math.abs(L.curv(st.s + 12)) < 1 / 180 && L.brakeSpeed(st.s + 25 + v * 1.3) * this.pace - v > 4 && thr > 0.8 && cap > v + 1; if (!this.boost && clearRun && c.nitro > lerp(0.75, 0.32, this.nitroUse) && v > 14) this.boost = true; if (this.boost && (c.nitro < 0.05 || thr < 0.3 || Math.abs(L.curv(st.s + 14)) > 1 / 110 || cap < v + 0.4)) this.boost = false; c.ctl.nitro = this.boost;
  }
}
/** Slipstream: how much of the drag relief each car currently enjoys. Applies to everyone alike. */
export function slipstream(P: PhysicsWorld) { const N = P.track.length; for (let i = 0; i < P.cars.length; i++) { let d = 0; const a = P.state[i]; for (let j = 0; j < P.cars.length; j++) { if (i === j) continue; const b = P.state[j], ds = ringDiff(b.s, a.s, N); if (ds < 4 || ds > 26) continue; d = Math.max(d, smooth(26, 9, ds) * smooth(2.2, 0.7, Math.abs(a.t - b.t)) * smooth(14, 30, P.cars[j].speed)); } P.cars[i].draft = d; } }
