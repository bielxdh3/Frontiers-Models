import { mkdir, writeFile, access } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import os from 'node:os';
import sharp from 'sharp';
import { captureTrackSweep } from './sweep.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const path = name => fileURLToPath(new URL(name, import.meta.url));
await mkdir(path('./logs/'), { recursive: true }); await mkdir(path('./compare/'), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4178', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '', serverReady = false;
server.stdout.on('data', chunk => { serverOutput += chunk; }); server.stderr.on('data', chunk => { serverOutput += chunk; });
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4178/')).ok; } catch {}
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { server.kill('SIGTERM'); throw new Error(`Vite did not become ready: ${serverOutput}`); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); page.setDefaultTimeout(120000);
const consoleLog = [], results = { tests: [], console: consoleLog, captures: {}, performance: {} };
page.on('console', message => consoleLog.push(`${message.type()}: ${message.text()}`)); page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };

async function renderFrozen() {
  await page.evaluate(() => {
    const d = window.racingDebug; d.setRenderEnabled(true);
    if (['grid', 'countdown', 'racing', 'paused', 'results'].includes(d.session.state)) d.stepRace(0); else d.step(0);
    d.setRenderEnabled(false);
  });
}
async function prepareRaceAt(s, config = {}) {
  await page.evaluate(async ({ s, config }) => {
    const d = window.racingDebug; d.setRenderEnabled(false);
    await d.startRace({ laps: 3, autopilot: true, skipIntro: true, carType: 'GT', livery: 0, lighting: 'Golden Hour', quality: 'High', ...config });
    d.stepRace(3.05);
    const length = d.world.track.length;
    d.vehicles.forEach((car, index) => {
      const offset = (index - 2.5) * 5, spawnS = s + offset;
      car.resetAt(spawnS, index % 2 === 0 ? -1.65 : 1.65); car.totalProgress = offset;
      const wrapped = ((spawnS % length) + length) % length;
      car.nextCheckpoint = (Math.floor(wrapped / (length / 12)) + 1) % 12;
      const controller = d.session.controllers[index]; controller.lane = controller.targetLane = 0; controller.overtakeTimer = 0;
    });
    d.setCameraMode('chase'); d.ui.setScreen('racing'); d.ui.hideCountdown(); d.stepRace(0);
  }, { s, config });
}
async function capture(name, setup) {
  await setup(); await renderFrozen(); await page.waitForTimeout(100);
  const started = Date.now(); await page.screenshot({ path: path(`./${name}.png`), timeout: 900000 });
  results.captures[name] = Date.now() - started; console.log(`CAPTURE ${name} ${results.captures[name]} ms`);
}
async function comparison(name, references) {
  const images = await Promise.all([path(`./${name}.png`), ...references.map(file => path(`../refs/${file}`))].map(input => sharp(input).resize(1920, 1080, { fit: 'cover' }).png().toBuffer()));
  const short = name.split('-')[0];
  await sharp({ create: { width: 1920 * images.length, height: 1080, channels: 3, background: '#000000' } })
    .composite(images.map((input, left) => ({ input, left: left * 1920, top: 0 }))).png().toFile(path(`./compare/${short}.png`));
}
async function measurePerformance(label, lighting, quality) {
  await prepareRaceAt(await page.evaluate(() => { const r = window.racingDebug.world.track.zoneRanges.Z3; return (r.start + r.end) / 2; }), { lighting, quality });
  const metrics = await page.evaluate(async ({ lighting, quality }) => {
    const d = window.racingDebug; d.setRenderEnabled(true); d.stepRace(0.1);
    const deltas = []; let previous = null;
    await new Promise(resolve => {
      const frame = now => {
        if (previous !== null) deltas.push(now - previous); previous = now;
        if (deltas.length >= 12) resolve(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    d.setRenderEnabled(false);
    const averageMs = deltas.reduce((sum, value) => sum + value, 0) / deltas.length;
    const sorted = [...deltas].sort((a, b) => b - a), onePercentCount = Math.max(1, Math.ceil(deltas.length * 0.01));
    const worst = sorted.slice(0, onePercentCount), onePercentMs = worst.reduce((sum, value) => sum + value, 0) / worst.length;
    const gl = d.renderer.getContext(), extension = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      lighting, quality, samples: deltas.length, resolution: [innerWidth, innerHeight], pixelRatio: d.renderer.getPixelRatio(),
      averageFps: 1000 / averageMs, onePercentLowFps: 1000 / onePercentMs, averageFrameMs: averageMs, worstFrameMs: Math.max(...deltas),
      activeAiVoices: d.audio.stats().activeAiVoices, cars: d.vehicles.length,
      renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
    };
  }, { lighting, quality });
  results.performance[label] = metrics; console.log('PERFORMANCE', label, metrics);
  test(`${label} performance is measured live with five AI`, metrics.cars === 6 && metrics.activeAiVoices === 5 && metrics.samples === 12 && metrics.averageFps > 0 && metrics.onePercentLowFps > 0 && metrics.resolution[0] === 1920 && metrics.resolution[1] === 1080, metrics);
}

try {
  await page.goto('http://127.0.0.1:4178', { waitUntil: 'networkidle', timeout: 240000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  await page.evaluate(() => window.racingDebug.setRenderEnabled(false));
  const precompile = await page.evaluate(() => window.racingDebug.precompileStats); results.precompile = precompile;
  test('Load precompiles scene and post-processing shaders', precompile?.compiled && precompile.programs > 0 && precompile.milliseconds >= 0, precompile);
  await page.waitForSelector('[data-screen="menu"] [data-action="garage"]', { state: 'visible', timeout: 240000 });
  results.initialUi = await page.evaluate(() => ({ url: location.href, screen: window.racingDebug.ui.currentScreen, menuVisible: !!document.querySelector('[data-screen="menu"]:not(.hidden)'), buttons: [...document.querySelectorAll('[data-screen="menu"] button')].map(button => button.dataset.action) }));
  await page.click('[data-screen="menu"] [data-action="garage"]'); await page.click('[data-screen="garage"] [data-action="setup"]'); await page.click('[data-screen="setup"] [data-action="start"]');
  await page.waitForFunction(() => window.racingDebug.audio.unlocked, null, { timeout: 180000 });
  await page.evaluate(() => { const d = window.racingDebug; d.setAutopilot(true); d.setRenderEnabled(false); d.stepRace(3.05); });
  const validation = await page.evaluate(() => window.racingDebug.validateWorld()); results.world = validation;
  test('P6 world invariants remain clean', validation.valid, validation.metrics);
  const high = await page.evaluate(() => window.racingDebug.pipelineStats()); results.high = high;
  test('High preserves CSM, SSAO, ACES, MSAA and SMAA', high.csm.activeCascades >= 3 && high.csm.shadowMapSize >= 2048 && high.ao.active && high.toneMapping === 'ACES Filmic' && high.msaaSamples >= 4 && high.smaa, high);
  const low = await page.evaluate(() => {
    const d = window.racingDebug, nearBefore = [], farBefore = [];
    d.world.woods.group.traverse(object => { if (!object.isInstancedMesh) return; if (/radial alpha-cutout canopy/.test(object.name)) nearBefore.push(object.count); if (/deep woodland/.test(object.name)) farBefore.push(object.count); });
    d.setQuality('Low'); const nearAfter = [], farAfter = [];
    d.world.woods.group.traverse(object => { if (!object.isInstancedMesh) return; if (/radial alpha-cutout canopy/.test(object.name)) nearAfter.push(object.count); if (/deep woodland/.test(object.name)) farAfter.push(object.count); });
    const stats = d.pipelineStats(), pixelRatio = d.renderer.getPixelRatio(); d.setQuality('High');
    return { stats, pixelRatio, nearBefore, farBefore, nearAfter, farAfter };
  }); results.low = low;
  test('Low scales live renderer, shadows, post chain and only distant vegetation', low.stats.ao.active === false && low.stats.bloom === false && low.stats.msaaSamples === 0 && low.stats.smaa && low.stats.csm.activeCascades === 1 && low.stats.csm.shadowMapSize === 1024 && low.pixelRatio <= 0.75 && low.nearAfter.every((count, i) => count === low.nearBefore[i]) && low.farAfter.every((count, i) => count > 0 && count < low.farBefore[i]), low);
  const materialAudit = await page.evaluate(() => window.racingDebug.materialAudit()), zoneAudit = await page.evaluate(() => window.racingDebug.zoneAudit());
  results.materials = materialAudit; results.zones = zoneAudit;
  test('Live PBR and zone audits remain complete', materialAudit.length >= 12 && materialAudit.every(material => !material.generated && material.albedoSize?.[0] >= 1024 && material.normalSize?.[0] >= 1024 && material.anisotropy >= 8) && zoneAudit.Z3.units >= 60 && zoneAudit.Z3.archetypes >= 5 && zoneAudit.Z4.species.length >= 4, { materials: materialAudit.length, Z3: zoneAudit.Z3, Z4: zoneAudit.Z4 });

  await capture('s1-reta-orla', async () => { await prepareRaceAt(92); await page.evaluate(() => { const d = window.racingDebug; d.setInput({ throttle: 0.9, steer: 0, brake: 0, nitro: true }); d.stepRace(2.6); d.setCameraMode('chase'); }); });
  const chaseDistance = await page.evaluate(() => window.racingDebug.pipeline.camera.position.distanceTo(window.racingDebug.player.position));
  test('S1 chase camera resets to the player after deterministic acceleration', chaseDistance < 12, { meters: chaseDistance });
  await capture('s2-grid-3-4', () => page.evaluate(() => { const d = window.racingDebug; d.setLighting('Golden Hour'); d.setQuality('High'); d.resetCar(34, 0); d.showcase(); }));
  await capture('s3-praia-espuma', async () => { await prepareRaceAt(150); await page.evaluate(() => { const d = window.racingDebug; d.shoreline(); d.ui.setScreen('racing'); }); });
  await capture('s4-falesia-mirante', async () => { const s = await page.evaluate(() => window.racingDebug.world.cliffside.overlookS); await prepareRaceAt(s - 30); await page.evaluate(() => { const d = window.racingDebug; d.cliffside(); d.ui.setScreen('racing'); }); });
  const villageCapture = quality => async () => { const s = await page.evaluate(() => window.racingDebug.world.village.getStreetPose().s); await prepareRaceAt(s + 10, { quality }); await page.evaluate(() => { const d = window.racingDebug; d.villageStreet(); d.ui.setScreen('racing'); }); };
  await capture('s5-vila-rua', villageCapture('High'));
  await capture('s6-bosque-luz', async () => { const s = await page.evaluate(() => window.racingDebug.world.woods.getWoodsPose().s); await prepareRaceAt(s - 30); await page.evaluate(() => { const d = window.racingDebug; d.woods(); d.ui.setScreen('racing'); }); });
  await capture('s7-ponte-ou-tunel', async () => { const s = await page.evaluate(() => window.racingDebug.world.terrain.bridgeSpan.center); await prepareRaceAt(s - 6); await page.evaluate(() => { const d = window.racingDebug; d.bridge(); d.ui.setScreen('racing'); }); });
  await capture('s8-disputa', async () => { await prepareRaceAt(24); await page.evaluate(() => { const d = window.racingDebug; d.stepRace(3.5); d.setCameraMode('chase'); }); });
  await capture('s9-close-pista', async () => {
    const s = await page.evaluate(() => window.racingDebug.world.track.zoneRanges.Z2.start + 65); await prepareRaceAt(s);
    await page.evaluate(s => {
      const d = window.racingDebug, frame = d.world.track.frameAt(s), camera = d.pipeline.camera; d.setCameraMode('static');
      camera.position.copy(frame.position).addScaledVector(frame.right, frame.width / 2 + 2.1).addScaledVector(frame.tangent, -5).add({ x: 0, y: 1.15, z: 0 });
      camera.lookAt(frame.position.clone().addScaledVector(frame.tangent, 10).add({ x: 0, y: 0.15, z: 0 })); camera.fov = 57; camera.updateProjectionMatrix(); d.ui.setScreen('racing');
    }, s);
  });
  await capture('s10-baixa-vila', villageCapture('Low'));
  await capture('s11-escala', () => page.evaluate(() => {
    const d = window.racingDebug, pose = d.world.village.getScalePose(), unit = pose.unit, side = unit.userData.side, s = unit.userData.s, frame = d.world.track.frameAt(s);
    d.resetCar(s - 3, side * (frame.width / 2 - 1.1)); d.villageScale();
    const camera = d.pipeline.camera; camera.position.copy(d.world.track.pointAt(s + 3, side * (frame.width / 2 + 0.8)).position).add({ x: 0, y: 1.6, z: 0 });
    camera.lookAt(pose.target.clone().lerp(d.player.position, 0.32).add({ x: 0, y: 0.65, z: 0 })); camera.fov = 53; camera.updateProjectionMatrix();
  }));
  await capture('s12-mapa', () => page.evaluate(() => window.racingDebug.overhead()));
  await capture('s13-night-coast', async () => { await prepareRaceAt(150, { lighting: 'Night' }); await page.evaluate(() => { const d = window.racingDebug; d.setInput({ throttle: 0.9, steer: 0, brake: 0, nitro: true }); d.stepRace(2); d.setCameraMode('chase'); }); });
  await capture('s14-night-village', async () => { const s = await page.evaluate(() => window.racingDebug.world.village.getStreetPose().s); await prepareRaceAt(s + 9, { lighting: 'Night' }); await page.evaluate(() => { const d = window.racingDebug; d.villageStreet(); d.ui.setScreen('racing'); }); });
  const night = await page.evaluate(() => window.racingDebug.nightAudit()); results.night = night;
  await capture('s15-cockpit', async () => { await prepareRaceAt(740); await page.evaluate(() => { const d = window.racingDebug; d.setInput({ throttle: 0.75, steer: 0.65, brake: 0, nitro: false }); d.stepRace(1.2); d.setCameraMode('cockpit'); }); });
  test('Final Night gameplay retains all vehicle lights and village lamps', night.length === 6 && night.every(rig => rig.enabled && rig.functional && rig.headlightIntensity > 0 && rig.villageLampsOn >= 20), night);
  const shaderPrograms = await page.evaluate(() => window.racingDebug.renderer.info.programs.length); results.shaderPrograms = shaderPrograms;
  test('Zone and camera captures do not create unbounded shader variants', shaderPrograms <= 200, { initial: precompile.programs, final: shaderPrograms, ceiling: 200 });

  await comparison('s1-reta-orla', ['01-golden-hour-palmeiras.jpg', '02-costa-praia-falesia.jpg']);
  await comparison('s2-grid-3-4', ['11-carro-pintura-vidro-rodas.jpg']);
  await comparison('s3-praia-espuma', ['02-costa-praia-falesia.jpg', '04-agua-margem-pedras.jpg']);
  await comparison('s4-falesia-mirante', ['02-costa-praia-falesia.jpg']);
  await comparison('s5-vila-rua', ['05-vila-igreja-densidade.jpg', '06-vila-pedra-disputa.jpg', '07-vila-paredes-velocidade.jpg']);
  await comparison('s6-bosque-luz', ['08-vegetacao-densa.jpg', '10-luz-rasante-floresta.jpg']);
  await comparison('s7-ponte-ou-tunel', ['14-ponte-terreno.jpg']);
  await comparison('s8-disputa', ['09-vegetacao-curva-disputa.jpg', '13-pelotao-ia-lado-a-lado.jpg']);

  await measurePerformance('highGolden', 'Golden Hour', 'High');
  await measurePerformance('highNight', 'Night', 'High');
  await measurePerformance('lowGolden', 'Golden Hour', 'Low');
  await prepareRaceAt(await page.evaluate(() => { const r = window.racingDebug.world.track.zoneRanges.Z3; return (r.start + r.end) / 2; }), { quality: 'High' });
  await page.evaluate(() => { const d = window.racingDebug; d.renderer.info.autoReset = false; d.renderer.info.reset(); }); await renderFrozen();
  const sceneStats = await page.evaluate(() => {
    const d = window.racingDebug, materials = new Set(); let meshes = 0, instancedMeshes = 0, visibleMeshes = 0, triangles = 0, visibleTriangles = 0;
    const count = (object, visible) => {
      if (!object.isMesh || !object.geometry) return;
      const materialList = Array.isArray(object.material) ? object.material : [object.material]; materialList.forEach(material => materials.add(material));
      const instances = object.isInstancedMesh ? object.count : 1, geometryTriangles = (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3;
      meshes++; if (object.isInstancedMesh) instancedMeshes++; triangles += geometryTriangles * instances;
      if (visible) { visibleMeshes++; visibleTriangles += geometryTriangles * instances; }
    };
    d.scene.traverse(object => count(object, false)); visibleMeshes = 0; d.scene.traverseVisible(object => { if (object.isMesh) visibleMeshes++; });
    const gl = d.renderer.getContext(), extension = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      extractedAt: new Date().toISOString(), scene: { meshes, instancedMeshes, visibleMeshes, triangles, materials: materials.size },
      renderer: { info: { render: { ...d.renderer.info.render }, memory: { ...d.renderer.info.memory }, programs: d.renderer.info.programs.length }, pixelRatio: d.renderer.getPixelRatio(), drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], vendor: extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR), device: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) },
      world: d.validateWorld(), cars: d.auditCars(), pipeline: d.pipelineStats(), precompile: d.precompileStats, materials: d.materialAudit(), zones: d.zoneAudit(), audio: d.audio.stats(),
    };
  });
  await page.evaluate(() => { window.racingDebug.renderer.info.autoReset = true; });
  sceneStats.performance = results.performance; sceneStats.browser = { version: browser.version(), userAgent: await page.evaluate(() => navigator.userAgent), hardwareConcurrency: await page.evaluate(() => navigator.hardwareConcurrency) };
  sceneStats.host = { platform: process.platform, release: os.release(), cpu: os.cpus()[0]?.model, logicalCpus: os.cpus().length, memoryGB: os.totalmem() / 1024 ** 3 };
  await writeFile(path('./scene-stats.json'), JSON.stringify(sceneStats, null, 2)); results.sceneStats = { scene: sceneStats.scene, renderer: sceneStats.renderer, browser: sceneStats.browser, host: sceneStats.host };
  test('Runtime scene stats contain live graph, renderer, car, pipeline and audio audits', sceneStats.scene.meshes > 100 && sceneStats.scene.triangles > 100000 && sceneStats.cars.every(car => car.pass) && sceneStats.audio.playerBands >= 4 && sceneStats.renderer.info.programs > 0, results.sceneStats);

  results.sweep = await captureTrackSweep(page, path, { url: 'http://127.0.0.1:4178', consoleLog });
  test('25 m sweep covers the whole circuit on High and Low', results.sweep.count === Math.ceil(validation.metrics.lengthMeters / 25) && results.sweep.files === results.sweep.count * 2 && results.sweep.auditedFiles === results.sweep.files && results.sweep.invalidFrames === 0, { count: results.sweep.count, files: results.sweep.files, auditedFiles: results.sweep.auditedFiles, invalidFrames: results.sweep.invalidFrames });
  const mandatory = ['s1-reta-orla', 's2-grid-3-4', 's3-praia-espuma', 's4-falesia-mirante', 's5-vila-rua', 's6-bosque-luz', 's7-ponte-ou-tunel', 's8-disputa', 's9-close-pista', 's10-baixa-vila', 's11-escala', 's12-mapa', 's13-night-coast', 's14-night-village', 's15-cockpit'];
  const dimensions = [];
  for (const name of mandatory) { const file = path(`./${name}.png`); await access(file); const metadata = await sharp(file).metadata(); dimensions.push({ name, width: metadata.width, height: metadata.height }); }
  results.dimensions = dimensions;
  test('All S1–S15 files exist at exactly 1920×1080', dimensions.every(image => image.width === 1920 && image.height === 1080), dimensions);
  test('No P6 browser runtime, audio or shader errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error|AudioContext|AudioWorklet/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 30) });
} catch (error) { test('P6 harness execution', false, { error: error.stack }); }
finally {
  await writeFile(path('./logs/p6.json'), JSON.stringify(results, null, 2)); await writeFile(path('./logs/p6-console.log'), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(result => !result.pass)) process.exitCode = 1;
