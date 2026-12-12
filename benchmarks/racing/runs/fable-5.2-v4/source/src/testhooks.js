// Hooks used by tools/verify.mjs (read-only probes + reproducible camera poses). Not used by normal play.
import { sceneStats } from './stats.js';
import { measure } from './handling-test.js';
export function installTestHooks(game) {
  const { gfx, world } = game, G = game.G, T = world.T;
  game.sceneStats = () => sceneStats(game); game.handling = (m) => measure(m);
  // camera audit: every rendered race frame, is the camera under the ground or inside a rigid collider volume?
  const A = game.camAudit = { on: false, frames: 0, belowGround: 0, insideCollider: 0, worst: null, byMode: { chase: 0, cockpit: 0 } };
  game.afterFrame = () => { if (!A.on || !G.inRace || !G.race || G.camOverride || G.state === 'intro') return; const c = gfx.camera.position; A.frames++; A.byMode[G.rig.mode]++;
    const g = world.groundAt(c.x, c.z, G.race.player.car.hint); if (c.y < g.y + 0.1) { A.belowGround++; A.worst = { type: 'ground', x: c.x, y: c.y, z: c.z, ground: g.y, mode: G.rig.mode }; }
    for (const k of world.queryColliders(c.x, c.z, 0.2)) { let inside; if (k.box) { const dx = c.x - k.x, dz = c.z - k.z; inside = Math.abs(dx * k.c + dz * k.s) < k.hx && Math.abs(-dx * k.s + dz * k.c) < k.hz; } else inside = Math.hypot(c.x - k.x, c.z - k.z) < k.r; if (inside && (k.top === undefined || c.y < k.top)) { A.insideCollider++; A.worst = { type: 'collider', kind: k.kind, x: c.x, y: c.y, z: c.z, mode: G.rig.mode }; break; } } };
  // reproducible poses
  game.pose = { // camera relative to a track station: [index, lateral m (+right), height above road, look-at index offset, look lateral, look height, fov]
    track: (i, lat, up, di, llat, lup, fov = 55) => (cam) => { const n = T.N; const a = ((Math.round(i) % n) + n) % n, b = (a + Math.round(di) + n) % n; const p = T.pos(a, lat), q = T.pos(b, llat); cam.position.set(p.x, T.y[a] + up, p.z); cam.lookAt(q.x, T.y[b] + lup, q.z); gfx.setFov(fov); },
    fixed: (pos, tgt, fov = 55) => (cam) => { cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(tgt[0], tgt[1], tgt[2]); gfx.setFov(fov); },
    car: (fwd, left, up, tf, tl, tu, fov = 40) => (cam, g) => { const v = g.pv; cam.position.copy(v.pos).addScaledVector(v.fwd, fwd).addScaledVector(v.left, left); cam.position.y += up; const t = v.pos.clone().addScaledVector(v.fwd, tf).addScaledVector(v.left, tl); t.y += tu; cam.lookAt(t); gfx.setFov(fov); },
    get: () => ({ pos: gfx.camera.position.toArray(), quat: gfx.camera.quaternion.toArray(), fov: gfx.camera.fov }),
    set: (s) => (cam) => { cam.position.fromArray(s.pos); cam.quaternion.fromArray(s.quat); gfx.setFov(s.fov); },
  };
  game.playerIndex = () => G.race ? Math.max(0, G.race.player.car.hint | 0) : -1;
  game.lapPos = () => { if (!G.race) return -1e9; const e = G.race.player, i = game.playerIndex(); return e.startedLap ? e.lap * T.N + ((i - T.startIndex + T.N) % T.N) : -((T.startIndex - i + T.N) % T.N); }; // metres from the start line (negative on the grid)
  game.raceSummary = () => { const R = G.race; if (!R) return null; return { state: G.state, raceState: R.state, raceTime: +R.raceTime.toFixed(2), laps: R.opts.laps, entries: R.entries.map(e => ({ name: e.name, isPlayer: e.isPlayer, model: e.model, pos: e.position, lap: e.lap, lapTimes: e.lapTimes.map(x => +x.toFixed(3)), finished: e.finished, finishTime: e.finishTime, approx: e.approx, missed: e.missed, resets: e.car.resets.map(r => ({ t: +r.t.toFixed(2), reason: r.reason })), recoveries: e.car.events.map(r => ({ t: +r.t.toFixed(2), reason: r.reason })), maxOffTrack: +(e.maxOff || 0).toFixed(2) })), overtakes: R.overtakes.map(o => ({ t: +o.t.toFixed(1), by: o.by, passed: o.passed, at: Math.round(o.fi) })), log: R.log.filter(l => l.type !== 'lap').map(l => ({ t: +l.t.toFixed(1), type: l.type, who: l.who })), results: R.results || null }; };
}
