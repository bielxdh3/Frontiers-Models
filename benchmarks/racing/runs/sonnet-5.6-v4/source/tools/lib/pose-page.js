// Injected into the game page: scene staging for reproducible captures. Every
// pose drives the real game and renderer; nothing here draws its own picture.
window.__pose = (() => {
  const g = () => window.__game;
  const track = () => g().world.track;
  const wrap = (s) => track().wrapS(s);

  /** World point at arc length s, lateral offset d, h metres above ground. */
  function point(s, d, h = 0) {
    const f = track().at(wrap(s));
    const x = f.x + f.rx * d, z = f.z + f.rz * d;
    const onRoad = Math.abs(d) <= f.halfW + 1;
    return [x, (onRoad ? f.y : g().world.terrain.height(x, z)) + h, z];
  }

  function put(entry, { s, d = 0, speed = 0, lap = 1 }) {
    const t = track();
    entry.car.place(wrap(s), d, speed);
    entry.prevS = entry.car.s;
    entry.lap = lap;
    entry.dist = (lap - 1) * t.length + ((wrap(s) - t.startS + t.length) % t.length);
    entry.driver?.restart();
    entry.autopilot?.restart();
  }

  /** A race already running: the player at `player`, rivals placed around it. */
  function race({ time = 'golden', player, rivals = [], clock = 41.3, lapClock = 41.3, best = null }) {
    const game = g();
    game.state.manual = true;
    game.state.frozen = false;
    game.state.freeCamera = false;
    game.state.autopilot = true;
    game.settings.time = time;
    game.settings.difficulty = 'hard';
    game.settings.laps = 3;
    game.game.startRace({ intro: false });
    // animated water, foliage and cloth start from the same phase on every run
    game.game.time = 100;
    game.stage.night.time.value = 100;
    const r = game.race;
    r.phase = 'racing';
    r.time = clock;
    const me = r.player;
    put(me, player);
    const others = r.entries.filter((e) => !e.player);
    others.forEach((e, i) => {
      const spec = rivals[i];
      if (spec) put(e, { s: player.s + spec.ds, d: spec.d ?? 0, speed: spec.speed ?? player.speed, lap: player.lap });
      else put(e, { s: player.s + 140 + i * 45, d: 0, speed: 30, lap: player.lap }); // out in front
    });
    for (const e of r.entries) { e.lapStart = clock - lapClock; e.best = best; }
    r.drain();
    game.game.hud.reset();
    game.chase.mode = 'chase';
    game.release();
  }

  /** Free camera (the car keeps driving unless `still`). */
  function camera(position, target, fov = 55, { still = false } = {}) {
    const game = g();
    game.look(position, target, fov);
    game.state.frozen = still;
  }

  function run(seconds) { g().advance(Math.max(1, Math.round(seconds * 60))); }

  function cockpit() {
    const chase = g().chase;
    if (chase.mode !== 'cockpit') chase.toggle();
    chase.snap = true;
  }

  function hideHud() { g().game.hud.clear(); }

  /** Heading-frame offset from a car: forward, right, up. */
  function beside(car, forward, right, up) {
    const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
    return [car.x + fx * forward - fz * right, car.y + up, car.z + fz * forward + fx * right];
  }

  /** A shopfront near the road, with the car parked beside its door. */
  function scale() {
    const t = track();
    let chosen = null;
    for (const b of g().scenery.buildings) {
      if (b.row !== 0 || b.detail < 2 || b.floors < 2 || b.w < 7) continue;
      if (b.s < t.zones[2].s0 + 40 || b.s > t.zones[2].s1 - 40) continue;
      const nx = Math.sin(b.rot), nz = Math.cos(b.rot); // front face normal
      const front = [b.x + nx * b.d / 2, b.z + nz * b.d / 2];
      const p = t.project(front[0], front[1], t.index(b.s), {});
      const gap = Math.abs(p.d) - p.halfW;
      const facing = (t.at(p.s).x - front[0]) * nx + (t.at(p.s).z - front[1]) * nz;
      const straight = Math.abs(t.at(p.s).curv) < 0.008;
      if (facing > 0 && gap > 1.5 && gap < 6 && straight && (!chosen || gap < chosen.gap)) chosen = { b, gap, p, front, nx, nz };
    }
    if (!chosen) throw new Error('no shopfront found for the scale shot');
    const { b, p, front, nx, nz } = chosen;
    const side = Math.sign(p.d);
    race({ player: { s: p.s - 2, d: side * (p.halfW - 1.1), speed: 0 }, rivals: [] });
    const eye = [front[0] + nx * 11.5 + nz * 5.5, b.floor + 2.1, front[1] + nz * 11.5 - nx * 5.5];
    camera(eye, [front[0], b.floor + 1.9, front[1]], 52, { still: true });
  }

  /** Straight down over the whole circuit, north up, without haze. */
  function map() {
    const game = g(), t = track();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = 0; s < t.length; s += 10) {
      const f = t.at(s);
      x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z);
    }
    race({ player: { s: t.startS - 20, d: 0, speed: 0 }, rivals: [] });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fov = 30;
    const span = Math.max(z1 - z0, (x1 - x0) * 9 / 16) * 1.16;
    const height = span / (2 * Math.tan((fov / 2) * Math.PI / 180));
    game.state.freeCamera = true;
    game.state.frozen = true;
    const cam = game.stage.camera;
    cam.up.set(0, 0, -1);
    cam.position.set(cx, height, cz);
    cam.near = 5;
    cam.fov = fov;
    cam.lookAt(cx, 0, cz);
    cam.updateProjectionMatrix();
    game.stage.scene.fog.density = 0;
    game.stage.atmosphere.refit();
    game.stage.post.cut();
    game.advance(2);
    cam.up.set(0, 1, 0);
  }

  return { point, race, camera, run, cockpit, hideHud, beside, scale, map };
})();
