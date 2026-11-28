import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const path = name => fileURLToPath(new URL(name, import.meta.url));
await mkdir(path('./logs/'), { recursive: true }); await mkdir(path('./shots/'), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4177', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '', serverReady = false;
server.stdout.on('data', chunk => { serverOutput += chunk; }); server.stderr.on('data', chunk => { serverOutput += chunk; });
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4177/')).ok; } catch {}
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { server.kill('SIGTERM'); throw new Error(`Vite did not become ready: ${serverOutput}`); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.setDefaultTimeout(120000);
const consoleLog = [], results = { tests: [], console: consoleLog, captures: {} };
page.on('console', message => consoleLog.push(`${message.type()}: ${message.text()}`)); page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };

async function runRace(config, maximumSeconds) {
  return page.evaluate(async ({ config, maximumSeconds }) => {
    const d = window.racingDebug;
    await d.startRace({ ...config, autopilot: true, skipIntro: true });
    d.stepRace(3.05);
    const eventStart = d.world.events.length, samples = [];
    let maxOffTrack = 0, maxResets = 0;
    const slow = Object.fromEntries(d.vehicles.map(car => [car.id, 0])), maximumSlow = { ...slow };
    for (let elapsed = 0; elapsed < maximumSeconds && d.session.state !== 'results'; elapsed += 0.5) {
      d.stepRace(0.5);
      for (const car of d.vehicles) {
        maxOffTrack = Math.max(maxOffTrack, car.offTrackTime); maxResets = Math.max(maxResets, car.resetCount);
        slow[car.id] = car.speedKmh < 1 && !car.finished ? slow[car.id] + 0.5 : 0;
        maximumSlow[car.id] = Math.max(maximumSlow[car.id], slow[car.id]);
      }
      if (samples.length < 30 || elapsed % 10 === 0) samples.push({ elapsed, state: d.session.state, cars: d.vehicles.map(car => ({ id: car.id, speed: car.speedKmh, progress: car.totalProgress, laps: car.completedLaps, lateral: car.nearest?.lateral })) });
    }
    const state = d.getRaceState();
    return { ...state, maxOffTrack, maxResets, maximumSlow, raceEvents: state.events.slice(eventStart), samples };
  }, { config, maximumSeconds });
}

try {
  await page.goto('http://127.0.0.1:4177', { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  await page.evaluate(() => window.racingDebug.setRenderEnabled(false));
  const validation = await page.evaluate(() => window.racingDebug.validateWorld());
  test('P5 world invariants remain clean', validation.valid, validation.metrics);

  const journey = ['menu'];
  await page.click('[data-action="garage"]'); journey.push('garage');
  await page.click('[data-set="carType"][data-value="Roadster"]');
  await page.click('[data-set="livery"][data-value="2"]');
  await page.click('[data-action="setup"]'); journey.push('setup');
  await page.click('[data-set="laps"][data-value="3"]');
  await page.click('[data-set="lighting"][data-value="Golden Hour"]');
  await page.click('[data-action="start"]');
  await page.waitForFunction(() => window.racingDebug.audio.unlocked && ['grid', 'countdown'].includes(window.racingDebug.session.state), null, { timeout: 120000 });
  journey.push('grid');
  await page.evaluate(() => { const d = window.racingDebug; d.setAutopilot(true); d.stepRace(8.1); });
  journey.push('racing');
  await page.keyboard.press('KeyC');
  const cockpit = await page.evaluate(() => window.racingDebug.getCarState().camera);
  await page.keyboard.press('KeyC');
  const chase = await page.evaluate(() => window.racingDebug.getCarState().camera);
  test('Camera toggles cockpit and chase during a real UI race', cockpit === 'cockpit' && chase === 'chase', { cockpit, chase });
  const golden = await page.evaluate(() => {
    const d = window.racingDebug, eventStart = d.world.events.length;
    let maxOffTrack = 0, maxResets = 0; const slow = Object.fromEntries(d.vehicles.map(car => [car.id, 0])), maximumSlow = { ...slow };
    for (let elapsed = 0; elapsed < 360 && d.session.state !== 'results'; elapsed += 0.5) {
      d.stepRace(0.5);
      for (const car of d.vehicles) { maxOffTrack = Math.max(maxOffTrack, car.offTrackTime); maxResets = Math.max(maxResets, car.resetCount); slow[car.id] = car.speedKmh < 1 && !car.finished ? slow[car.id] + 0.5 : 0; maximumSlow[car.id] = Math.max(maximumSlow[car.id], slow[car.id]); }
    }
    const state = d.getRaceState(); return { ...state, maxOffTrack, maxResets, maximumSlow, raceEvents: state.events.slice(eventStart) };
  });
  journey.push('results'); results.golden = golden;
  const playerGolden = golden.cars.find(car => car.id === 'player');
  test('Full menu-garage-setup three-lap Golden Hour journey reaches results', golden.session.state === 'results' && playerGolden.laps >= 3 && golden.session.results?.some(entry => entry.id === 'player' && !entry.projected), { journey, state: golden.session.state, player: playerGolden, results: golden.session.results });
  test('Golden race has six equal-physics moving cars and a genuine overtake', golden.cars.length === 6 && golden.cars.every(car => car.progress > 100) && golden.raceEvents.some(event => event.type === 'overtake'), { cars: golden.cars, overtakes: golden.raceEvents.filter(event => event.type === 'overtake').slice(0, 12) });
  test('Golden AI never sticks or remains off-track over five seconds', golden.maxOffTrack <= 5 && Object.values(golden.maximumSlow).every(value => value <= 5), { maxOffTrack: golden.maxOffTrack, maximumSlow: golden.maximumSlow });
  test('Golden race has zero safety resets or out-of-world failures', golden.maxResets === 0 && !golden.raceEvents.some(event => event.type === 'safety-reset'), { maxResets: golden.maxResets, resets: golden.raceEvents.filter(event => event.type === 'safety-reset') });
  test('Golden race audio keeps four bands, five AI voices and safe master peak', golden.audio.playerBands >= 4 && golden.audio.decodedBuffers === 20 && golden.audio.maxAiVoices === 5 && golden.audio.maxAiVoices <= 5 && golden.audio.masterPeak <= 0.8911, { ...golden.audio, events: undefined });

  await page.click('[data-screen="results"] [data-action="restart"]'); journey.push('race-again');
  const again = await page.evaluate(() => window.racingDebug.session.snapshot());
  test('Race Again starts a clean grid/countdown', ['grid', 'countdown'].includes(again.state) && again.standings.every(entry => entry.laps === 0), { journey, state: again.state, laps: again.standings.map(entry => entry.laps) });

  const night = await runRace({ laps: 6, difficulty: 'Normal', lighting: 'Night', quality: 'High', carType: 'GT', livery: 0 }, 720);
  results.night = night; const playerNight = night.cars.find(car => car.id === 'player');
  const nightRigs = await page.evaluate(() => window.racingDebug.nightAudit());
  const playerNightResult = night.session.results?.find(entry => entry.id === 'player');
  const progressConsistent = night.cars.every(car => car.progress + 13 * Math.max(1, car.laps) + 1 >= car.laps * 3019.1641453016596 && car.progress < (car.laps + 1) * 3019.1641453016596);
  test('Extended six-lap race completes with coherent distance and later projected finishers', night.session.state === 'results' && playerNight.laps >= 6 && progressConsistent && night.session.results?.filter(entry => entry.projected).every(entry => entry.time > playerNightResult.time), { state: night.session.state, player: playerNight, progressConsistent, results: night.session.results });
  test('Night race boots with functional headlights and village lamps', nightRigs.length === 6 && nightRigs.every(rig => rig.enabled && rig.functional && rig.headlightIntensity > 0 && rig.villageLampsOn >= 20), nightRigs);
  test('Night AI competence and world contact stay within limits', night.maxOffTrack <= 5 && night.maxResets === 0 && Object.values(night.maximumSlow).every(value => value <= 5), { maxOffTrack: night.maxOffTrack, maxResets: night.maxResets, maximumSlow: night.maximumSlow, resets: night.raceEvents.filter(event => event.type === 'safety-reset') });

  const hygiene = await page.evaluate(() => {
    const d = window.racingDebug, cycles = [], heap = [];
    for (let i = 0; i < 3; i++) {
      d.startRace({ laps: 3, autopilot: true, skipIntro: true, carType: 'GT', livery: 0 }); d.stepRace(3.1); d.stepRace(1);
      const before = d.getRaceState(); d.pauseRace(); const paused = d.vehicles.map(car => car.raceTime); d.stepRace(2);
      const frozen = d.vehicles.every((car, index) => car.raceTime === paused[index]);
      d.pauseRace(); d.stepRace(0.5); d.restartRace(); const restarted = d.vehicles.every(car => car.raceTime === 0 && car.completedLaps === 0 && car.resetCount === 0);
      const audio = d.audio.stats(); d.menu(); heap.push(performance.memory?.usedJSHeapSize ?? null);
      cycles.push({ cycle: i + 1, frozen, restarted, beforeState: before.session.state, audio: { ...audio, events: undefined }, heap: heap[i] });
    }
    return cycles;
  });
  results.hygiene = hygiene;
  test('Pause, resume, restart and menu are clean for three cycles', hygiene.every(cycle => cycle.frozen && cycle.restarted && cycle.audio.persistentLoopCount === 34 && cycle.audio.engineSourceCount === 24 && cycle.audio.activeOneShots === 0), hygiene);

  const controls = await page.evaluate(() => {
    const d = window.racingDebug;
    const run = steer => {
      d.resetCar(80, 0); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: false }); d.step(2);
      const start = d.getCarState(), frame = d.world.track.frameAt(start.s);
      d.setInput({ throttle: 0.65, steer, brake: 0, nitro: false }); d.step(0.6);
      const end = d.getCarState(), dx = end.position[0] - start.position[0], dz = end.position[2] - start.position[2];
      return { displacement: dx * frame.right.x + dz * frame.right.z, yaw: end.yaw - start.yaw };
    };
    const steering = { right: run(1), left: run(-1) };
    d.resetCar(80, 0); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: false }); d.step(3); const normal = d.getCarState();
    d.resetCar(80, 0); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: true }); d.step(3); const boosted = d.getCarState();
    d.resetCar(0, 0); const car = d.player; car.totalProgress = d.world.track.length; car.nextCheckpoint = 1;
    car.position.copy(d.world.track.pointAt(0).position); car.nearest = d.world.track.nearest(car.position.x, car.position.z); car.updateProgress();
    return { steering, nitro: { normal, boosted }, antiCutLaps: car.completedLaps };
  });
  results.controls = controls;
  test('D/A steering and Shift nitro remain correct with UI input installed', controls.steering.right.displacement > 0 && controls.steering.right.yaw > 0 && controls.steering.left.displacement < 0 && controls.steering.left.yaw < 0 && controls.nitro.boosted.speedKmh > controls.nitro.normal.speedKmh && controls.nitro.boosted.nitro < controls.nitro.normal.nitro, controls);
  test('Off-track start-line shortcut does not count a lap', controls.antiCutLaps === 0, { laps: controls.antiCutLaps });

  const pcm = await page.evaluate(async () => {
    const d = window.racingDebug; await d.startRace({ laps: 3, autopilot: true, skipIntro: true, carType: 'GT', livery: 0 }); d.stepRace(3.1); d.stepRace(6);
    const audio = d.audio; await audio.startPcmCapture(); await new Promise(resolve => setTimeout(resolve, 800));
    const capture = audio.stopPcmCapture(); let peak = 0, nonZero = 0, samples = 0;
    for (const chunk of capture.chunks) for (const channel of chunk.channels) for (const value of channel) { peak = Math.max(peak, Math.abs(value)); if (value !== 0) nonZero++; samples++; }
    return { frames: capture.frames, channels: capture.channels, sampleRate: capture.sampleRate, chunks: capture.chunks.length, peak, nonZero, samples, stats: audio.stats() };
  });
  results.pcm = pcm;
  test('Post-limiter AudioWorklet captures real non-silent stereo PCM at or below -1 dBFS', pcm.frames > 1000 && pcm.channels === 2 && pcm.sampleRate === 48000 && pcm.nonZero > 1000 && pcm.peak > 0 && pcm.peak <= 0.8911, { ...pcm, stats: { ...pcm.stats, events: undefined } });

  await page.evaluate(async () => {
    const d = window.racingDebug; d.session.gridSlots = [0, 6, 12, 18, 24, 30];
    await d.startRace({ laps: 3, autopilot: true, skipIntro: true, lighting: 'Golden Hour', quality: 'High', carType: 'GT', livery: 0 });
    d.stepRace(3.1); d.stepRace(3.5); d.setCameraMode('chase'); d.ui.setScreen('racing'); d.ui.hideCountdown();
    d.setRenderEnabled(true); d.stepRace(0); d.setRenderEnabled(false);
  });
  const pack = await page.evaluate(() => {
    const d = window.racingDebug, player = d.player;
    return { state: d.session.state, modelType: d.car.userData.modelType, visibleAi: d.vehicles.slice(1).filter(car => car.position.distanceTo(player.position) < 45).length, distances: d.vehicles.slice(1).map(car => car.position.distanceTo(player.position)), fov: d.pipeline.camera.fov, hud: !!document.querySelector('.hud:not(.hidden)') };
  });
  results.pack = pack;
  test('Pack-battle shot has the selected GT, HUD, valid chase FOV and at least two nearby AI', pack.state === 'racing' && pack.modelType === 'GT' && pack.visibleAi >= 2 && pack.fov >= 60 && pack.fov <= 75 && pack.hud, pack);
  const captureStarted = Date.now(); await page.screenshot({ path: path('./s8-disputa.png'), timeout: 900000 });
  results.captures.s8 = Date.now() - captureStarted; console.log(`CAPTURE s8-disputa ${results.captures.s8} ms`);
  test('No browser runtime, audio or shader errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error|AudioContext|AudioWorklet/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 30) });
} catch (error) { test('P5 harness execution', false, { error: error.stack }); }
finally {
  await writeFile(path('./logs/p5.json'), JSON.stringify(results, null, 2)); await writeFile(path('./logs/p5-console.log'), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(result => !result.pass)) process.exitCode = 1;
