import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const VER = path.join(ROOT, 'verification');
fs.mkdirSync(VER, { recursive: true });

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
      let filePath = path.join(DIST, reqPath === '/' ? 'index.html' : reqPath);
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

const { server, url } = await startServer();
const errors = [];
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
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => Boolean(window.__GAME__), { timeout: 60000 });
  await waitFrames(page, 6);

  // Extract runtime scene stats + validateWorld()
  const stats = await page.evaluate(() => window.__GAME__.getSceneStats());
  const st0 = await page.evaluate(() => window.__GAME__.getState());
  fs.writeFileSync(path.join(VER, 'scene-stats.json'), JSON.stringify(stats, null, 2));
  console.log('=== VALIDATE WORLD ===');
  console.log(st0.validation.ok ? 'PASS (0 errors)' : `FAIL (${st0.validation.errors.length} errors)`);
  console.log(st0.validation.summary);
  if (!st0.validation.ok) {
    const byCode = {};
    for (const e of st0.validation.errors) {
      byCode[e.code] = byCode[e.code] || [];
      if (byCode[e.code].length < 4) byCode[e.code].push(e.message);
    }
    console.log('Errors by code:', byCode);
  }
  console.log('=== CARS ===');
  console.log(stats.cars);
  console.log('=== PIPELINE ===');
  console.log(stats.pipeline);
  console.log('GPU:', stats.gpu, '| Res:', stats.resolution);

  // Start Golden Hour High race for captures (autopilot off for exact poses)
  await page.evaluate(() => window.__GAME__.startRaceNow({ timeOfDay: 'golden_hour', quality: 'high', skipIntro: true, autopilot: false }));
  await waitFrames(page, 4);
  const info = await page.evaluate(() => window.__GAME__.getTrackInfo());

  const shot = async (fname) => {
    await waitFrames(page, 5);
    await page.screenshot({ path: path.join(VER, fname) });
    console.log('  saved', fname);
  };

  // --- STEERING & NITRO INTEGRITY QUICK CHECK ---
  const straightS = info.startFinishS + 20;
  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 72, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 0, nitro: false });
  }, straightS);
  await page.waitForTimeout(450);
  const beforeD = await page.evaluate(() => window.__GAME__.getState().player);
  await page.evaluate(() => window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 1, nitro: false }));
  await page.waitForTimeout(600);
  const afterD = await page.evaluate(() => window.__GAME__.getState().player);
  const dyawD = afterD.yaw - beforeD.yaw;
  const dLatD = afterD.lateral - beforeD.lateral;

  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 72, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: -1, nitro: false });
  }, straightS);
  await page.waitForTimeout(600);
  const afterA = await page.evaluate(() => window.__GAME__.getState().player);
  const dLatA = afterA.lateral - 0;

  await page.evaluate((s) => {
    window.__GAME__.placePlayerAtS(s, 0, 110, 0, false);
    window.__GAME__.setOverrideInput({ throttle: 1, brake: 0, steer: 0, nitro: true });
  }, straightS);
  const preN = await page.evaluate(() => window.__GAME__.getState().player);
  await page.waitForTimeout(700);
  const postN = await page.evaluate(() => window.__GAME__.getState().player);
  await page.evaluate(() => window.__GAME__.setOverrideInput(null));

  console.log(`=== STEERING & NITRO ===`);
  console.log(`D right: dLat=${dLatD.toFixed(2)}m (>0?), dYaw=${dyawD.toFixed(3)}rad (<0?)`);
  console.log(`A left:  dLat=${dLatA.toFixed(2)}m (<0?), yaw=${afterA.yaw.toFixed(3)}rad (>0?)`);
  console.log(`Shift nitro: speed ${preN.speedKmh.toFixed(0)}->${postN.speedKmh.toFixed(0)} km/h, nitro ${preN.nitro.toFixed(1)}->${postN.nitro.toFixed(1)}`);

  // Freeze player on poses via overrideInput null + zero speed where static
  await page.evaluate(() => { window.__GAME__.setHudHidden(false); window.__GAME__.setBlurHidden(true); });

  // S1: Waterfront straight facing low sun ahead at speed with AI pack ahead
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.setCameraMode('chase');
    window.__GAME__.placePlayerAtS(s, 0.5, 165, 0, true);
    window.__GAME__.placeAiNearPlayer([
      { ds: 16, lat: -2.6, speedKmh: 162 },
      { ds: 28, lat: 2.2, speedKmh: 158 },
      { ds: 42, lat: -1.4, speedKmh: 155 },
    ]);
  }, info.startFinishS + 95);
  await shot('s1-reta-orla.png');

  // S2: Hero car low front 3/4 on grid (NO HUD! verify surfacing, panel creases, wheel arches & glass!)
  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(true);
    window.__GAME__.placePlayerAtS(s, 0, 0, 0.12, false);
    const f = window.__GAME__.getFrameAtS(s);
    const p = f.pos, t = f.tan, r = f.right;
    window.__GAME__.setCameraPose(
      [p[0] + t[0] * 4.5 - r[0] * 2.8, p[1] + 1.02, p[2] + t[2] * 4.5 - r[2] * 2.8],
      [p[0] - r[0] * 0.1, p[1] + 0.62, p[2] - r[2] * 0.1],
      40
    );
  }, info.startFinishS - 10);
  await shot('s2-grid-3-4.png');

  // S3: Low shoreline shot (wet sand, animated foam, rocks, turquoise shallows)
  await page.evaluate(() => {
    window.__GAME__.setHudHidden(false);
    const f = window.__GAME__.getFrameAtS(260);
    const p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose(
      [p[0] - r[0] * 34, 2.5, p[2] - r[2] * 34],
      [p[0] - r[0] * 62 + t[0] * 44, 0.6, p[2] - r[2] * 62 + t[2] * 44],
      56
    );
  });
  await shot('s3-praia-espuma.png');

  // S4: Cliffside switchback overlook (verify Triplanar cliff wall & vista over Z1 bay!)
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 92, -0.25, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 14, lat: 2.0, speedKmh: 90 },
      { ds: -14, lat: -1.8, speedKmh: 88 },
    ]);
  }, info.zones.Z2.startS + 380);
  await shot('s4-falesia-mirante.png');

  // S5: Village street multi-depth rooftops, props, landmark church bell tower!
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 86, 0, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 18, lat: 2.2, speedKmh: 84 },
      { ds: 34, lat: -1.8, speedKmh: 80 },
    ]);
  }, info.plazaS - 65);
  await shot('s5-vila-rua.png');

  // S6: Coastal woods w/ grazing golden-hour light & foliage translucency
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, 0.2, 118, 0.1, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 14, lat: -2.4, speedKmh: 112 },
      { ds: 28, lat: 2.0, speedKmh: 110 },
    ]);
  }, info.zones.Z4.startS + 140);
  await shot('s6-bosque-luz.png');

  // S7: Coastal Stone Viaduct Bridge anchored into terrain (Ref 14!)
  await page.evaluate((bs) => {
    const f = window.__GAME__.getFrameAtS(bs + 55);
    const p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose(
      [p[0] - r[0] * 62 - t[0] * 24, p[1] - 2.0, p[2] - r[2] * 62 - t[2] * 24],
      [p[0] + t[0] * 8, p[1] - 3.5, p[2] + t[2] * 8],
      52
    );
  }, info.bridge.startS);
  await shot('s7-ponte-ou-tunel.png');

  // S8: Wheel-to-wheel pack battle with 2+ AI cars
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, 0, 152, 0.08, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 4.5, lat: -3.0, speedKmh: 150 },
      { ds: 3.2, lat: 3.0, speedKmh: 149 },
      { ds: 14, lat: 0.6, speedKmh: 148 },
      { ds: 22, lat: -2.4, speedKmh: 145 },
    ]);
  }, info.startFinishS + 230);
  await shot('s8-disputa.png');

  // S9: Close-up sharp anisotropic asphalt, curb, shoulder transition & seaside wall
  await page.evaluate(() => {
    const f = window.__GAME__.getFrameAtS(210);
    const p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose(
      [p[0] - r[0] * 4.4, p[1] + 0.95, p[2] - r[2] * 4.4],
      [p[0] - r[0] * 6.2 + t[0] * 22, p[1] + 0.25, p[2] - r[2] * 6.2 + t[2] * 22],
      50
    );
  });
  await shot('s9-close-pista.png');

  // S10: Exact S5 camera pose on LOW preset!
  await page.evaluate((s) => {
    window.__GAME__.setQuality('low');
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 86, 0, false);
  }, info.plazaS - 65);
  await shot('s10-baixa-vila.png');
  await page.evaluate(() => window.__GAME__.setQuality('high'));

  // S11: Scale proof — car parked beside village building and its front door!
  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(true);
    window.__GAME__.placePlayerAtS(s, 3.4, 0, 0, false);
    const f = window.__GAME__.getFrameAtS(s);
    const p = f.pos, r = f.right, t = f.tan;
    window.__GAME__.setCameraPose(
      [p[0] - r[0] * 4.2 - t[0] * 5.2, p[1] + 1.55, p[2] - r[2] * 4.2 - t[2] * 5.2],
      [p[0] + r[0] * 8.0 + t[0] * 2.0, p[1] + 1.75, p[2] + r[2] * 8.0 + t[2] * 2.0],
      50
    );
  }, info.plazaS - 110);
  await shot('s11-escala.png');

  // S12: Top-down overhead circuit map (fog disabled cleanly for crystal-clear overview!)
  await page.evaluate(() => {
    window.__GAME__.setHudHidden(true);
    window.__GAME__.setFogEnabled(false);
    window.__GAME__.setCameraPose([250, 1280, 60], [250, 0, 50], 54);
  });
  await shot('s12-mapa.png');
  await page.evaluate(() => window.__GAME__.setFogEnabled(true));

  // S13: Night Mode waterfront/cliff with active headlights & moonlit sea
  await page.evaluate((s) => {
    window.__GAME__.setHudHidden(false);
    window.__GAME__.setTimeOfDay('night');
    window.__GAME__.setCameraPose(null);
    window.__GAME__.setCameraMode('chase');
    window.__GAME__.placePlayerAtS(s, 0.2, 138, 0, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 16, lat: -2.4, speedKmh: 132 },
      { ds: 30, lat: 2.2, speedKmh: 128 },
    ]);
  }, info.startFinishS + 95);
  await shot('s13-night-coast.png');

  // S14: Night Mode Z3 village street showing warm streetlamps, lit windows, tail & headlights
  await page.evaluate((s) => {
    window.__GAME__.setCameraPose(null);
    window.__GAME__.placePlayerAtS(s, -0.5, 82, 0, false);
    window.__GAME__.placeAiNearPlayer([
      { ds: 15, lat: 2.0, speedKmh: 80 },
      { ds: 32, lat: -1.8, speedKmh: 78 },
    ]);
  }, info.plazaS - 65);
  await shot('s14-night-village.png');

  // S15: Cockpit View (Golden Hour, mid-corner with turned steering wheel & live cluster!)
  await page.evaluate((s) => {
    window.__GAME__.setTimeOfDay('golden_hour');
    window.__GAME__.setCameraPose(null);
    window.__GAME__.setCameraMode('cockpit');
    window.__GAME__.placePlayerAtS(s, -0.6, 108, 0.42, false);
  }, info.zones.Z2.startS + 260);
  await shot('s15-cockpit.png');

  console.log(`ERRORS COUNT: ${errors.length}`);
  if (errors.length) console.log(errors.slice(0, 12).join('\n'));
} finally {
  if (browser) await browser.close();
  server.close();
}
