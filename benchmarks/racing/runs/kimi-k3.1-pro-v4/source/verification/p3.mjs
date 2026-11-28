import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const path = name => fileURLToPath(new URL(name, import.meta.url));
await mkdir(path('./logs/'), { recursive: true });
await mkdir(path('./compare/'), { recursive: true });
await mkdir(path('./shots/'), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4175', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk; });
server.stderr.on('data', chunk => { serverOutput += chunk; });
let serverReady = false;
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4175/')).ok; } catch { /* wait for Vite */ }
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { server.kill('SIGTERM'); throw new Error(`Vite did not become ready: ${serverOutput}`); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const consoleLog = [], results = { tests: [], console: consoleLog };
page.on('console', msg => consoleLog.push(`${msg.type()}: ${msg.text()}`));
page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };
async function comparison(output, capture, references) {
  const inputs = [capture, ...references];
  const images = await Promise.all(inputs.map(input => sharp(input).resize(1920, 1080, { fit: 'cover' }).png().toBuffer()));
  await sharp({ create: { width: 1920 * images.length, height: 1080, channels: 3, background: '#000000' } })
    .composite(images.map((input, left) => ({ input, left: left * 1920, top: 0 }))).png().toFile(output);
}
try {
  await page.goto('http://127.0.0.1:4175', { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  const validation = await page.evaluate(() => window.racingDebug.validateWorld());
  results.world = validation;
  test('P3 world invariants', validation.valid, validation.metrics);
  const materials = await page.evaluate(() => window.racingDebug.materialAudit());
  results.materials = materials;
  const asphalt = materials.find(material => material.name === 'asphalt');
  test('All PBR sets have real local albedo and normal images', materials.length >= 12 && materials.every(material => material.albedoSize?.[0] >= 1024 && material.normalSize?.[0] >= 1024 && !material.generated));
  test('Asphalt is 2048² with 8x–16x filtering', asphalt.albedoSize[0] >= 2048 && asphalt.normalSize[0] >= 2048 && asphalt.anisotropy >= 8, asphalt);
  const waterfront = await page.evaluate(() => window.racingDebug.waterfrontAudit());
  results.waterfront = waterfront;
  test('Z1 water, wet sand and animated foam', waterfront.depthShadedWater && waterfront.animatedWaves && waterfront.shorelineFoam && waterfront.rockFoam && waterfront.wetSand, waterfront);
  const z1Length = validation.metrics ? (await page.evaluate(() => { const r = window.racingDebug.world.track.zoneRanges.Z1; return r.end - r.start; })) : 1;
  test('Z1 integrated prop density and exclusion', waterfront.props / z1Length * 100 >= 12 && waterfront.rigidObstacleViolations === 0, { props: waterfront.props, z1Length, per100m: waterfront.props / z1Length * 100 });

  await page.evaluate(() => {
    const d = window.racingDebug;
    d.setTimeScale(0.1); d.setRenderEnabled(false); d.resetCar(92, 0); d.setCameraMode('chase');
    d.setInput({ throttle: 0.9, steer: 0, brake: 0, nitro: true }); d.step(2.6);
    for (let i = 0; i < 180; i++) d.step(0);
    d.setRenderEnabled(true); d.step(0);
  });
  results.sceneCost = await page.evaluate(() => {
    let meshes = 0, triangles = 0;
    window.racingDebug.scene.traverse(object => { if (object.isMesh) { meshes++; const g = object.geometry; triangles += g?.index ? g.index.count / 3 : (g?.attributes.position.count ?? 0) / 3; } });
    return { meshes, triangles };
  });
  const chaseCamera = await page.evaluate(() => {
    const d = window.racingDebug, camera = d.pipeline.renderPass.camera;
    return { fov: camera.fov, distance: camera.position.distanceTo(d.player.position), up: camera.up.toArray() };
  });
  test('S1 chase camera has a finite 60–75 degree FOV and close framing', Number.isFinite(chaseCamera.fov) && chaseCamera.fov >= 60 && chaseCamera.fov <= 75 && chaseCamera.distance >= 5.5 && chaseCamera.distance <= 8.5 && chaseCamera.up[1] === 1, chaseCamera);
  const captureStarted = Date.now();
  await page.screenshot({ path: path('./s1-reta-orla.png'), timeout: 900000 });
  console.log(`S1 software capture completed in ${Date.now() - captureStarted} ms`, results.sceneCost);
  results.s1CaptureMs = Date.now() - captureStarted;
  await page.evaluate(() => { const d = window.racingDebug; d.setRenderEnabled(false); d.shoreline(); d.setRenderEnabled(true); d.step(0); d.setRenderEnabled(false); });
  await page.screenshot({ path: path('./s3-praia-espuma.png'), timeout: 900000 });
  await comparison(path('./compare/s1.png'), path('./s1-reta-orla.png'), [path('../refs/01-golden-hour-palmeiras.jpg'), path('../refs/02-costa-praia-falesia.jpg')]);
  await comparison(path('./compare/s3.png'), path('./s3-praia-espuma.png'), [path('../refs/02-costa-praia-falesia.jpg'), path('../refs/04-agua-margem-pedras.jpg')]);

  await page.evaluate(() => { const d = window.racingDebug; d.setQuality('Low'); d.resetCar(92, 0); d.setCameraMode('chase'); d.step(0.2); d.setRenderEnabled(true); d.step(0); d.setRenderEnabled(false); });
  await page.screenshot({ path: path('./shots/s1-low.png'), timeout: 900000 });
  await page.evaluate(() => { const d = window.racingDebug; d.shoreline(); d.setRenderEnabled(true); d.step(0); d.setRenderEnabled(false); });
  await page.screenshot({ path: path('./shots/s3-low.png'), timeout: 900000 });
  test('No browser runtime or shader errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 12) });
} catch (error) {
  test('P3 harness execution', false, { error: error.stack });
} finally {
  await writeFile(path('./logs/p3.json'), JSON.stringify(results, null, 2));
  await writeFile(path('./logs/p3-console.log'), consoleLog.join('\n'));
  await browser.close();
  server.kill('SIGTERM');
}
if (results.tests.some(result => !result.pass)) process.exitCode = 1;
