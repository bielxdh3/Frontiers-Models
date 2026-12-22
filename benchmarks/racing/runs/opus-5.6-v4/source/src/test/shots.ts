// The fifteen required pictures. Every one is taken inside a genuine race: the simulation is run forward from the grid to the wanted place,
// then a second of normal frames is rendered so that suspension, smoke, reflections and motion blur are what a player would see.
import type { App } from '../app/app.ts';
import { lerp } from '../core/math.ts';
import type { FreeCam } from '../game.ts';
import { DT } from '../physics/world.ts';
import { Driver } from '../race/ai.ts';
import { U } from '../render/shared.ts';
import type { TimeOfDay } from '../render/sky.ts';

export interface Shot { id: string; file: string; title: string; refs: string[]; tod: TimeOfDay; quality: 'high' | 'low'; hud: boolean; car: number; livery: number; /** driver pace of the player's car; lower keeps it inside the pack */ pace: number; lap: number; /** arc length at which the picture is taken */ at: (a: App) => number; cam: 'chase' | 'cockpit' | ((a: App) => FreeCam); static?: 'grid' | 'door' | 'map'; settle?: number; nitro?: boolean }
const F = (a: App) => a.game.world.track.features, at = (a: App, s: number, t: number, h: number) => a.cams.at(s, t, h) as number[];
/** Standpoint on the beach at a given distance from the waterline. */
const shore = (a: App, s: number, lat: number, h: number) => { const W = a.game.world; let t = -10; for (; t > -200; t -= 0.4) { const p = W.track.point(s, t); if (W.terrain.coastDist(p.x, p.z) < lat) break; } const p = W.track.point(s, t); return [p.x, Math.max(W.terrain.height(p.x, p.z), 0) + h, p.z]; };
export const SHOTS: Shot[] = [
  { id: 's1', file: 's1-reta-orla.png', title: 'Waterfront straight at speed', refs: ['01', '02'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.86, lap: 2, at: a => a.game.world.track.startS + 118, cam: 'chase' },
  { id: 's2', file: 's2-grid-3-4.png', title: 'Hero car on the grid', refs: ['11'], tod: 'golden', quality: 'high', hud: false, car: 0, livery: 0, pace: 0.86, lap: 0, at: () => 0, static: 'grid', cam: a => { const c = a.game.physics.cars[0], h = c.heading, A = h - 0.74, d = 5.75, y = c.py - 0.47; return { pos: [c.px + Math.sin(A) * d, y + 0.44, c.pz - Math.cos(A) * d], look: [c.px + Math.sin(h) * 0.12, y + 0.62, c.pz - Math.cos(h) * 0.12], fov: 30 }; } },
  { id: 's3', file: 's3-praia-espuma.png', title: 'Shoreline', refs: ['02', '04'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.86, lap: 2, at: () => 196, cam: a => { const p = shore(a, 187, 2.2, 1.05), q = shore(a, 168, -5.5, 0.35); return { pos: p, look: q, fov: 56 }; } },
  { id: 's4', file: 's4-falesia-mirante.png', title: 'Cliff road above the sea', refs: ['02'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.90, lap: 1, at: () => 966, cam: a => ({ pos: at(a, 1012, -6.4, 6.5), look: at(a, 905, 0, -2), fov: 60 }) },
  { id: 's5', file: 's5-vila-rua.png', title: 'Village street', refs: ['05', '06', '07'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.90, lap: 1, at: a => F(a).church - 47, cam: 'chase' },
  { id: 's6', file: 's6-bosque-luz.png', title: 'Woods in grazing light', refs: ['08', '10'], tod: 'golden', quality: 'high', hud: true, car: 1, livery: 4, pace: 0.86, lap: 1, at: a => F(a).bridge.to + 333, cam: 'chase' },
  { id: 's7', file: 's7-ponte-ou-tunel.png', title: 'Viaduct', refs: ['14'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.90, lap: 1, at: a => (F(a).bridge.from + F(a).bridge.to) / 2 - 7, cam: a => { const b = F(a).bridge, m = (b.from + b.to) / 2, T = a.game.world.track, c = T.point(m, 0), p = T.point(m - 36, 40); return { pos: [p.x, c.y + 10, p.z], look: [c.x, c.y - 3.4, c.z], fov: 56 }; } },
  { id: 's8', file: 's8-disputa.png', title: 'Pack battle', refs: ['09', '13'], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.90, lap: 1, at: () => 973, cam: 'chase' },
  { id: 's9', file: 's9-close-pista.png', title: 'Road surface, kerb, verge and guardrail', refs: [], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.86, lap: 1, at: () => 3322, cam: a => { const p = at(a, 3296.5, -4.15, 0.66), q = at(a, 3303.5, -6.75, 0.08); return { pos: p, look: q, fov: 54 }; } },
  { id: 's10', file: 's10-baixa-vila.png', title: 'Pose of S5 on Low', refs: [], tod: 'golden', quality: 'low', hud: true, car: 0, livery: 0, pace: 0.90, lap: 1, at: a => F(a).church - 47, cam: 'chase' },
  { id: 's11', file: 's11-escala.png', title: 'Scale: car beside a front door', refs: [], tod: 'golden', quality: 'high', hud: false, car: 1, livery: 1, pace: 0.86, lap: 0, at: () => 0, static: 'door', cam: () => ({ pos: [0, 0, 0], look: [0, 0, 1], fov: 50 }) },
  { id: 's12', file: 's12-mapa.png', title: 'Circuit from above', refs: [], tod: 'golden', quality: 'high', hud: false, car: 0, livery: 0, pace: 0.86, lap: 0, at: () => 0, static: 'map', cam: () => ({ pos: [62, 3050, -170], look: [62, 0, -170], fov: 15.6, up: [0, 0, -1] }) },
  { id: 's13', file: 's13-night-coast.png', title: 'Night on the coast', refs: [], tod: 'night', quality: 'high', hud: true, car: 0, livery: 1, pace: 0.90, lap: 1, at: () => 822, cam: 'chase' },
  { id: 's14', file: 's14-night-village.png', title: 'Night in the village', refs: [], tod: 'night', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.865, lap: 1, at: a => F(a).church - 84, cam: 'chase' },
  { id: 's15', file: 's15-cockpit.png', title: 'Cockpit in mid-corner', refs: [], tod: 'golden', quality: 'high', hud: true, car: 0, livery: 0, pace: 0.86, lap: 1, at: () => 1800, cam: 'cockpit' },
];
const rest = (ms = 0) => new Promise<void>(r => setTimeout(r, ms));

export class Stage {
  app: App; private fog = 0; constructor(a: App) { this.app = a; }
  /** Starts a race without intro and advances it, unrendered, until the player's car has reached lap `lap` and arc length `s`. */
  async race(o: { tod: TimeOfDay; quality: 'high' | 'low'; car: number; livery: number; pace: number; lap: number; s: number; level?: 'easy' | 'normal' | 'hard'; laps?: number }) {
    const a = this.app, G = a.game; this.restore(); Object.assign(a.sel, { tod: o.tod, car: o.car, livery: o.livery, laps: o.laps ?? 3, level: o.level ?? 'normal' }); if (G.quality !== o.quality) G.setQuality(o.quality); a.autoPace = o.pace; G.manual = true; await a.startRace(); a.menu.show(null); if (!a.race) throw new Error('no race'); a.skipIntro(); const R = a.race, P = G.physics, T = G.world.track, N = T.length; let guard = 0, t = performance.now(); const reached = () => { const e = R.entries[0], d = ((P.state[0].s - o.s) % N + N) % N; return o.lap === 0 || (e.lap >= o.lap && d < 40); }; while (!reached() && guard++ < 120 * 900) { for (const f of G.frameHook) f(DT); P.step(); if (performance.now() - t > 200) { await rest(); t = performance.now(); } } if (guard >= 120 * 900) throw new Error('place not reached'); G.acc = 0; G.resetCamera(); a.hud.quiet(); return R;
  }
  /** Renders n frames of 1/60 s. */
  async frames(n: number) { const G = this.app.game; for (let i = 0; i < n; i++) { G.frame(1 / 60); if (i % 6 === 5) await rest(); } }
  restore() { const G = this.app.game; if (this.fog) { U.uFogP.value.x = this.fog; this.fog = 0; } G.view.flora.allNear = false; G.camera.near = 0.2; G.camera.updateProjectionMatrix(); G.view1 = false; G.freeCam = null; G.still = false; this.app.hold = false; }
  list() { return SHOTS.map(({ id, file, title, refs, tod, quality }) => ({ id, file, title, refs, tod, quality })); }
  async take(id: string) {
    const s = SHOTS.find(q => q.id === id); if (!s) throw new Error('unknown shot ' + id); const a = this.app, G = a.game, T = G.world.track; await this.race({ tod: s.tod, quality: s.quality, car: s.car, livery: s.livery, pace: s.pace, lap: s.lap, s: s.static ? 0 : ((s.at(a) - 22) % T.length + T.length) % T.length }); const P = G.physics;
    if (s.static === 'grid') { a.race!.grid([1, 0, 2, 3, 4, 5]); for (const c of P.cars) c.steer = 0; await this.run(40); G.freeCam = s.cam as any instanceof Function ? (s.cam as any)(a) : null; a.hold = true; }
    else if (s.static === 'door') await this.door(); else if (s.static === 'map') { a.hold = true; this.fog = U.uFogP.value.x; U.uFogP.value.x = 0; G.view.flora.allNear = true; G.freeCam = (s.cam as (q: App) => FreeCam)(a); G.models.forEach(m => { m.chassis.visible = false; m.clear.visible = false; }); }
    else { G.view1 = s.cam === 'cockpit'; if (typeof s.cam === 'function') { a.hold = true; G.freeCam = s.cam(a); } let g = 0; const want = s.at(a), d = () => { const x = ((P.state[0].s - want) % T.length + T.length) % T.length; return x > T.length / 2 ? x - T.length : x; }; while (d() < 0 && g++ < 400) await this.frames(1); }
    a.hud.show(s.hud); G.pipe.csm.staticDirty = true; if (s.static) { G.pipe.cut(); G.refl.primed = false; await this.frames(14); } while (a.fading) await rest(30); await rest(420); return { id, s: +P.state[0].s.toFixed(1), lap: a.race!.entries[0].lap, pos: a.race!.entries[0].pos, kmh: Math.round(P.cars[0].speed * 3.6), cam: G.camera.position.toArray().map(v => +v.toFixed(2)), fov: +G.camera.fov.toFixed(1) };
  }
  /** Drives one lap with the autopilot and photographs the chase view every `step` metres; pictures end up in the outbox. */
  async sweep(quality: 'high' | 'low', step = 25, w = 640, h = 360) {
    const a = this.app, G = a.game, T = G.world.track, n = Math.floor(T.length / step), S0 = Math.ceil(T.startS / step) % n, out: { k: number; s: number; zone: string; kmh: number; name: string }[] = []; await this.race({ tod: 'golden', quality, car: 0, livery: 0, pace: 0.88, lap: 1, s: T.startS - 1 }); a.hud.show(false); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high';
    await this.frames(4); for (let i = 0; i < n; i++) { const k = (S0 + i) % n, want = k * step, d = () => { const q = ((G.physics.state[0].s - want) % T.length + T.length) % T.length; return q > T.length / 2 ? q - T.length : q; }; let g = 0; while (d() < 0 && g++ < 900) { G.frame(1 / 60); if (g % 8 === 7) await rest(); } G.frame(1 / 60); x.drawImage(G.canvas, 0, 0, w, h); const name = `${quality}-${String(want).padStart(4, '0')}`; await a.outbox.put(name, await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/jpeg', 0.86))); out.push({ k, s: want, zone: T.zoneAt(want), kmh: Math.round(G.physics.cars[0].speed * 3.6), name }); } return out;
  }
  private async run(n: number) { const G = this.app.game; for (let i = 0; i < n; i++) { G.physics.step(); } }
  /** True when nothing stands between a point and the sun: marches over roof outlines and terrain. */
  private sunny(x: number, y: number, z: number) {
    const G = this.app.game, D = G.sky.dir, h = Math.hypot(D.x, D.z), ux = D.x / h, uz = D.z / h, k = D.y / h, inside = (X: number, Z: number, P: [number, number][]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > Z !== P[j][1] > Z && X < (P[j][0] - P[i][0]) * (Z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    for (let d = 0.6; d < 90; d += 0.6) { const X = x + ux * d, Z = z + uz * d, Y = y + d * k; if (G.world.terrain.height(X, Z) > Y || G.world.roofs.some(r => r.y > Y && inside(X, Z, r.box))) return false; } return true;
  }
  /** Parks the car next to the front door of a village house whose front is in the sun. */
  private async door() {
    const a = this.app, G = a.game, W = G.world, T = W.track, P = G.physics; a.hold = true; const D = G.sky.dir, face = (q: typeof W.village.lots[0]) => (Math.sin(q.rot) * D.x - Math.cos(q.rot) * D.z) / Math.hypot(D.x, D.z), l = W.village.lots.filter(q => q.layer === 0 && ['townhouse', 'terrace', 'stonehouse'].includes(q.arch) && Math.abs(T.frame(q.s).k) < 1 / 400 && face(q) > 0.5 && [1.3, 3.0].every(o => { const p = T.point(q.s, q.side * (T.frame(q.s).hw + o)); return !W.blocked(p.x, p.z, o < 2 ? 0.8 : 0) && this.sunny(p.x, p.y + 1.2, p.z); })).sort((p, q) => (q.arch === 'townhouse' ? 1 : 0) - (p.arch === 'townhouse' ? 1 : 0) || face(q) - face(p))[0]; P.cars.forEach((_, i) => { if (i) P.spawn(i, l.s - 260 - i * 10, 0); }); const f = T.frame(l.s), t = l.side * (f.hw + 1.25); P.spawn(0, l.s - 2.7, t); for (const c of P.cars) c.frozen = true; await this.run(60); const h = Math.atan2(f.tx, -f.tz), c = P.cars[0], p = T.point(l.s - 7.4, l.side * (f.hw - 3.6)); void h; G.freeCam = { pos: [p.x, c.py - 0.47 + 1.55, p.z], look: [lerp(c.px, l.x, 0.55), c.py + 0.62, lerp(c.pz, l.z, 0.55)], fov: 52 }; G.effects.reset();
  }
}
