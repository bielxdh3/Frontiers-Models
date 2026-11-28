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
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4174', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk; }); server.stderr.on('data', chunk => { serverOutput += chunk; });
let serverReady = false;
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4174/')).ok; } catch { /* wait for Vite */ }
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { console.error(serverOutput); server.kill('SIGTERM'); throw new Error('Vite did not become ready'); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const consoleLog = [], results = { tests: [], console: consoleLog };
page.on('console', msg => consoleLog.push(`${msg.type()}: ${msg.text()}`)); page.on('pageerror', e => consoleLog.push(`PAGE ERROR: ${e.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };
try {
  await page.goto('http://127.0.0.1:4174', { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  await page.waitForTimeout(2000);
  const audits = await page.evaluate(() => window.racingDebug.auditCars()); results.cars = audits;
  audits.forEach(audit => test(`${audit.model} LOD0 / wheels / cockpit`, audit.pass, audit));
  const stats = await page.evaluate(() => window.racingDebug.pipelineStats()); results.pipeline = stats;
  test('High desktop pipeline', stats.csm.active && stats.csm.cascades >= 3 && stats.csm.shadowMapSize >= 2048 && stats.ao.active && stats.toneMapping === 'ACES Filmic' && stats.msaaSamples >= 4 && stats.smaa, stats);
  await page.evaluate(() => { const d = window.racingDebug; d.setTimeScale(0.1); d.resetCar(34, 0); d.showcase(); d.step(0); d.setRenderEnabled(false); });
  await page.screenshot({ path: path('./s2-grid-3-4.png'), timeout: 900000 });
  await sharp(path('./s2-grid-3-4.png')).resize(1920, 1080).toBuffer().then(async image => {
    await sharp({ create: { width: 3840, height: 1080, channels: 3, background: '#000000' } })
      .composite([{ input: image, left: 0, top: 0 }, { input: path('../refs/11-carro-pintura-vidro-rodas.jpg'), left: 1920, top: 0 }]).png().toFile(path('./compare/s2.png'));
  });
  const cockpit = await page.evaluate(() => {
    const d = window.racingDebug; d.resetCar(740, 0); d.setInput({ throttle: 0.75, steer: 0.65, brake: 0, nitro: false }); d.step(1.2); d.setCameraMode('cockpit');
    d.setRenderEnabled(true); d.step(0); d.setRenderEnabled(false);
    return d.getCarState();
  });
  await page.screenshot({ path: path('./s15-cockpit.png'), timeout: 900000 });
  results.cockpit = cockpit;
  test('Cockpit steering rotates with input', Math.abs(cockpit.steeringWheelRotation) > 0.1, { steeringWheelRotation: cockpit.steeringWheelRotation, carSteer: cockpit.steer });
  test('No browser runtime errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 10) });
} catch (error) { test('P2 harness execution', false, { error: error.stack }); }
finally {
  await writeFile(path('./logs/p2.json'), JSON.stringify(results, null, 2)); await writeFile(path('./logs/p2-console.log'), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(t => !t.pass)) process.exitCode = 1;
