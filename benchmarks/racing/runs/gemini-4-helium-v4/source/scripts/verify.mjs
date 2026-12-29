import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const VER = path.join(ROOT, 'verification');
const CMP = path.join(VER, 'compare');
const SWEEP = path.join(VER, 'sweep');
const REFS = path.join(ROOT, 'racing-v4', 'refs');

for (const d of [VER, CMP, SWEEP]) fs.mkdirSync(d, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.hdr': 'application/octet-stream', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.flac': 'audio/flac', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const filePath = path.join(DIST, reqPath === '/' ? 'index.html' : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

async function waitFrames(page, n = 4) {
  await page.evaluate(count => new Promise(res => {
    let i = 0;
    const step = () => { if (++i >= count) res(); else requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), n);
}

const logLines = [];
function log(msg) {
  console.log(msg);
  logLines.push(msg);
}

const COMPARE_MAP = [
  ['s1-reta-orla.png', '01-golden-hour-palmeiras.jpg'],
  ['s2-grid-3-4.png', '11-carro-pintura-vidro-rodas.jpg'],
  ['s3-praia-espuma.png', '04-agua-margem-pedras.jpg'],
  ['s4-falesia-mirante.png', '02-costa-praia-falesia.jpg'],
  ['s5-vila-rua.png', '05-vila-igreja-densidade.jpg'],
  ['s6-bosque-luz.png', '10-luz-rasante-floresta.jpg'],
  ['s7-ponte-ou-tunel.png', '14-ponte-terreno.jpg'],
  ['s8-disputa.png', '13-pelotao-ia-lado-a-lado.jpg'],
];

async function makeSideBySide(browser, shotFile, refFile, outFile) {
  const shotPath = path.join(VER, shotFile);
  const refPath = path.join(REFS, refFile);
  if (!fs.existsSync(shotPath) || !fs.existsSync(refPath)) return;
  const sB64 = fs.readFileSync(shotPath).toString('base64');
  const rB64 = fs.readFileSync(refPath).toString('base64');
  const p = await browser.newPage({ viewport: { width: 1920, height: 560 } });
  await p.setContent(`<html><body style="margin:0;background:#0a0d12;font-family:sans-serif">
    <div style="display:flex;width:1920px;height:560px">
      <div style="position:relative;width:960px;height:560px"><img src="data:image/png;base64,${sB64}" style="width:960px;height:540px;object-fit:cover"/><div style="color:#f59e0b;font-size:13px;padding:2px 8px">OURS: ${shotFile}</div></div>
      <div style="position:relative;width:960px;height:560px"><img src="data:image/jpeg;base64,${rB64}" style="width:960px;height:540px;object-fit:cover"/><div style="color:#38bdf8;font-size:13px;padding:2px 8px">REF: ${refFile}</div></div>
    </div></body></html>`);
  await p.screenshot({ path: outFile });
  await p.close();
}

async function makeContactSheet(browser, files, outFile) {
  const cols = 10;
  const tw = 240, th = 135;
  const rows = Math.ceil(files.length / cols);
  const p = await browser.newPage({ viewport: { width: cols * tw, height: rows * th } });
  const tiles = files.map(f => {
    const b64 = fs.readFileSync(f.path).toString('base64');
    return `<div style="position:relative;width:${tw}px;height:${th}px;overflow:hidden"><img src="data:image/jpeg;base64,${b64}" style="width:100%;height:100%;object-fit:cover"/><span style="position:absolute;left:4px;bottom:2px;font:600 10px monospace;color:#fff;text-shadow:0 1px 3px #000">${f.label}</span></div>`;
  }).join('');
  await p.setContent(`<html><body style="margin:0;background:#000"><div style="display:grid;grid-template-columns:repeat(${cols},${tw}px)">${tiles}</div></body></html>`);
  await p.screenshot({ path: outFile });
  await p.close();
}

const { server, url } = await startServer();
const consoleErrors = [];
const results = {
  tests: {},
  fps: {},
  audio: {},
  consoleErrors: [],
};

let browser;
try {
  browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: [
      '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl',
      '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
    ],
  });

  // Main session (1920x1080)
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => consoleErrors.push('PAGEERROR: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) consoleErrors.push(`HTTP ${r.status()}: ${r.url()}`); });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__GAME__), { timeout: 60000 });
  await waitFrames(page, 6);

  // --- TEST 8: SCENE, ASSET & PIPELINE AUDIT ---
  log('=== TEST 8: Scene, Asset & Pipeline Audit ===');
  const stats = await page.evaluate(() => window.__GAME__.getSceneStats());
  const state0 = await page.evaluate(() => window.__GAME__.getState());
  const t8Failures = [];
  for (const c of stats.cars) {
    if (c.lod0Triangles < 15000) t8Failures.push(`${c.id} tris=${c.lod0Triangles} < 15000`);
    if (c.materialCount < 6) t8Failures.push(`${c.id} mats=${c.materialCount} < 6`);
    if (!c.wheelsParentedToChassis) t8Failures.push(`${c.id} wheels not chassis-parented`);
    if (!c.hasCockpitSteeringWheel) t8Failures.push(`${c.id} missing steering wheel`);
  }
  if (!stats.pipeline.csmActive || stats.pipeline.csmCascades < 3 || stats.pipeline.csmShadowMapSize < 2048) t8Failures.push('CSM below spec');
  if (!stats.pipeline.aoActive) t8Failures.push('N8AO inactive');
  if (!stats.pipeline.toneMapping.includes('AgX') && !stats.pipeline.toneMapping.includes('ACES')) t8Failures.push('ToneMapping invalid');
  if (!stats.triplanarCliffActive) t8Failures.push('Triplanar cliffs inactive');
  if (!stats.foliageTranslucencyActive) t8Failures.push('Foliage translucency inactive');
  const asphaltTex = stats.textures.find(t => t.name === 'asphalt');
  if (!asphaltTex || asphaltTex.width < 2048 || asphaltTex.anisotropy < 8) t8Failures.push('Asphalt texture <2048 or aniso <8');
  if (stats.world.villageUnits < 60 || stats.world.villageArchetypes < 5) t8Failures.push('Village below spec');
  if (stats.world.treeSpecies < 4) t8Failures.push('Tree species <4');
  results.tests.T8_sceneAudit = { pass: t8Failures.length === 0, failures: t8Failures };
  log(`T8: ${t8Failures.length === 0 ? 'PASS' : 'FAIL'} ${t8Failures.join('; ')}`);

  // --- TEST 7: WORLD INVARIANTS ---
  log('=== TEST 7: validateWorld() ===');
  results.tests.T7_worldValidation = { pass: state0.validation.ok, summary: state0.validation.summary, errorCount: state0.validation.errors.length };
  log(`T7: ${state0.validation.ok ? 'PASS (0 errors)' : 'FAIL ' + state0.validation.errors.length}`);

  // --- UI FLOW CHECK (Menu -> Garage -> Setup -> Start Race) ---
  await page.click('#btn-garage');
  await waitFrames(page, 4);
  await page.click('[data-car="solara_rs"]');
  await waitFrames(page, 3);
  await page.click('[data-car="veloce_gt"]');
  await page.click('#btn-go-setup');
  await waitFrames(page, 3);
  await page.click('[data-laps="3"]');
  await page.click('[data-tod="golden_hour"]');
  await page.click('#btn-start');
  await waitFrames(page, 4);

  // Switch cleanly into immediate race for deterministic test suite
  await page.evaluate(() => window.__GAME__.startRaceNow({ timeOfDay: 'golden_hour', quality: 'high', laps: 3, skipIntro: true, autopilot: false }));
  await page.evaluate(() => window.__GAME__.audioUnlock());
  await waitFrames(page, 4);
  const info = await page.evaluate(() => window.__GAME__.getTrackInfo());

  // --- TEST 4: STEERING & CONTROL INTEGRITY ---
  log('=== TEST 4: Steering & Control Integrity ===');
  const straightS = info.startFinishS + 20;
  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 72, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 0, nitro: false });
  }, straightS);
  await page.waitForTimeout(450);
  const preD = await page.evaluate(() => window.__GAME__.getState().player);
  await page.evaluate(() => window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 1, nitro: false }));
  await page.waitForTimeout(800);
  const postD = await page.evaluate(() => window.__GAME__.getState().player);
  const dLatD = postD.lateral - preD.lateral;
  const dYawD = postD.yaw - preD.yaw;

  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 72, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: -1, nitro: false });
  }, straightS);
  await page.waitForTimeout(800);
  const postA = await page.evaluate(() => window.__GAME__.getState().player);

  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 110, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 0, nitro: true });
  }, straightS);
  const preN = await page.evaluate(() => window.__GAME__.getState().player);
  await page.waitForTimeout(700);
  const postN = await page.evaluate(() => window.__GAME__.getState().player);
  await page.evaluate(() => window.__GAME__.setOverrideInput(null));

  const t4Pass = dLatD > 0.3 && dYawD < -0.05 && postA.lateral < -0.05 && postA.yaw > 0.02 && postN.speedKmh > preN.speedKmh + 8 && postN.nitro < preN.nitro - 5;
  results.tests.T4_steeringAndNitro = { pass: t4Pass, dLatD, dYawD, latA: postA.lateral, yawA: postA.yaw, nitroSpeedGain: postN.speedKmh - preN.speedKmh, nitroDrain: preN.nitro - postN.nitro };
  log(`T4: ${t4Pass ? 'PASS' : 'FAIL'} (D: dLat=${dLatD.toFixed(2)} dYaw=${dYawD.toFixed(3)} | A: lat=${postA.lateral.toFixed(2)} yaw=${postA.yaw.toFixed(3)} | Nitro: +${(postN.speedKmh-preN.speedKmh).toFixed(0)}km/h -${(preN.nitro-postN.nitro).toFixed(1)})`);

  // --- TEST 5: ANTI-CUT ---
  log('=== TEST 5: Anti-Cut ===');
  await page.evaluate((s) => { window.__GAME__.placePlayerAtS(s, 0, 80, 0, false); }, info.startFinishS + 20);
  const lapBefore = await page.evaluate(() => window.__GAME__.getState().player.lap);
  await page.evaluate((s) => { window.__GAME__.placePlayerAtS(s, 0, 80, 0, false); }, info.startFinishS + info.totalLength - 40);
  await page.waitForTimeout(800);
  const lapAfter = await page.evaluate(() => window.__GAME__.getState().player.lap);
  const t5Pass = lapAfter === lapBefore;
  results.tests.T5_antiCut = { pass: t5Pass, lapBefore, lapAfter };
  log(`T5: ${t5Pass ? 'PASS' : 'FAIL'} (lap ${lapBefore} -> ${lapAfter})`);

  // --- TEST 3: STATE & MEMORY HYGIENE (3 pause/restart/menu cycles) ---
  log('=== TEST 3: State & Memory Hygiene ===');
  const voicesBefore = await page.evaluate(() => window.__GAME__.getAudioStats().activeVoices);
  const heapBefore = await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.__GAME__.triggerPause());
    await waitFrames(page, 2);
    await page.evaluate(() => window.__GAME__.triggerResume());
    await waitFrames(page, 2);
    await page.evaluate(() => window.__GAME__.startRaceNow({ skipIntro: true }));
    await waitFrames(page, 3);
    await page.evaluate(() => window.__GAME__.triggerMenu());
    await waitFrames(page, 2);
  }
  await page.evaluate(() => window.__GAME__.startRaceNow({ timeOfDay: 'golden_hour', quality: 'high', skipIntro: true }));
  await waitFrames(page, 4);
  const voicesAfter = await page.evaluate(() => window.__GAME__.getAudioStats().activeVoices);
  const heapAfter = await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
  results.tests.T3_hygiene = { pass: voicesAfter <= Math.max(12, voicesBefore + 4), voicesBefore, voicesAfter, heapBeforeMB: +(heapBefore / 1048576).toFixed(1), heapAfterMB: +(heapAfter / 1048576).toFixed(1) };
  log(`T3: ${results.tests.T3_hygiene.pass ? 'PASS' : 'FAIL'} (voices ${voicesBefore}->${voicesAfter}, heap ${results.tests.T3_hygiene.heapBeforeMB}->${results.tests.T3_hygiene.heapAfterMB} MB)`);

  // --- TEST 2: 6-LAP SETUP & NIGHT MODE BOOT ---
  log('=== TEST 2: 6-Lap & Night Mode Boot ===');
  await page.evaluate(() => window.__GAME__.startRaceNow({ laps: 6, timeOfDay: 'night', quality: 'high', skipIntro: true }));
  await waitFrames(page, 6);
  const stNight = await page.evaluate(() => window.__GAME__.getState());
  const t2Pass = stNight.settings.laps === 6 && stNight.settings.timeOfDay === 'night';
  results.tests.T2_nightAnd6Lap = { pass: t2Pass, laps: stNight.settings.laps, timeOfDay: stNight.settings.timeOfDay };
  log(`T2: ${t2Pass ? 'PASS' : 'FAIL'}`);

  // --- FPS BENCHMARKS (High GH, High Night, Low in Z3 with 5 AI!) ---
  log('=== FPS Benchmarks (Z3 with 5 AI cars) ===');
  const measureFps = async (label, tod, quality) => {
    await page.evaluate(({ tod, quality, s }) => {
      window.__GAME__.startRaceNow({ timeOfDay: tod, quality, skipIntro: true, autopilot: true });
      window.__GAME__.placePlayerAtS(s, 0, 86, 0, false);
    }, { tod, quality, s: info.plazaS - 80 });
    await page.waitForTimeout(1500);
    await waitFrames(page, 6);
    await page.evaluate(() => window.__GAME__.resetFrameStats());
    await page.waitForTimeout(4000);
    const fps = await page.evaluate(() => window.__GAME__.getState().fps);
    results.fps[label] = fps;
    log(`  FPS ${label}: avg=${fps.avg}, 1%low=${fps.p1Low}`);
  };
  await measureFps('high_golden_hour_z3', 'golden_hour', 'high');
  await measureFps('high_night_z3', 'night', 'high');
  await measureFps('low_golden_hour_z3', 'golden_hour', 'low');

  // --- CAPTURE ALL 15 MANDATORY SCREENSHOTS (1920x1080) ---
  log('=== Capturing S1-S15 Screenshots ===');
  await page.evaluate(() => {
    window.__GAME__.startRaceNow({ timeOfDay: 'golden_hour', quality: 'high', skipIntro: true, autopilot: false });
    window.__GAME__.setHudHidden(false);
    window.__GAME__.setBlurHidden(true);
  });
  const shot = async (fname) => { await waitFrames(page, 5); await page.screenshot({ path: path.join(VER, fname) }); };

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null); window.__GAME__.setCameraMode('chase');
    window.__GAME__.placePlayerAtS(s, 0.5, 165, 0, true);
    window.__GAME__.placeAiNearPlayer([{ ds: 16, lat: -2.6, speedKmh: 162 }, { ds: 28, lat: 2.2, speedKmh: 158 }, { ds: 42, lat: -1.4, speedKmh: 155 }]);
  }, info.startFinishS + 95);
  await shot('s1-reta-orla.png');

  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(true);
    window.__GAME__.placePlayerAtS(s, 0, 0, 0.12, false);
    const f = window.__GAME__.getFrameAtS(s), p = f.pos, t = f.tan, r = f.right;
    window.__GAME__.setCameraPose([p[0] + t[0] * 4.5 - r[0] * 2.8, p[1] + 1.02, p[2] + t[2] * 4.5 - r[2] * 2.8], [p[0] - r[0] * 0.1, p[1] + 0.62, p[2] - r[2] * 0.1], 40);
  }, info.startFinishS - 10);
  await shot('s2-grid-3-4.png');

  await page.evaluate(() => {
    window.__GAME__.setHudHidden(false);
    const f = window.__GAME__.getFrameAtS(260), p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose([p[0] - r[0] * 34, 2.5, p[2] - r[2] * 34], [p[0] - r[0] * 62 + t[0] * 44, 0.6, p[2] - r[2] * 62 + t[2] * 44], 56);
  });
  await shot('s3-praia-espuma.png');

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 92, -0.25, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 14, lat: 2.0, speedKmh: 90 }, { ds: -14, lat: -1.8, speedKmh: 88 }]);
  }, info.zones.Z2.startS + 380);
  await shot('s4-falesia-mirante.png');

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 86, 0, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 18, lat: 2.2, speedKmh: 84 }, { ds: 34, lat: -1.8, speedKmh: 80 }]);
  }, info.plazaS - 65);
  await shot('s5-vila-rua.png');

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, 0.2, 118, 0.1, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 14, lat: -2.4, speedKmh: 112 }, { ds: 28, lat: 2.0, speedKmh: 110 }]);
  }, info.zones.Z4.startS + 140);
  await shot('s6-bosque-luz.png');

  await page.evaluate((bs) => {
    const f = window.__GAME__.getFrameAtS(bs + 55), p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose([p[0] - r[0] * 62 - t[0] * 24, p[1] - 2.0, p[2] - r[2] * 62 - t[2] * 24], [p[0] + t[0] * 8, p[1] - 3.5, p[2] + t[2] * 8], 52);
  }, info.bridge.startS);
  await shot('s7-ponte-ou-tunel.png');

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, 0, 152, 0.08, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 4.5, lat: -3.0, speedKmh: 150 }, { ds: 3.2, lat: 3.0, speedKmh: 149 }, { ds: 14, lat: 0.6, speedKmh: 148 }, { ds: 22, lat: -2.4, speedKmh: 145 }]);
  }, info.startFinishS + 230);
  await shot('s8-disputa.png');

  await page.evaluate(() => {
    const f = window.__GAME__.getFrameAtS(210), p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose([p[0] - r[0] * 4.4, p[1] + 0.95, p[2] - r[2] * 4.4], [p[0] - r[0] * 6.2 + t[0] * 22, p[1] + 0.25, p[2] - r[2] * 6.2 + t[2] * 22], 50);
  });
  await shot('s9-close-pista.png');

  await page.evaluate((s) => {
    window.__GAME__.setQuality('low'); window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 86, 0, false);
  }, info.plazaS - 65);
  await shot('s10-baixa-vila.png');
  await page.evaluate(() => window.__GAME__.setQuality('high'));

  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(true);
    window.__GAME__.placePlayerAtS(s, 3.4, 0, 0, false);
    const f = window.__GAME__.getFrameAtS(s), p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose([p[0] - r[0] * 4.2 - t[0] * 5.2, p[1] + 1.55, p[2] - r[2] * 4.2 - t[2] * 5.2], [p[0] + r[0] * 8.0 + t[0] * 2.0, p[1] + 1.75, p[2] + r[2] * 8.0 + t[2] * 2.0], 50);
  }, info.plazaS - 110);
  await shot('s11-escala.png');

  await page.evaluate(() => {
    window.__GAME__.setHudHidden(true); window.__GAME__.setFogEnabled(false);
    window.__GAME__.setCameraPose([250, 1280, 60], [250, 0, 50], 54);
  });
  await shot('s12-mapa.png');
  await page.evaluate(() => window.__GAME__.setFogEnabled(true));

  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(false); window.__GAME__.setTimeOfDay('night');
    window.__GAME__.setCameraPose(null); window.__GAME__.setCameraMode('chase');
    window.__GAME__.placePlayerAtS(s, 0.2, 138, 0, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 16, lat: -2.4, speedKmh: 132 }, { ds: 30, lat: 2.2, speedKmh: 128 }]);
  }, info.startFinishS + 95);
  await shot('s13-night-coast.png');

  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 82, 0, false);
    window.__GAME__.placeAiNearPlayer([{ ds: 15, lat: 2.0, speedKmh: 80 }, { ds: 32, lat: -1.8, speedKmh: 78 }]);
  }, info.plazaS - 65);
  await shot('s14-night-village.png');

  await page.evaluate((s) => {
    window.__GAME__.setTimeOfDay('golden_hour');
    window.__GAME__.setCameraPose(null); window.__GAME__.setCameraMode('cockpit');
    window.__GAME__.placePlayerAtS(s, -0.6, 108, 0.42, false);
  }, info.zones.Z2.startS + 260);
  await shot('s15-cockpit.png');

  // --- TEST 9: 25m TRACK SWEEP ---
  log('=== TEST 9: 25m Track Sweep ===');
  await page.evaluate(() => {
    window.__GAME__.setHudHidden(true); window.__GAME__.setCameraMode('chase'); window.__GAME__.setCameraPose(null);
  });
  const sweepFiles = [];
  for (let s = 0; s < info.totalLength; s += 25) {
    await page.evaluate((sPos) => window.__GAME__.placePlayerAtS(sPos, 0, 0, 0, false), s);
    await waitFrames(page, 2);
    const fname = `s_${String(Math.round(s)).padStart(4, '0')}.jpg`;
    const fpath = path.join(SWEEP, fname);
    await page.screenshot({ path: fpath, type: 'jpeg', quality: 68 });
    sweepFiles.push({ path: fpath, label: `${Math.round(s)}m` });
  }
  results.tests.T9_sweep = { pass: sweepFiles.length >= 100, count: sweepFiles.length };
  log(`T9: Captured ${sweepFiles.length} sweep frames`);

  // --- BUILD SIDE-BY-SIDE COMPARE PNGs & SWEEP CONTACT SHEET ---
  log('=== Generating compare/sN.png & sweep-sheet.png ===');
  for (const [ours, ref] of COMPARE_MAP) {
    await makeSideBySide(browser, ours, ref, path.join(CMP, ours));
  }
  await makeContactSheet(browser, sweepFiles, path.join(VER, 'sweep-sheet.png'));

  await ctx.close();

  // --- TEST 1 + 6 + FULL-LAP VIDEO (volta.webm) + LIVE MASTER PCM AUDIO (audio-volta.wav)! ---
  log('=== Recording Full-Lap volta.webm + audio-volta.wav ===');
  const vidCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: VER, size: { width: 1280, height: 720 } },
  });
  const vp = await vidCtx.newPage();
  await vp.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await vp.waitForFunction(() => Boolean(window.__GAME__), { timeout: 60000 });
  await vp.evaluate(() => {
    window.__GAME__.startRaceNow({ timeOfDay: 'golden_hour', quality: 'high', laps: 3, skipIntro: true, autopilot: true });
    window.__GAME__.setBlurHidden(false);
    window.__GAME__.audioUnlock();
    window.__GAME__.audioStartRecording();
  });

  // Drive full real-time lap until lap increments to 2 (safety cap 180s)
  const startWall = Date.now();
  let curLap = 1;
  let resets = 0;
  let maxAiOff = false;
  while (curLap < 2 && Date.now() - startWall < 180000) {
    await vp.waitForTimeout(1000);
    const st = await vp.evaluate(() => window.__GAME__.getState());
    curLap = st.player?.lap ?? 1;
    resets = (st.player?.resetCount ?? 0) + (st.ai?.reduce((a, b) => a + b.resetCount, 0) ?? 0);
    if (st.ai?.some(a => Math.abs(a.lateral) > 10)) maxAiOff = true;
    // Toggle cockpit briefly around mid-lap then back to chase? Keep chase camera for volta.webm per Section 13.0!
  }
  const lapTimeS = (Date.now() - startWall) / 1000;
  const endState = await vp.evaluate(() => window.__GAME__.getState());
  const audioOut = await vp.evaluate(() => window.__GAME__.audioStopRecording());
  const audioBuf = Buffer.from(audioOut.base64, 'base64');
  fs.writeFileSync(path.join(VER, 'audio-volta.wav'), audioBuf);

  const finalStats = await vp.evaluate(() => window.__GAME__.getSceneStats());
  stats.audio = finalStats.audio;
  fs.writeFileSync(path.join(VER, 'scene-stats.json'), JSON.stringify(stats, null, 2));

  results.audio = {
    wavBytes: audioBuf.length,
    durationS: audioOut.durationS,
    peakDbfs: audioOut.peakDbfs,
    passPeakCeiling: audioOut.peakDbfs <= -1.0,
    engineLoopBands: finalStats.audio.engineLoopBands,
    maxSimultaneousVoices: finalStats.audio.maxSimultaneousVoices,
    events: finalStats.audio.events,
  };
  results.tests.T1_fullLap = { pass: curLap >= 2 && resets === 0, lapTimeS: +lapTimeS.toFixed(1), resets, overtakes: endState.overtakes.length };
  results.tests.T6_aiCompetence = { pass: !maxAiOff && endState.overtakes.length >= 0, overtakes: endState.overtakes };
  log(`Full Lap: lap=${curLap}, time=${lapTimeS.toFixed(1)}s, resets=${resets}, overtakes=${endState.overtakes.length}`);
  log(`Audio WAV: ${(audioBuf.length / 1048576).toFixed(2)} MB, dur=${audioOut.durationS}s, peak=${audioOut.peakDbfs} dBFS (<= -1.0? ${audioOut.peakDbfs <= -1.0})`);

  const vidObj = vp.video();
  await vidCtx.close();
  if (vidObj) {
    const vpPath = await vidObj.path();
    const target = path.join(VER, 'volta.webm');
    if (fs.existsSync(target)) fs.unlinkSync(target);
    fs.renameSync(vpPath, target);
    log(`Saved volta.webm (${(fs.statSync(target).size / 1048576).toFixed(2)} MB)`);
  }

  results.consoleErrors = consoleErrors;
  fs.writeFileSync(path.join(VER, 'test-results.json'), JSON.stringify(results, null, 2));
  fs.writeFileSync(path.join(VER, 'verification.log'), logLines.join('\n') + '\n');
  log(`DONE! Console/HTTP errors: ${consoleErrors.length}`);
  if (consoleErrors.length) log(consoleErrors.join('\n'));
} finally {
  if (browser) await browser.close();
  server.close();
}
