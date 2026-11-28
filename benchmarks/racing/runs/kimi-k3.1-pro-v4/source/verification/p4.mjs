import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const path = name => fileURLToPath(new URL(name, import.meta.url));
await mkdir(path('./logs/'), { recursive: true }); await mkdir(path('./compare/'), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4176', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '', serverReady = false;
server.stdout.on('data', chunk => { serverOutput += chunk; }); server.stderr.on('data', chunk => { serverOutput += chunk; });
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4176/')).ok; } catch { /* wait */ }
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { server.kill('SIGTERM'); throw new Error(`Vite did not become ready: ${serverOutput}`); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const consoleLog = [], results = { tests: [], console: consoleLog, captures: {} };
page.on('console', msg => consoleLog.push(`${msg.type()}: ${msg.text()}`)); page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };
async function comparison(output, capture, references) {
  const images = await Promise.all([capture, ...references].map(input => sharp(input).resize(1920, 1080, { fit: 'cover' }).png().toBuffer()));
  await sharp({ create: { width: 1920 * images.length, height: 1080, channels: 3, background: '#000000' } }).composite(images.map((input, left) => ({ input, left: left * 1920, top: 0 }))).png().toFile(output);
}
async function capture(name, setup) {
  await page.evaluate(setup); await page.waitForTimeout(650);
  const started = Date.now(); await page.screenshot({ path: path(`./${name}.png`), timeout: 900000 });
  results.captures[name] = Date.now() - started; console.log(`CAPTURE ${name} ${results.captures[name]} ms`);
}
try {
  await page.goto('http://127.0.0.1:4176', { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  const validation = await page.evaluate(() => window.racingDebug.validateWorld()); results.world = validation;
  test('P4 world invariants', validation.valid, validation);
  const zones = await page.evaluate(() => window.racingDebug.zoneAudit()); results.zones = zones;
  test('Z2 triplanar climb and guardrails', zones.Z2.triplanar && zones.Z2.corners >= 3 && zones.Z2.elevationGain >= 40, zones.Z2);
  test('Z3 multi-depth village and landmark', zones.Z3.units >= 60 && zones.Z3.archetypes >= 5 && zones.Z3.depthTiers >= 2 && zones.Z3.landmark, { units: zones.Z3.units, archetypes: zones.Z3.archetypes, depthTiers: zones.Z3.depthTiers, landmark: zones.Z3.landmark, lamps: zones.Z3.lamps });
  test('Z4 species, strata and anchored bridge', zones.Z4.species.length >= 4 && zones.Z4.strata.shrubs >= 160 && zones.Z4.strata.groundcover >= 400 && zones.Z4.bridge.anchored, zones.Z4);

  await capture('s4-falesia-mirante', () => { const d = window.racingDebug, s = d.world.cliffside.overlookS; d.setTimeScale(0.1); d.resetCar(s - 30, 0); d.setInput({ throttle: 0.75, steer: 0, brake: 0, nitro: false }); d.step(0.4); d.cliffside(); });
  await capture('s5-vila-rua', () => { const d = window.racingDebug, pose = d.world.village.getStreetPose(); d.resetCar(pose.s + 10, 0); d.step(0.25); d.villageStreet(); });
  await capture('s6-bosque-luz', () => { const d = window.racingDebug, pose = d.world.woods.getWoodsPose(); d.resetCar(pose.s + 9, 0); d.step(0.25); d.woods(); });
  await capture('s7-ponte-ou-tunel', () => { const d = window.racingDebug, span = d.world.terrain.bridgeSpan; d.resetCar(span.center - 6, 0); d.step(0.2); d.bridge(); });
  await comparison(path('./compare/s4.png'), path('./s4-falesia-mirante.png'), [path('../refs/02-costa-praia-falesia.jpg')]);
  await comparison(path('./compare/s5.png'), path('./s5-vila-rua.png'), [path('../refs/05-vila-igreja-densidade.jpg'), path('../refs/06-vila-pedra-disputa.jpg'), path('../refs/07-vila-paredes-velocidade.jpg')]);
  await comparison(path('./compare/s6.png'), path('./s6-bosque-luz.png'), [path('../refs/08-vegetacao-densa.jpg'), path('../refs/10-luz-rasante-floresta.jpg')]);
  await comparison(path('./compare/s7.png'), path('./s7-ponte-ou-tunel.png'), [path('../refs/14-ponte-terreno.jpg')]);

  await capture('s13-night-coast', () => { const d = window.racingDebug; d.setLighting('Night'); d.resetCar(150, 0); d.setCameraMode('chase'); d.setInput({ throttle: 0.9, steer: 0, brake: 0, nitro: true }); d.step(2.0); });
  await capture('s14-night-village', () => { const d = window.racingDebug, pose = d.world.village.getStreetPose(); d.resetCar(pose.s + 9, 0); d.step(0.3); d.villageStreet(); });
  const night = await page.evaluate(() => window.racingDebug.nightAudit()); results.night = night;
  test('Night functional headlights, tail lights and village lamps', night.every(rig => rig.enabled && rig.functional && rig.headlightIntensity > 0 && rig.tailIntensity > 0 && rig.villageLampsOn >= 20), night);
  test('No browser runtime or shader errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 20) });
} catch (error) { test('P4 harness execution', false, { error: error.stack }); }
finally {
  await writeFile(path('./logs/p4.json'), JSON.stringify(results, null, 2)); await writeFile(path('./logs/p4-console.log'), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(result => !result.pass)) process.exitCode = 1;
