import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
await mkdir(new URL('./logs/', import.meta.url), { recursive: true });
await mkdir(new URL('./shots/', import.meta.url), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4173'], { cwd: root, stdio: 'pipe' });
await new Promise(resolve => setTimeout(resolve, 1800));
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const consoleLog = [];
page.on('console', msg => consoleLog.push(`${msg.type()}: ${msg.text()}`));
page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const results = { tests: [], console: consoleLog };
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };
try {
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  const validation = await page.evaluate(() => window.racingDebug.validateWorld());
  results.world = validation;
  test('P1 world invariants', validation.valid, validation.metrics);
  await page.evaluate(() => { const d = window.racingDebug; d.setTimeScale(0.1); d.overhead(); d.setRenderEnabled(false); });
  await page.screenshot({ path: fileURLToPath(new URL('./s12-mapa.png', import.meta.url)), timeout: 900000 });
  await page.evaluate(() => window.racingDebug.setCameraMode('chase'));
  const steering = await page.evaluate(() => {
    const d = window.racingDebug;
    const run = steer => {
      d.resetCar(80, 0); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: false }); d.step(2.0);
      const start = d.getCarState(); const f = d.world.track.frameAt(start.s);
      d.setInput({ throttle: 0.65, steer, brake: 0, nitro: false }); d.step(0.6);
      const end = d.getCarState();
      const dx = end.position[0] - start.position[0], dz = end.position[2] - start.position[2];
      return { start, end, rightDisplacement: dx * f.right.x + dz * f.right.z, yawDelta: end.yaw - start.yaw };
    };
    return { right: run(1), left: run(-1) };
  });
  results.steering = steering;
  test('D steers right', steering.right.rightDisplacement > 0 && steering.right.yawDelta > 0, steering.right);
  test('A steers left', steering.left.rightDisplacement < 0 && steering.left.yawDelta < 0, steering.left);
  const nitro = await page.evaluate(() => {
    const d = window.racingDebug; d.resetCar(80, 0);
    d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: false }); d.step(3); const normal = d.getCarState();
    d.resetCar(80, 0); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: true }); d.step(3); const boosted = d.getCarState();
    return { normal, boosted };
  });
  results.nitro = nitro;
  test('Nitro increases speed and drains meter', nitro.boosted.speedKmh > nitro.normal.speedKmh && nitro.boosted.nitro < nitro.normal.nitro, { normalSpeed: nitro.normal.speedKmh, boostedSpeed: nitro.boosted.speedKmh, normalNitro: nitro.normal.nitro, boostedNitro: nitro.boosted.nitro });
  const lap = await page.evaluate(() => {
    const d = window.racingDebug; d.resetCar(25, 0); d.setAutopilot(true); d.setTimeScale(1);
    const started = performance.now(); let steps = 0;
    while (d.player.completedLaps < 1 && steps < 120 * 240) { d.step(1 / 120); steps++; }
    return { completed: d.player.completedLaps, seconds: d.player.raceTime, wallMs: performance.now() - started, state: d.getCarState(), events: d.world.events.filter(e => e.type === 'safety-reset') };
  });
  results.lap = lap;
  test('One complete autopilot lap', lap.completed >= 1 && lap.events.length === 0, lap);
} catch (error) {
  test('P1 harness execution', false, { error: error.stack });
} finally {
  await writeFile(new URL('./logs/p1.json', import.meta.url), JSON.stringify(results, null, 2));
  await writeFile(new URL('./logs/p1-console.log', import.meta.url), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(t => !t.pass)) process.exitCode = 1;
