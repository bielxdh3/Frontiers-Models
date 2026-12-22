// Helpers shared by the browser suites: real key presses, menu walking, frame
// waits, camera-clipping probes and fast-forwarding a race through the game loop.

/** Wait `n` animation frames of the live loop. */
export const frames = (page, n = 2) => page.evaluate((n) => new Promise((resolve) => {
  const tick = () => (--n > 0 ? requestAnimationFrame(tick) : resolve());
  requestAnimationFrame(tick);
}), n);

/** Step a paused (manual) game by `n` frames of 1/60 s. */
export const advance = (page, n = 1) => page.evaluate((n) => window.__game.advance(n), n);

/** A real key press that the game has processed when this returns. */
export async function press(page, key, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    if (await page.evaluate(() => window.__game.state.manual)) await advance(page, 1);
    else await frames(page, 2);
  }
}

export const screen = (page) => page.evaluate(() => window.__game.game.screen);

export const waitScreen = (page, name, timeout = 30000) => page.waitForFunction((n) => window.__game.game.screen === n, name, { timeout });

/**
 * Menu walk with the keyboard from the main screen into a race: Start race ->
 * garage (Continue) -> setup (laps and time of day as asked) -> Start race.
 * Ends on the grid intro. `log` receives each screen reached.
 */
export async function menuToRace(page, { laps = 3, time = 'golden', log = () => {} } = {}) {
  await press(page, 'Enter'); // Start race
  await waitScreen(page, 'garage');
  log('garage');
  await press(page, 'ArrowDown', 2); // Continue
  await press(page, 'Enter');
  await waitScreen(page, 'setup');
  log('setup');
  const value = (key) => page.evaluate((k) => window.__game.settings[k], key);
  for (let i = 0; i < 2 && (await value('laps')) !== laps; i++) await press(page, 'ArrowRight');
  await press(page, 'ArrowDown', 2); // Time of day
  for (let i = 0; i < 2 && (await value('time')) !== time; i++) await press(page, 'ArrowRight');
  await press(page, 'ArrowDown', 2); // Start race
  await press(page, 'Enter');
  await waitScreen(page, 'intro');
  log('intro');
}

/** Installed once per page: is anything solid between the car and the camera? */
export async function installClipProbe(page) {
  await page.evaluate(async () => {
    const THREE = await import('three');
    const from = new THREE.Vector3(), to = new THREE.Vector3(), ray = new THREE.Raycaster();
    window.__clip = () => {
      const g = window.__game;
      const car = g.race.player.car, cam = g.stage.camera.position;
      const cockpit = g.chase.mode === 'cockpit';
      from.set(car.x, car.y + (cockpit ? 0.9 : 1.25), car.z);
      to.copy(cam).sub(from);
      const length = to.length();
      ray.set(from, to.normalize());
      ray.near = cockpit ? 0.02 : 0.3;
      ray.far = length;
      const solids = [g.stage.terrain, g.stage.barriers, ...g.stage.environment.group.children.filter((o) => o.name !== 'vegetation')];
      const hit = ray.intersectObjects(solids, true).find((h) => h.object.visible && !h.object.material?.transparent);
      if (hit) return { s: Math.round(car.s), mode: g.chase.mode, what: hit.object.name || hit.object.type, at: +hit.distance.toFixed(2) };
      const below = cam.y - g.world.terrain.height(cam.x, cam.z);
      if (below < 0.2 && Math.abs(car.d) > car.halfW) return { s: Math.round(car.s), mode: g.chase.mode, what: 'ground', at: +below.toFixed(2) };
      return null;
    };
  });
}

/**
 * Run the race forward without drawing (the game loop, physics, AI, audio and
 * cameras all still run), `seconds` of race time at most or until `until` holds.
 * `until`: any of { screen, finished, lap, past } — past = metres beyond the
 * start line. The camera is probed for clipping every two seconds of race time.
 */
export async function fastForward(page, { seconds = 900, until = {} } = {}) {
  return page.evaluate(({ seconds, until }) => {
    const g = window.__game;
    const done = () => {
      const race = g.race, track = g.world.track, me = race.player;
      const tests = [
        until.screen !== undefined && g.game.screen === until.screen,
        until.finished && race.phase === 'finished',
        until.lap !== undefined && me.lap >= until.lap && (until.past === undefined || (track.deltaS(track.startS, me.car.s) > until.past && track.deltaS(track.startS, me.car.s) < until.past + 60))
      ];
      return tests.some(Boolean);
    };
    const clips = [];
    let probes = 0, elapsed = 0;
    g.state.manual = true;
    g.state.skipRender = true;
    while (elapsed < seconds && !done()) {
      for (let i = 0; i < 30 && !done(); i++) g.advance(1);
      elapsed += 0.5;
      if (Math.round(elapsed * 2) % 4 === 0 && g.game.screen === 'race') {
        probes++;
        const clip = window.__clip?.();
        if (clip && clips.length < 12) clips.push(clip);
      }
    }
    g.state.skipRender = false;
    return { elapsed, probes, clips };
  }, { seconds, until });
}

/** A screen that just opened is still fading in: wait for its animations. */
export const settled = (page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));

/** Draw the current state (after fast-forwarding) and save a screenshot. */
export async function snapshot(page, file) {
  await settled(page);
  await page.evaluate(() => {
    const g = window.__game;
    g.stage.post.cut();
    g.advance(3);
  });
  await page.screenshot({ path: file });
}

/** Voices, memory and scene size, after a forced garbage collection. */
export const vitals = (page) => page.evaluate(() => {
  const g = window.__game;
  window.gc?.();
  window.gc?.();
  let objects = 0;
  g.stage.scene.traverse(() => objects++);
  return {
    screen: g.game.screen,
    heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1),
    ...g.audio.stats(),
    geometries: g.renderer.info.memory.geometries,
    textures: g.renderer.info.memory.textures,
    sceneObjects: objects,
    rigs: g.fleet.rigs.length,
    uiNodes: document.querySelectorAll('#ui *').length
  };
});
