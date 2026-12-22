// Watches every rendered frame and every physics step for broken promises: cameras inside geometry, cars that hang, wheels off the ground.
import * as THREE from 'three';
import type { App } from '../app/app.ts';
import { clamp } from '../core/math.ts';
import { SPECS } from '../physics/specs.ts';
import { Vehicle } from '../physics/vehicle.ts';
import { DT, PhysicsWorld } from '../physics/world.ts';

interface CamStat { frames: number; minGround: number; minWall: number; violations: number; examples: string[] }
const cam = (): CamStat => ({ frames: 0, minGround: 99, minWall: 99, violations: 0, examples: [] });
/** Shoots both cars off the road at `speed` (m/s) with nitro held, every `gap` metres and at six angles, and counts what gets through a barrier. */
export function ram(A: PhysicsWorld, speed = 75, gap = 20) {
  const out = { kmh: Math.round(speed * 3.6), runs: 0, hits: 0, kinds: {} as Record<string, number>, deepest: 0, deepestCase: '', closest: 9, through: [] as string[], belowGround: [] as string[] }, T = A.track;
  for (const spec of Object.values(SPECS)) {
    const W = new PhysicsWorld(T, A.terrain, A.tris, A.bars), c = W.add(new Vehicle(spec, 0)); W.autoReset = false;
    for (let s = 0; s < T.length; s += gap) for (const deg of [-90, -45, -20, 20, 45, 90]) {
      W.spawn(0, s, 0); const p = T.point(s, 0); c.place(p.x, p.z, T.heading(s) + deg * Math.PI / 180, W.ground, p.y + 2, speed); c.nitro = 1; Object.assign(c.ctl, { throttle: 1, brake: 0, steer: 0, nitro: true }); W.events.length = 0; out.runs++; let hit = 0;
      for (let n = 0; n < 150 && hit < 40; n++) { W.step(); if (W.stats.maxWallPen > out.deepest + 0.005) { out.deepest = +W.stats.maxWallPen.toFixed(2); out.deepestCase = `${spec.name} at s = ${Math.round(T.project(c.px, c.pz, s, 80).s)} m, ${c.airT > 0.02 ? 'coming down on the barrier out of a jump' : 'on its wheels'}`; } const e = W.events.at(-1); if (e?.type === 'reset') { (e.reason === 'below-ground' ? out.belowGround : out.through).push(`${spec.id} s=${s} ${deg}° ${e.reason}`); break; } if (hit || e?.type === 'impact') { if (!hit) { out.hits++; const k = e!.kind!; out.kinds[k] = (out.kinds[k] ?? 0) + 1; } hit++; } }
    }
    out.closest = Math.min(out.closest, +W.stats.minCore.toFixed(2));
  }
  return out;
}
export class Monitor {
  private app: App; private on = false; chase = cam(); cockpit = cam(); stuck: number[] = []; maxStuck: number[] = []; maxOff: number[] = []; steps = 0; hubError = 0; private w: number[] = []; private p: number[] = []; private o = { x: 0, y: 1, z: 0, surf: 0 }; private v = new THREE.Vector3();
  constructor(a: App) { this.app = a; }
  start() { this.chase = cam(); this.cockpit = cam(); this.stuck = Array(6).fill(0); this.maxStuck = Array(6).fill(0); this.maxOff = Array(6).fill(0); this.steps = 0; this.hubError = 0; if (this.on) return; this.on = true; this.app.game.postRender.push(() => this.frame()); this.app.game.frameHook.push(() => this.step()); }
  private step() {
    const R = this.app.race, P = this.app.game.physics; if (!R || R.phase !== 'race') return; this.steps++; for (let i = 0; i < P.cars.length; i++) { const c = P.cars[i], slow = Math.hypot(c.vx, c.vz) < 1.5 && R.clock > 6; this.stuck[i] = slow ? this.stuck[i] + DT : 0; this.maxStuck[i] = Math.max(this.maxStuck[i], this.stuck[i]); this.maxOff[i] = Math.max(this.maxOff[i], R.entries[i].offT); }
  }
  private frame() {
    const a = this.app, G = a.game; if (!a.race || G.freeCam || a.hold || (a.state !== 'race' && a.state !== 'count')) return; const C = G.camera, c = G.physics.cars[G.player], m = G.models[G.player], S = G.view1 ? this.cockpit : this.chase, p = C.position; S.frames++;
    // hubs are children of the chassis; their world position must be exactly the chassis transform of the local mount
    for (const h of m.hubs) { this.v.copy(h.position).applyMatrix4(m.chassis.matrixWorld); const e = h.matrixWorld.elements; this.hubError = Math.max(this.hubError, Math.hypot(e[12] - this.v.x, e[13] - this.v.y, e[14] - this.v.z)); }
    const bad = (s: string) => { S.violations++; if (S.examples.length < 8) S.examples.push(`${s} at s=${G.physics.state[0].s.toFixed(1)}`); }; const r = C.near * Math.tan(C.fov * Math.PI / 360) * Math.hypot(1, C.aspect); // half diagonal of the near plane
    const g = p.y - G.physics.ground(p.x, p.z, p.y + 0.4, this.o); S.minGround = Math.min(S.minGround, g); if (g < r) bad(`${g.toFixed(2)} m above the ground`);
    const B = G.world.bars; B.near(p.x, p.z, 2.5, this.w, this.p); for (const i of this.w) { const w = B.walls[i]; if (p.y > w.y1 + r || p.y < w.y0 - r) continue; const ex = w.bx - w.ax, ez = w.bz - w.az, t = clamp(((p.x - w.ax) * ex + (p.z - w.az) * ez) / (ex * ex + ez * ez), 0, 1), d = Math.hypot(p.x - w.ax - ex * t, p.z - w.az - ez * t); S.minWall = Math.min(S.minWall, d); if (d < r && !G.view1) bad(`${d.toFixed(2)} m from a ${w.kind} wall`); }
    if (!G.view1) { const dx = p.x - c.px, dz = p.z - c.pz, L = Math.hypot(dx, dz); if (L > 0.5) { const free = B.ray(c.px, c.py + 0.75, c.pz, dx / L, dz / L, L); if (free < L - 0.02) bad(`behind a wall (${free.toFixed(2)} of ${L.toFixed(2)} m)`); } }
  }
  /** Distance from the driver's eye, at every extreme of the head movement, to the nearest surface of cabin and body. */
  cabinClearance() {
    const G = this.app.game, out: Record<string, any> = {}; for (const [id, k] of Object.entries(G.kits)) { const e = k.geo.cabin.eye; let min = 9, front = 9; const tv = Math.tan(34 * Math.PI / 180), th = tv * 16 / 9; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(...(e as [number, number, number])), t = new THREE.Triangle(), n = new THREE.Vector3(); const scan = (g: THREE.BufferGeometry, off?: number[], tilt = 0) => { const P = g.attributes.position, I = g.index!; const M = new THREE.Matrix4(); if (off) M.makeRotationX(-tilt).setPosition(off[0], off[1], off[2]); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)).applyMatrix4(M); b.fromBufferAttribute(P, I.getX(i + 1)).applyMatrix4(M); c.fromBufferAttribute(P, I.getX(i + 2)).applyMatrix4(M); t.set(a, b, c); t.closestPointToPoint(q, n); const d = n.distanceTo(q); if (d < min) min = d; for (const w of [a, b, c, n]) { const z = q.z - w.z; if (z > 0 && z < front && Math.abs(w.x - q.x) < z * th && Math.abs(w.y - q.y) < z * tv) front = z; } } }; for (const g of Object.values(k.cabin.fixed)) scan(g); for (const g of Object.values(k.cabin.wheel)) scan(g, k.geo.cabin.pivot, k.geo.cabin.tilt); for (const [n2, g] of Object.entries(k.body[0])) if (n2 !== 'lens' && n2 !== 'tailLens') scan(g); out[id] = { nearest: +min.toFixed(3), nearestInView: +front.toFixed(3), headTravel: 0.087, nearPlane: 0.05 }; } return out;
  }
  /** The stress test above on the colliders of the running game. */
  ram() { return ram(this.app.game.physics); }
  report() { const f = (s: CamStat) => ({ ...s, minGround: +s.minGround.toFixed(3), minWall: +s.minWall.toFixed(3) }), P = this.app.game.physics; return { chase: f(this.chase), cockpit: f(this.cockpit), maxStuckSeconds: this.maxStuck.map(v => +v.toFixed(2)), maxOffTrackSeconds: this.maxOff.map(v => +v.toFixed(2)), hubError: this.hubError, physics: { ...P.stats }, steps: this.steps }; }
}
