// `npm run verify` — starts the static server, drives the real game in headless Chromium (Playwright) and writes everything
// to verification/: test logs, results.json, scene-stats.json, s1..s15 screenshots, compare/, sweep/, sweep-sheet.png, volta.webm, audio-volta.wav.
// Optional: --only=tests,shots,perf,lap,sweep   REFS_DIR=<folder with the reference JPGs> (they are NOT shipped with the build).
import { chromium } from 'playwright'; import { startServer } from './serve.mjs'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(ROOT);
const OUT = 'verification'; const PORT = +(process.env.PORT || 5188); const BASE = `http://localhost:${PORT}`;
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean); const want = (k) => !only.length || only.includes(k);
const REFS = [process.env.REFS_DIR, '_brief/racing-v4/refs', 'refs', '../refs'].filter(Boolean).find(d => fs.existsSync(d)) || null;
for (const d of [OUT, `${OUT}/logs`, `${OUT}/compare`, `${OUT}/sweep`]) fs.mkdirSync(d, { recursive: true });
const RES_FILE = `${OUT}/results.json`; const results = fs.existsSync(RES_FILE) && only.length ? JSON.parse(fs.readFileSync(RES_FILE, 'utf8')) : {};
const save = () => fs.writeFileSync(RES_FILE, JSON.stringify(results, null, 1));
const logs = {}; const log = (test, ...a) => { const line = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); (logs[test] ||= []).push(line); console.log(`[${test}] ${line}`); fs.writeFileSync(`${OUT}/logs/${test}.log`, logs[test].join('\n') + '\n'); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const check = (test, name, pass, detail) => { const t = (results[test] ||= { checks: [] }); t.checks = t.checks.filter(c => c.name !== name); t.checks.push({ name, pass: !!pass, detail }); t.pass = t.checks.every(c => c.pass); log(test, pass ? 'PASS' : 'FAIL', name, detail === undefined ? '' : detail); save(); return !!pass; };

const server = await startServer(PORT);
const browser = await chromium.launch({ args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--enable-gpu', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
results.environment = { date: new Date().toISOString(), browser: 'Chromium ' + browser.version() + ' (Playwright, headless)', cpu: os.cpus()[0].model.trim(), cores: os.cpus().length, platform: `${os.platform()} ${os.release()}`, node: process.version, refsDir: REFS ? 'found' : 'missing' };

async function open(query = '', size = [1920, 1080]) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } }); page.errs = [];
  page.on('pageerror', e => page.errs.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') page.errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(`${BASE}/index.html?${query}`); await page.waitForFunction(() => window.__game && (window.__game.ready || window.__game.errors.length), null, { timeout: 180000 });
  const errs = await page.evaluate(() => __game.errors); if (errs.length) throw new Error('boot errors: ' + errs.join(' | '));
  await page.mouse.click(size[0] / 2, size[1] * 0.2); await sleep(150); // real user gesture: unlocks Web Audio
  return page;
}
const ev = (page, fn, arg) => page.evaluate(fn, arg);
const startRace = async (page, sel, { autopilot = true, ts = 1, skipIntro = true } = {}) => { await ev(page, async ([sel, autopilot, skipIntro]) => { const G = __game.G; G.forceAutopilot = autopilot; G.timeScale = 1; await G.startRace({ sel, autopilot, skipIntro }); }, [sel, autopilot, skipIntro]); await page.waitForFunction(() => ['countdown', 'race', 'intro'].includes(__game.G.state), null, { timeout: 120000 }); await ev(page, ts => { __game.G.timeScale = ts; }, ts); };
const waitState = (page, st, timeout = 600000) => page.waitForFunction(s => __game.G.state === s, st, { timeout });
const runTo = async (page, lapPos, ts = 8, after = 1) => { await ev(page, ts => { __game.G.timeScale = ts; }, ts); await page.waitForFunction(p => __game.lapPos() >= p, lapPos, { timeout: 600000, polling: 50 }); await ev(page, ts => { __game.G.timeScale = ts; }, after); };
const hideUI = (page, on) => ev(page, on => { let s = document.getElementById('hide-ui'); if (on && !s) { s = document.createElement('style'); s.id = 'hide-ui'; s.textContent = '#ui{display:none!important}'; document.head.appendChild(s); } else if (!on && s) s.remove(); }, on);
const summary = (page) => ev(page, () => __game.raceSummary());
const GOLD = { car: 'gt', livery: 0, laps: 3, difficulty: 'normal', mode: 'golden' };

// --------------------------------------------------------------------------------------------- image helpers (browser canvas, no native deps)
let util = null; const dataUrl = (file) => `data:image/${file.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(file).toString('base64')}`;
async function compose(items, cellH, cols, outFile, type = 'image/png') { // items: [{url, label}]
  util ||= await browser.newPage(); await util.goto(`${BASE}/tools/blank.html`);
  const b64 = await util.evaluate(async ([items, cellH, cols, type]) => { const imgs = await Promise.all(items.map(it => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = it.url; })));
    const ws = imgs.map(im => Math.round(im.width * cellH / im.height)); const rows = Math.ceil(items.length / cols); let W = 0; for (let r = 0; r < rows; r++) W = Math.max(W, ws.slice(r * cols, r * cols + cols).reduce((a, b) => a + b, 0));
    const c = document.createElement('canvas'); c.width = W; c.height = rows * cellH; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.font = `${Math.max(11, Math.round(cellH / 26))}px sans-serif`; x.textBaseline = 'top';
    for (let r = 0; r < rows; r++) { let ox = 0; for (let k = r * cols; k < Math.min(items.length, r * cols + cols); k++) { x.drawImage(imgs[k], ox, r * cellH, ws[k], cellH); const lb = items[k].label; if (lb) { const tw = x.measureText(lb).width; x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(ox, r * cellH, tw + 10, Math.max(15, cellH / 20)); x.fillStyle = '#fff'; x.fillText(lb, ox + 5, r * cellH + 2); } ox += ws[k]; } }
    return c.toDataURL(type, 0.82).split(',')[1]; }, [items, cellH, cols, type]);
  fs.writeFileSync(outFile, Buffer.from(b64, 'base64'));
}
async function thumb(file, w, h) { util ||= await browser.newPage(); return util.evaluate(async ([url, w, h]) => { const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; }); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }, [dataUrl(file), w, h]); }
async function pullBlob(page, name, file) { const size = await ev(page, n => window[n].size, name); const fd = fs.openSync(file, 'w'); const CH = 4 * 1024 * 1024; for (let o = 0; o < size; o += CH) { const b64 = await ev(page, async ([n, o, CH]) => { const b = new Uint8Array(await window[n].slice(o, o + CH).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }, [name, o, CH]); fs.writeSync(fd, Buffer.from(b64, 'base64')); } fs.closeSync(fd); return size; }

// --------------------------------------------------------------------------------------------- automated tests
async function tests() {
  const page = await open('q=high'); const T = await ev(page, () => ({ N: __game.T.N, start: __game.T.startIndex, zones: __game.T.zoneRanges, plaza: __game.T.plaza.i }));
  await ev(page, () => { __game.camAudit.on = true; });
  // ---- T7 (part 1): world validation
  const vw = await ev(page, () => __game.validateWorld()); for (const c of vw.checks) log('t7-world-physics', c.pass ? 'ok  ' : 'FAIL', c.name, '=', c.value, 'limit', c.limit, c.detail || ''); check('t7-world-physics', 'validateWorld() reports 0 errors', vw.ok, vw.failures.join('; ') || `${vw.checks.length} checks`); results.validateWorld = vw;

  // ---- T1: full journey through the real UI
  const t1 = 't1-race-journey'; const click = (name) => page.getByRole('button', { name, exact: true }).click();
  check(t1, 'boots into main menu', await ev(page, () => __game.G.state) === 'menu');
  await click('RACE'); check(t1, 'menu -> garage', await ev(page, () => __game.G.state) === 'garage');
  await page.locator('button.car').nth(0).click(); await page.locator('button.liv').nth(1).click(); const selG = await ev(page, () => ({ ...__game.G.sel })); check(t1, 'garage: car + livery selectable', selG.livery === 1, selG);
  await click('NEXT'); check(t1, 'garage -> race setup', await ev(page, () => __game.G.state) === 'setup');
  await click('3'); await click('NORMAL'); await click('GOLDEN HOUR'); await ev(page, () => { __game.G.forceAutopilot = true; }); log(t1, 'autopilot enabled for automation (declared); time scale x8 between interactions (same 120 Hz fixed step)');
  await click('START RACE'); await page.waitForFunction(() => ['intro', 'countdown', 'race'].includes(__game.G.state), null, { timeout: 120000 }); check(t1, 'setup -> grid intro', (await ev(page, () => __game.G.state)) === 'intro');
  const audioState = await ev(page, () => __game.G.audio.ctx.state); check(t1, 'web audio running after user gesture', audioState === 'running', audioState);
  await sleep(1500); await page.keyboard.press('Enter'); await waitState(page, 'countdown', 20000); check(t1, 'grid intro -> 3-2-1 countdown', true); const cd = await ev(page, () => document.querySelector('#ui').innerText.match(/\b[123]\b/) ? 1 : 0); log(t1, 'countdown digits visible:', cd);
  await waitState(page, 'race', 20000); check(t1, 'countdown -> race (GO)', true);
  const stats0 = await ev(page, () => __game.sceneStats()); // live scene audit taken during the race (cars + audio present)
  await sleep(6000); // nitro: real Shift key while the autopilot drives
  const n0 = await ev(page, () => { const c = __game.G.race.player.car; return { nitro: c.nitro, v: c.speed }; }); await page.keyboard.down('ShiftLeft'); await sleep(1200); const n1 = await ev(page, () => { const c = __game.G.race.player.car; return { nitro: c.nitro, active: c.nitroActive, v: c.speed }; }); await page.keyboard.up('ShiftLeft');
  check(t1, 'nitro activates with Shift and drains the meter', n1.active && n1.nitro < n0.nitro - 0.1, { before: +n0.nitro.toFixed(2), after: +n1.nitro.toFixed(2) });
  const cam0 = await ev(page, () => __game.G.rig.mode); await page.keyboard.press('KeyC'); await sleep(400); const cam1 = await ev(page, () => __game.G.rig.mode); await sleep(2500); await page.keyboard.press('KeyC'); await sleep(300); const cam2 = await ev(page, () => __game.G.rig.mode);
  check(t1, 'C toggles chase <-> cockpit', cam0 === 'chase' && cam1 === 'cockpit' && cam2 === 'chase', [cam0, cam1, cam2]);
  await ev(page, () => { __game.G.timeScale = 8; }); await waitState(page, 'results', 600000); await ev(page, () => { __game.G.timeScale = 1; });
  const s1 = await summary(page); const me = s1.entries.find(e => e.isPlayer); check(t1, '3-lap race completed with 5 AI', me.finished && me.lapTimes.length === 3 && s1.entries.length === 6, { laps: me.lapTimes, pos: me.pos });
  const resTxt = await ev(page, () => document.querySelector('.results') ? document.querySelector('.results').innerText : ''); const approxN = s1.results.filter(r => r.approx).length; check(t1, 'results screen lists 6 drivers; projected times carry "≈"', /RESULTS/.test(resTxt) && s1.results.length === 6 && ((resTxt.match(/≈ ?\d/g) || []).length === approxN), { approxRows: approxN });
  log(t1, 'results:', s1.results.map(r => `${r.pos}. ${r.name} ${r.approx ? '≈' : ''}${r.time.toFixed(2)}`).join(' | '));
  results.race3 = s1; const aud1 = await ev(page, () => __game.camAudit);
  await click('RACE AGAIN'); await page.waitForFunction(() => ['intro', 'countdown', 'race'].includes(__game.G.state), null, { timeout: 120000 }); const again = await ev(page, () => ({ st: __game.G.state, t: __game.G.race.raceTime, laps: __game.G.race.player.lap, cars: __game.G.views.length })); check(t1, 'results -> race again starts a fresh race', again.t === 0 && again.laps === 0 && again.cars === 6, again);
  check(t1, 'no JS errors during the journey', page.errs.length === 0, page.errs.slice(0, 3));

  // ---- T8: scene / asset / pipeline audit from the live runtime
  const t8 = 't8-scene-audit'; fs.writeFileSync(`${OUT}/scene-stats.json`, JSON.stringify(stats0, null, 1)); const st = stats0; results.sceneStatsSummary = { gpu: st.gpu, sceneTriangles: st.scene.sceneTriangles, materials: st.scene.materials, cars: st.cars };
  for (const m of ['gt', 'hatch']) { const c = st.cars[m]; check(t8, `car ${m}: >=15000 tris, >=6 materials, chassis-parented wheels, cockpit + steering wheel node`, c && c.lod0Triangles >= 15000 && c.distinctMaterials >= 6 && c.wheelsParentedToChassis && c.cockpitInterior && c.steeringWheelInScene, c && { tris: c.lod0Triangles, mats: c.distinctMaterials, wheelsParented: c.wheelsParentedToChassis, steeringWheel: c.steeringWheelNode }); }
  const L = st.pipeline.live; check(t8, 'CSM >= 3 cascades at >= 2048', L.csmCascades >= 3 && L.csmShadowMapSize >= 2048, { cascades: L.csmCascades, size: L.csmShadowMapSize });
  check(t8, 'ambient occlusion pass active (N8AO)', !!L.aoPass && L.aoEnabled, L.aoPass); check(t8, 'AgX/ACES tone mapping', /agx|aces/i.test(st.pipeline.toneMapping), st.pipeline.toneMapping);
  check(t8, 'anisotropic filtering >= 8x on the road', st.roadAnisotropy >= 8, st.roadAnisotropy); check(t8, 'MSAA/SMAA with post-processing', (L.composerMultisampling >= 2 || st.pipeline.smaa) && L.composerPasses.length >= 2, { msaa: L.composerMultisampling, passes: L.composerPasses });
  check(t8, 'triplanar cliff shading', st.triplanarCliff); check(t8, 'foliage translucency', st.foliageTranslucency);
  check(t8, 'primary world materials: file-backed albedo + normal at required resolution, no canvas/DataTexture', st.materialAudit.failures.length === 0, st.materialAudit.failures.length ? st.materialAudit.failures : `${st.materialAudit.checked} materials checked`);
  const V = st.village; check(t8, 'village: >= 60 units, >= 5 archetypes, multi-layer depth', V.units >= 60 && V.archetypes.length >= 5 && V.secondLayerUnits > 0 && V.streetRowUnits > 0, { units: V.units, archetypes: V.archetypes.length, streetRow: V.streetRowUnits, secondLayer: V.secondLayerUnits, streetLength: V.streetLength });
  const z4 = st.flora.perZone[3]; check(t8, 'woods Z4: >= 4 tree species + shrub + groundcover strata', Object.keys(z4).length >= 4 && st.flora.shrubs > 0 && st.flora.grass > 0, { speciesZ4: z4, shrubs: st.flora.shrubs, groundcover: st.flora.grass });
  const pe = st.audio && st.audio.playerEngine; check(t8, 'player engine: real AudioBuffer loops, >= 4 RPM bands', pe && pe.audioBufferLoops && pe.rpmBands >= 4, pe);
  check(t8, 'prop density >= 12 per 100 m in every zone', st.propDensityPer100m.every(d => d >= 12), st.propDensityPer100m);

  // ---- T2: 6 laps + night boot
  const t2 = 't2-six-laps-night'; await startRace(page, { ...GOLD, laps: 6, car: 'hatch', livery: 2 }, { ts: 10 }); await waitState(page, 'results', 900000); await ev(page, () => { __game.G.timeScale = 1; }); const s2 = await summary(page); const me2 = s2.entries.find(e => e.isPlayer);
  check(t2, '6-lap race completed', me2.finished && me2.lapTimes.length === 6, { laps: me2.lapTimes, pos: me2.pos }); results.race6 = s2;
  await startRace(page, { ...GOLD, mode: 'night' }, { ts: 1 }); await waitState(page, 'race', 30000); await sleep(2500);
  const night = await ev(page, () => { const G = __game.G, W = __game.world; const spots = G.views.flatMap(v => v.spots || []); return { mode: __game.gfx.mode, spotLights: spots.length, spotsOn: spots.filter(s => s.intensity > 0 && s.visible).length, playerSpots: (G.pv.spots || []).length, lampPosts: W.lamps.length, lampEmissive: W.lampMaterial.emissiveIntensity, poolActive: W.night.pool.filter(p => p.light.visible && p.light.intensity > 0).length, state: G.state, errors: __game.errors.length }; });
  check(t2, 'night race boots cleanly', night.mode === 'night' && night.state === 'race' && night.errors === 0 && page.errs.length === 0, night); check(t2, 'headlights active (real SpotLights)', night.playerSpots >= 2 && night.spotsOn >= 2, { spotLights: night.spotLights, on: night.spotsOn });
  check(t2, 'streetlamps lit (emissive lanterns + pooled lights)', night.lampPosts > 20 && night.lampEmissive > 1, { lamps: night.lampPosts, emissive: night.lampEmissive, pooledLightsOn: night.poolActive });
  await ev(page, () => { __game.G.timeScale = 8; }); await sleep(9000); const sN = await summary(page); results.raceNightPartial = { raceTime: sN.raceTime, resets: sN.entries.flatMap(e => e.resets) };

  // ---- T3: state & memory hygiene
  const t3 = 't3-state-memory'; const probe = () => ev(page, () => { if (window.gc) window.gc(); const r = __game.gfx.renderer.info; let meshes = 0; __game.gfx.scene.traverse(o => { if (o.isMesh) meshes++; }); return { heap: performance.memory ? performance.memory.usedJSHeapSize : 0, voices: __game.G.audio.voiceCount(), geometries: r.memory.geometries, textures: r.memory.textures, meshes, views: __game.G.views.length, state: __game.G.state }; });
  await ev(page, () => __game.G.quitToMenu()); await sleep(800); const cyc = [];
  for (let k = 0; k < 4; k++) { // cycle 0 is a warm-up; cycles 1..3 are compared
    await startRace(page, { ...GOLD }, { ts: 1 }); await waitState(page, 'race', 30000); await sleep(1500); const inRace = await probe();
    await page.keyboard.press('Escape'); await sleep(300); const p1 = await ev(page, () => ({ paused: __game.G.paused, t: __game.G.race.raceTime, ctx: __game.G.audio.ctx.state })); await sleep(700); const p2 = await ev(page, () => __game.G.race.raceTime); await page.keyboard.press('Escape'); await sleep(500); const p3 = await ev(page, () => ({ paused: __game.G.paused, t: __game.G.race.raceTime, ctx: __game.G.audio.ctx.state }));
    await ev(page, () => __game.G.restart()); await page.waitForFunction(() => __game.G.state === 'countdown' && __game.G.race.raceTime === 0, null, { timeout: 60000 }); const afterRestart = await probe(); const rs = await ev(page, () => ({ t: __game.G.race.raceTime, lap: __game.G.race.player.lap, lat: __game.G.race.player.car.lat }));
    await ev(page, () => __game.G.quitToMenu()); await sleep(900); const inMenu = await probe(); cyc.push({ inRace, afterRestart, inMenu, pause: { frozen: p1.paused && Math.abs(p2 - p1.t) < 1e-6, ctxSuspended: p1.ctx === 'suspended', resumed: !p3.paused && p3.t > p1.t && p3.ctx === 'running' }, restartClean: rs.t === 0 && rs.lap === 0 }); log(t3, `cycle ${k}:`, cyc[k]); }
  check(t3, 'pause freezes the simulation and audio, resume continues', cyc.every(c => c.pause.frozen && c.pause.ctxSuspended && c.pause.resumed)); check(t3, 'mid-race restart resets race state', cyc.every(c => c.restartClean));
  check(t3, 'no duplicated audio voices across 3 cycles', cyc.slice(1).every(c => c.inRace.voices === cyc[1].inRace.voices && c.afterRestart.voices === cyc[1].inRace.voices && c.inMenu.voices === cyc[1].inMenu.voices), { race: cyc.map(c => c.inRace.voices), restart: cyc.map(c => c.afterRestart.voices), menu: cyc.map(c => c.inMenu.voices) });
  check(t3, 'no stale scene state (mesh / geometry / texture counts stable)', cyc.slice(1).every(c => c.inMenu.meshes === cyc[1].inMenu.meshes && Math.abs(c.inMenu.geometries - cyc[1].inMenu.geometries) <= 2 && Math.abs(c.inMenu.textures - cyc[1].inMenu.textures) <= 2 && c.inRace.views === 6 && c.inMenu.views === 0), { meshes: cyc.map(c => c.inMenu.meshes), geometries: cyc.map(c => c.inMenu.geometries), textures: cyc.map(c => c.inMenu.textures) });
  const h1 = cyc[1].inMenu.heap, h3 = cyc[3].inMenu.heap; check(t3, 'JS heap stable (menu heap after cycle 3 within 10% of cycle 1)', h1 > 0 && h3 < h1 * 1.10, { heapMB: cyc.map(c => +(c.inMenu.heap / 1048576).toFixed(1)) }); results.hygiene = { voices: { beforeRestarts: cyc[1].inRace.voices, afterRestarts: cyc[3].inRace.voices, menu: cyc[3].inMenu.voices }, heapMB: cyc.map(c => +(c.inMenu.heap / 1048576).toFixed(1)) };

  // ---- T4: steering & control integrity (real key events, real time)
  const t4 = 't4-steering-controls'; const steerRun = async (key) => { await startRace(page, { ...GOLD }, { autopilot: false, ts: 1 }); await waitState(page, 'race', 30000); await page.keyboard.down('KeyW'); await sleep(2600);
    const a = await ev(page, () => { const c = __game.G.race.player.car, T = __game.T, i = c.hint; return { lat: c.lat, fwd: [c.R[6], c.R[8]], tan: [T.tx[i], T.tz[i]], right: [T.rx[i], T.rz[i]], kmh: c.speed * 3.6, zone: T.zone[i] }; }); await page.keyboard.down(key); await sleep(600); await page.keyboard.up(key); await sleep(250);
    const b = await ev(page, () => { const c = __game.G.race.player.car; return { lat: c.lat, fwd: [c.R[6], c.R[8]], onRoad: c.onRoad }; }); await page.keyboard.up('KeyW');
    const yawRight = Math.asin(Math.max(-1, Math.min(1, b.fwd[0] * a.right[0] + b.fwd[1] * a.right[1]))) - Math.asin(Math.max(-1, Math.min(1, a.fwd[0] * a.right[0] + a.fwd[1] * a.right[1]))); return { key, zone: 'Z' + (a.zone + 1), speedKmh: +a.kmh.toFixed(0), lateralRightM: +(b.lat - a.lat).toFixed(2), yawTowardRightDeg: +(yawRight * 180 / Math.PI).toFixed(1) }; };
  const d = await steerRun('KeyD'); check(t4, 'D steers right: positive right lateral displacement + clockwise yaw (seen from above)', d.lateralRightM > 0.3 && d.yawTowardRightDeg > 2, d);
  const a4 = await steerRun('KeyA'); check(t4, 'A steers left: negative lateral displacement + counter-clockwise yaw', a4.lateralRightM < -0.3 && a4.yawTowardRightDeg < -2, a4);
  const r4 = await steerRun('ArrowRight'); check(t4, 'arrow keys mirror WASD (ArrowRight steers right)', r4.lateralRightM > 0.3 && r4.yawTowardRightDeg > 2, r4);
  const accel = async (nitro) => { await startRace(page, { ...GOLD }, { autopilot: true, ts: 1 }); await waitState(page, 'race', 30000); await page.keyboard.down('KeyW'); await page.waitForFunction(() => __game.G.race.player.car.speed * 3.6 >= 104, null, { timeout: 30000, polling: 16 }); if (nitro) await page.keyboard.down('ShiftLeft'); const x = await ev(page, () => new Promise(res => { const c = __game.G.race.player.car, R = __game.G.race; const v0 = c.speed, t0 = R.raceTime, n0 = c.nitro; const id = setInterval(() => { if (R.raceTime - t0 >= 1.0) { clearInterval(id); res({ dv: (c.speed - v0) * 3.6, dt: R.raceTime - t0, nitro0: n0, nitro1: c.nitro, v1: c.speed * 3.6 }); } }, 8); })); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW'); return x; };
  log(t4, 'nitro acceleration run: autopilot holds the line and full throttle on the start straight (declared); Shift is a real key press'); const acc0 = await accel(false), acc1 = await accel(true); const gain = (acc1.dv / acc1.dt) / (acc0.dv / acc0.dt) - 1; check(t4, 'Shift (nitro) increases acceleration and drains the meter', gain > 0.08 && acc1.nitro1 < acc1.nitro0 - 0.2, { kmhGainedIn1_0s_from104: [+acc0.dv.toFixed(1), +acc1.dv.toFixed(1)], accelGainPct: +(gain * 100).toFixed(1), nitro: [+acc1.nitro0.toFixed(2), +acc1.nitro1.toFixed(2)] });
  const hd = await ev(page, () => ({ gt: __game.handling('gt'), hatch: __game.handling('hatch') })); results.handling = hd; for (const m of ['gt', 'hatch']) { const h = hd[m]; log(t4, m, h); check(t4, `${m}: flat-pad targets (R30-40 corner at 75-95 km/h, nitro +15-25% accel, +15-20 km/h top speed, front-axle steering)`, Math.max(h.skidpad.R35, h.skidpad.R40) >= 75 && Math.max(h.skidpad.R30, h.skidpad.R35, h.skidpad.R40) <= 95 && h.nitroAccelGainPct >= 15 && h.nitroAccelGainPct <= 25 && h.nitroTopSpeedGainKmh >= 15 && h.nitroTopSpeedGainKmh <= 20 && h.dKeySteer.clockwiseFromAbove, { skidpadKmh: h.skidpad, nitroAccelPct: h.nitroAccelGainPct, nitroTopGain: h.nitroTopSpeedGainKmh, top: h.topSpeedKmh }); }

  // ---- T5: anti-cut (skipping checkpoints must not count a lap)
  const t5 = 't5-anti-cut'; await startRace(page, { ...GOLD }, { autopilot: false, ts: 1 }); await waitState(page, 'race', 30000);
  await ev(page, () => { __game.G.input.override = { throttle: 1, brake: 0, steer: 0, nitro: false }; }); await page.waitForFunction(() => __game.G.race.player.startedLap && __game.lapPos() > 40, null, { timeout: 30000 });
  const cut = await ev(page, async () => { const G = __game.G, R = G.race, e = R.player, T = __game.T; const before = { lap: e.lap, nextCp: e.nextCp, cps: T.checkpoints.length }; e.car.place((T.startIndex - 60 + T.N) % T.N, 0, 30); G.rig.snap(); await new Promise(res => { const id = setInterval(() => { if (__game.playerIndex() > T.startIndex + 25 && __game.playerIndex() < T.startIndex + 200) { clearInterval(id); res(); } }, 20); }); return { before, after: { lap: e.lap, nextCp: e.nextCp, missed: e.missed, lapTimes: e.lapTimes.length }, hudWarn: document.querySelector('#ui').innerText.match(/CHECKPOINT|MISSED|CUT/i) ? true : false }; });
  await ev(page, () => { __game.G.input.override = null; }); check(t5, 'teleport-cut from just after the start to 60 m before the line: crossing does not count a lap', cut.after.lap === cut.before.lap && cut.after.lapTimes === 0, cut); check(t5, 'missed-checkpoint flag raised and shown to the player', cut.after.missed === true && cut.hudWarn, { missed: cut.after.missed, hudWarn: cut.hudWarn });

  // ---- T6 + T7 (part 2): from the completed full races
  const t6 = 't6-ai-competence'; const races = [['3-lap', s1], ['6-lap', s2]]; for (const [nm, s] of races) { const ai = s.entries.filter(e => !e.isPlayer); const maxOff = Math.max(...ai.map(e => e.maxOffTrack)); const stuck = s.log.filter(l => l.type === 'ai-stuck');
    check(t6, `${nm}: no AI stuck/off-track > 5 s`, stuck.length === 0 && maxOff <= 5, { maxOffTrackSeconds: maxOff, stuckEvents: stuck.length, recoveries: ai.reduce((n, e) => n + e.recoveries.length, 0) }); const aiOv = s.overtakes.filter(o => o.passed !== 'YOU'); check(t6, `${nm}: >= 1 genuine AI overtake logged`, s.overtakes.length >= 1, { total: s.overtakes.length, aiOnAi: aiOv.length, first: s.overtakes.slice(0, 4) }); log(t6, nm, 'AI laps:', ai.map(e => `${e.name}: ${e.lapTimes.map(t => t.toFixed(1)).join('/')}`).join(' | ')); }
  const t7 = 't7-world-physics'; const allResets = [...s1.entries, ...s2.entries, ...sN.entries].flatMap(e => e.resets.map(r => ({ who: e.name, ...r }))); check(t7, 'zero under-terrain / tunnelling / out-of-world resets across full races', allResets.length === 0, allResets.length ? allResets : 'none in 3-lap, 6-lap and night runs (6 cars each)');
  const aud = await ev(page, () => __game.camAudit); check(t7, 'chase + cockpit cameras never under terrain or inside a collider', aud.frames > 1000 && aud.belowGround === 0 && aud.insideCollider === 0, { framesChecked: aud.frames, byMode: aud.byMode, belowGround: aud.belowGround, insideCollider: aud.insideCollider, worst: aud.worst });
  const lapsAll = s1.entries.concat(s2.entries).flatMap(e => e.lapTimes.slice(1)); results.lapTimeRange = { flyingLapMin: Math.min(...lapsAll), flyingLapMax: Math.max(...lapsAll), playerFirstLap: me.lapTimes[0] }; log(t7, 'lap times (s):', results.lapTimeRange);
  check('t1-race-journey', 'no JS errors across the whole test session', page.errs.length === 0, page.errs.slice(0, 5)); await page.close();
}

// --------------------------------------------------------------------------------------------- screenshots S1..S15 + compare
const SHOTS = { s1: 's1-reta-orla', s2: 's2-grid-3-4', s3: 's3-praia-espuma', s4: 's4-falesia-mirante', s5: 's5-vila-rua', s6: 's6-bosque-luz', s7: 's7-ponte-ou-tunel', s8: 's8-disputa', s9: 's9-close-pista', s10: 's10-baixa-vila', s11: 's11-escala', s12: 's12-mapa', s13: 's13-night-coast', s14: 's14-night-village', s15: 's15-cockpit' };
const REFMAP = { s1: ['01', '02'], s2: ['11'], s3: ['02', '04'], s4: ['02'], s5: ['05', '06', '07'], s6: ['08', '10'], s7: ['14'], s8: ['09', '13'], s13: [], s14: [], s15: [] };
async function shots() {
  const t = 'screenshots'; let page = await open('q=high'); const T = await ev(page, () => ({ N: __game.T.N, start: __game.T.startIndex, zones: __game.T.zoneRanges, plaza: __game.T.plaza.i, bridge: (() => { const T = __game.T; let a = -1; for (let i = 0; i < T.N; i++) if (T.bridge[i] > 0.5) { a = i; break; } return a; })(), over: __game.world.overlook.i, overSg: __game.world.overlook.sg, vil: __game.T.villageRange }));
  const P = (i) => (i - T.start + T.N) % T.N; // lap position of a track index
  const snap = async (key, settle = 350) => { await sleep(settle); await page.screenshot({ path: `${OUT}/${SHOTS[key]}.png` }); log(t, 'captured', SHOTS[key] + '.png'); };
  const cam = (expr) => ev(page, (e) => { __game.G.camOverride = e ? (0, eval)(`(${e})`) : null; }, expr); const freeze = (ts = 0) => ev(page, ts => { __game.G.timeScale = ts; }, ts);
  // S2 — grid showcase (race loaded, cars on the grid, no HUD)
  await startRace(page, { ...GOLD }, { ts: 0 }); await hideUI(page, true); await cam(`__game.pose.car(5.6, -3.6, 0.95, 0.2, 0.0, 0.5, 27)`); await snap('s2', 900); await hideUI(page, false); await cam(null);
  // S8 — pack battle shortly after the start
  await runTo(page, 330, 2, 1); await snap('s8', 0);
  // S3 — shoreline (camera on the beach, race running behind)
  await ev(page, (i0) => { const g = __game.G, T = __game.T, W = __game.world, H = W.H; let pick = null; for (let i = i0; i < i0 + 420 && !pick; i += 12) { const sg = H.coastDist(T.x[i] - T.rx[i] * 30, T.z[i] - T.rz[i] * 30) < H.coastDist(T.x[i] + T.rx[i] * 30, T.z[i] + T.rz[i] * 30) ? -1 : 1; let d = T.hw[i] + 6; while (d < 140 && H.heightAt(T.x[i] + T.rx[i] * sg * d, T.z[i] + T.rz[i] * sg * d) > 0.45) d += 0.5; if (d >= 140) continue; const x = T.x[i] + T.rx[i] * sg * (d - 0.4), z = T.z[i] + T.rz[i] * sg * (d - 0.4); const near = W.queryColliders(x, z, 7).filter(c => Math.hypot(c.x - x, c.z - z) < 5 + (c.r || 2)); if (near.length) continue; pick = { i, sg, d, x, z }; }
      window.__s3 = pick; g.camOverride = (c) => { const p = window.__s3; c.position.set(p.x, Math.max(0, H.heightAt(p.x, p.z)) + 0.5, p.z); const j = (p.i - 70 + T.N) % T.N; c.lookAt(T.x[j] + T.rx[j] * p.sg * (p.d + 9), -0.6, T.z[j] + T.rz[j] * p.sg * (p.d + 9)); __game.gfx.setFov(60); }; }, T.start + 220); await snap('s3', 1200); await cam(null);
  // S4 — cliffside switchback, sea below (chase gameplay on the upper hairpin)
  await runTo(page, P(T.over) - 70, 8, 1); await cam(`__game.pose.track(${T.over - 95}, ${-T.overSg * 7}, 13, 120, ${T.overSg * 70}, -22, 58)`); await snap('s4', 900); await cam(null);
  // S15 — cockpit mid-corner
  await ev(page, () => { if (__game.G.rig.mode !== 'cockpit') __game.G.rig.toggle(); }); await runTo(page, P(1545), 2, 1); await snap('s15', 0); await ev(page, () => { if (__game.G.rig.mode !== 'chase') __game.G.rig.toggle(); });
  // S9 — close-up of asphalt / kerb / shoulder / guardrail (low camera at the road edge, race live)
  await cam(`__game.pose.track(1272, 6.6, 0.42, 16, 4.6, 0.1, 50)`); await freeze(0); await snap('s9', 700); await cam(null); await freeze(1);
  // S5 — village street
  await runTo(page, P(T.plaza) - 62, 8, 1); await freeze(0); await snap('s5', 500); const pose5 = await ev(page, () => __game.pose.get()); const state5 = await ev(page, () => __game.G.race.cars.map(c => ({ fi: c.fi, lat: c.lat }))); results.s5pose = pose5; await freeze(1);
  // S11 — scale: car parked by a village front door
  await ev(page, () => { const G = __game.G, T = __game.T, W = __game.world; G.timeScale = 0; const bs = W.village.buildings.filter(b => b.door && b.type !== 'church'); let best = null; for (const b of bs) { const n = T.nearest(b.door.x, b.door.z, 30); if (!n || Math.abs(n.lat) - T.hw[n.i] > 4.5) continue; const d = Math.abs(n.i - (T.plaza.i - 120)); if (!best || d < best.d) best = { b, n, d }; } const sg = best.n.lat > 0 ? 1 : -1; const car = G.race.player.car; car.place(best.n.i, sg * (T.hw[best.n.i] - 1.25), 0); car.frozen = true; window.__s11 = { i: best.n.i, sg, door: best.b.door }; for (const v of G.views) v.update(1, 0.016, v.isPlayer); });
  await cam(`((c,g)=>{const s=__s11,T=__game.T;const p=T.pos(s.i+4,-s.sg*(T.hw[s.i]-0.6));c.position.set(p.x,T.y[s.i]+1.55,p.z);c.lookAt(s.door.x,T.y[s.i]+1.25,s.door.z);__game.gfx.setFov(46);})`); await hideUI(page, true); await snap('s11', 900); await hideUI(page, false); await cam(null); await ev(page, () => { __game.G.race.player.car.frozen = false; });
  // S12 — overhead circuit map
  await cam(`((c)=>{const T=__game.T;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<T.N;i++){x0=Math.min(x0,T.x[i]);x1=Math.max(x1,T.x[i]);z0=Math.min(z0,T.z[i]);z1=Math.max(z1,T.z[i]);}const cx=(x0+x1)/2,cz=(z0+z1)/2;const f=__game.gfx.scene.fog;if(window.__fog0===undefined)window.__fog0=f.density;f.density=window.__fog0*0.12;c.position.set(cx,1750,cz+1);c.up.set(0,0,-1);c.lookAt(cx,0,cz);c.up.set(0,1,0);__game.gfx.setFov(Math.max(2*Math.atan((z1-z0+260)/2/1750),2*Math.atan((x1-x0+260)/2/1750/(16/9)))*180/Math.PI);})`); await hideUI(page, true); await snap('s12', 1500); await hideUI(page, false); await cam(null); await ev(page, () => { __game.gfx.scene.fog.density = window.__fog0; }); log('screenshots', 's12: aerial camera at 1750 m; atmospheric fog density scaled x0.12 for this shot only so the layout is readable (declared)');
  // S6 — woods, S7 — bridge entrance: fresh race (the S11 teleport broke the checkpoint order on purpose)
  await startRace(page, { ...GOLD, livery: 3 }, { ts: 8 }); await runTo(page, P(2985), 8, 1); await snap('s7', 500); await runTo(page, P(3215), 4, 1); await snap('s6', 500);
  // S1 — waterfront straight at speed on lap 2 (flying)
  await runTo(page, T.N + 235, 8, 1); await snap('s1', 500);
  // night: S13 coast, S14 village
  await startRace(page, { ...GOLD, mode: 'night', car: 'hatch', livery: 1 }, { ts: 4 }); await runTo(page, 520, 4, 1); await snap('s13', 500); await runTo(page, P(T.plaza) - 80, 8, 1); await snap('s14', 500); await page.close();
  // S10 — exact S5 pose on Low
  page = await open('q=low'); await startRace(page, { ...GOLD }, { ts: 8 }); await runTo(page, P(T.plaza) - 62, 8, 0); await ev(page, (s) => { const G = __game.G; G.race.cars.forEach((c, k) => { c.place(s[k].fi, s[k].lat, 0); }); for (const v of G.views) v.update(1, 0.016, v.isPlayer); }, state5); await ev(page, (p) => { __game.G.camOverride = __game.pose.set(p); }, pose5); const q = await ev(page, () => __game.gfx.pipeline); await sleep(700); await page.screenshot({ path: `${OUT}/${SHOTS.s10}.png` }); log(t, 'captured', SHOTS.s10 + '.png', 'pipeline', q); results.lowPipeline = q; await page.close();
  // compare sheets
  if (!REFS) log(t, 'reference folder not found (set REFS_DIR) — compare/ images skipped'); else for (const [k, refs] of Object.entries(REFMAP)) { if (!refs.length) continue; const files = refs.map(r => fs.readdirSync(REFS).find(f => f.startsWith(r))).filter(Boolean); await compose([{ url: dataUrl(`${OUT}/${SHOTS[k]}.png`), label: `CAPTURE ${SHOTS[k]}.png` }, ...files.map(f => ({ url: dataUrl(path.join(REFS, f)), label: `REFERENCE ${f}` }))], 450, 4, `${OUT}/compare/${k}.png`); log(t, 'compare', `${k}.png`, 'vs', files.join(', ')); }
  const have = Object.values(SHOTS).filter(f => fs.existsSync(`${OUT}/${f}.png`)); check(t, '15 mandatory screenshots captured at 1920x1080', have.length === 15, have.length);
}

// --------------------------------------------------------------------------------------------- performance
async function perf() {
  const t = 'perf-fps'; results.performance = { resolution: '1920x1080', note: 'headless Chromium, requestAnimationFrame is vsync-capped at the display refresh rate; 12 s sample in Z3 (village) with 5 AI, real-time simulation', runs: {} };
  for (const [name, q, mode] of [['high-golden', 'high', 'golden'], ['high-night', 'high', 'night'], ['low-golden', 'low', 'golden']]) { const page = await open('q=' + q); const T = await ev(page, () => ({ N: __game.T.N, start: __game.T.startIndex, vil: __game.T.villageRange }));
    await startRace(page, { ...GOLD, mode }, { ts: 8 }); await runTo(page, ((T.vil[0] - 60 - T.start + T.N) % T.N), 8, 1); await sleep(1200);
    const r = await ev(page, () => new Promise(res => { const G = __game.G, T = __game.T; G.perf.samples = []; G.perf.rec = true; const i0 = __game.playerIndex(); setTimeout(() => { G.perf.rec = false; const s = G.perf.samples.slice().sort((a, b) => a - b); const n = s.length; const avg = n / s.reduce((a, b) => a + b, 0); const worst = s.slice(Math.floor(n * 0.99)); const low1 = worst.length / worst.reduce((a, b) => a + b, 0); const info = __game.gfx.renderer.info.render; const pl = G.race.player.car; const near = G.race.cars.filter(c => Math.hypot(c.p[0] - pl.p[0], c.p[2] - pl.p[2]) < 150).length - 1; res({ frames: n, avgFps: +avg.toFixed(1), low1Fps: +low1.toFixed(1), medianFrameMs: +(s[Math.floor(n / 2)] * 1000).toFixed(2), maxFrameMs: +(s[n - 1] * 1000).toFixed(1), zoneStart: 'Z' + (T.zone[i0] + 1), zoneEnd: 'Z' + (T.zone[__game.playerIndex()] + 1), aiWithin150m: near, drawCalls: info.calls, triangles: info.triangles, gpu: __game.sceneStats().gpu, pipeline: __game.gfx.pipeline }); }, 12000); }));
    results.performance.runs[name] = r; results.environment.gpu = r.gpu; log(t, name, r); check(t, `${name}: sample recorded in Z3 with AI`, r.frames > 100 && r.zoneStart === 'Z3', { avg: r.avgFps, low1: r.low1Fps }); if (q === 'high') check(t, `${name}: 60 FPS target at 1080p on High (vsync-capped at 60; pass threshold avg >= 59.0)`, r.avgFps >= 59.0, r.avgFps); await page.close(); }
}

// --------------------------------------------------------------------------------------------- full lap video + master-bus audio capture
async function lap() {
  const t = 'lap-capture'; const page = await open('q=high', [1280, 720]); const T = await ev(page, () => ({ N: __game.T.N, start: __game.T.startIndex }));
  const ctxState = await ev(page, () => __game.G.audio.ctx.state); check(t, 'audio context unlocked by a real click', ctxState === 'running', ctxState);
  await startRace(page, { ...GOLD }, { ts: 1 }); await waitState(page, 'countdown', 30000);
  await ev(page, () => { const G = __game.G, A = G.audio; const canvas = __game.gfx.renderer.domElement; const stream = canvas.captureStream(30); for (const tr of A.streamDest.stream.getAudioTracks()) stream.addTrack(tr); const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)); const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1800000, audioBitsPerSecond: 128000 }); const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; rec.onstop = () => { window.__video = new Blob(chunks, { type: 'video/webm' }); window.__videoMime = mime; }; rec.start(1000); window.__rec = rec; A.startCapture(); window.__capT0 = performance.now(); });
  await waitState(page, 'race', 30000); log(t, 'recording: standing start -> first lap complete (real time, High, chase camera, 5 AI, live audio)');
  // scripted inputs layered on the autopilot: nitro on the opening straight (real Shift key), and a deliberate seawall brush for impact/scrape audio
  await page.waitForFunction(() => __game.lapPos() > 25, null, { timeout: 60000 }); await page.keyboard.down('ShiftLeft'); await sleep(2200); await page.keyboard.up('ShiftLeft');
  await page.waitForFunction(() => __game.lapPos() > 330, null, { timeout: 60000 }); await ev(page, () => new Promise(res => { const G = __game.G, R = G.race, e = R.player, d = e.driver, upd = d.update.bind(d); const t0 = R.raceTime; d.update = (dt, cars, on) => { upd(dt, cars, on); if (R.raceTime - t0 < 0.9) { e.car.input.steer = -0.45; } else { d.update = upd; res(); } }; }));
  await page.waitForFunction(() => __game.G.race.player.lap >= 1, null, { timeout: 400000, polling: 100 }); await sleep(2500);
  const cap = await ev(page, async () => { const A = __game.G.audio; const c = A.stopCapture(); window.__rec.stop(); await new Promise(r => setTimeout(r, 600)); const wav = A.constructor.wav(c); window.__wav = new Blob([wav], { type: 'audio/wav' }); const R = __game.G.race; return { seconds: +c.seconds.toFixed(2), peak: c.peak, peakDb: +c.peakDb.toFixed(2), rmsDb: +c.rmsDb.toFixed(2), events: c.events, maxVoices: c.maxVoices, sampleRate: c.sampleRate, lapTime: R.player.lapTimes[0], videoBytes: window.__video.size, mime: window.__videoMime, resets: R.player.car.resets.length, audio: A.describe() }; });
  const vb = await pullBlob(page, '__video', `${OUT}/volta.webm`); const wb = await pullBlob(page, '__wav', `${OUT}/audio-volta.wav`);
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`; const first = (type) => { const e = cap.events.find(e => e.type === type); return e ? mmss(e.t) : null; };
  const stamps = { 'gear shift': first('gear-shift'), 'nitro boost': first('nitro-boost'), 'tire slip': first('tire-slip'), impact: first('impact'), 'bridge transition': first('bridge-enter'), 'AI pass-by': first('ai-pass-by') };
  results.lapCapture = { video: { file: 'volta.webm', bytes: vb, mime: cap.mime, resolution: '1280x720@30' }, audio: { file: 'audio-volta.wav', bytes: wb, seconds: cap.seconds, sampleRate: cap.sampleRate, peakDbfs: cap.peakDb, rmsDbfs: cap.rmsDb, maxSimultaneousVoices: cap.maxVoices, tap: 'ScriptProcessor on the post-limiter node (PCM) + MediaStreamAudioDestinationNode (video track)' }, lapTime: cap.lapTime, timestamps: stamps, events: cap.events, engine: cap.audio.engines };
  log(t, results.lapCapture); check(t, 'volta.webm recorded (full lap, video + audio track)', vb > 2e6 && cap.lapTime > 60, { MB: +(vb / 1048576).toFixed(1), lapTime: cap.lapTime });
  check(t, 'audio-volta.wav = real master-bus PCM, peak <= -1.0 dBFS', wb > 1e6 && cap.peakDb <= -1.0 && cap.rmsDb > -50, { peakDbfs: cap.peakDb, rmsDbfs: cap.rmsDb, seconds: cap.seconds }); check(t, 'audio events present in the capture (shift, nitro, slip, impact, bridge, AI pass-by)', Object.values(stamps).every(Boolean), stamps);
  await page.close();
}

// --------------------------------------------------------------------------------------------- 25 m sweep
async function sweep() {
  const t = 't9-sweep'; const stations = {}; for (const q of ['high', 'low']) { const page = await open('q=' + q, [960, 540]); const T = await ev(page, () => ({ N: __game.T.N, ds: __game.T.ds, zone: Array.from(__game.T.zone) }));
    await startRace(page, { ...GOLD }, { ts: 0 }); await hideUI(page, true); const n = Math.floor(T.N * T.ds / 25); const items = [];
    for (let k = 0; k < n; k++) { const i = Math.round(k * 25 / T.ds); await ev(page, (i) => { const G = __game.G, car = G.race.player.car; car.place(i, 0, 0); for (const v of G.views) v.update(1, 0.016, v.isPlayer); G.rig.snap(); G.camOverride = null; }, i); await sleep(q === 'high' ? 170 : 140);
      const file = `${OUT}/sweep/${q}-${String(k * 25).padStart(4, '0')}m.jpg`; await page.screenshot({ path: file, type: 'jpeg', quality: 55 }); items.push({ file, label: `${k * 25} m · Z${T.zone[i] + 1}` }); }
    stations[q] = n; const thumbs = []; for (const it of items) thumbs.push({ url: 'data:image/jpeg;base64,' + await thumb(it.file, 320, 180), label: it.label });
    await compose(thumbs, 180, 12, q === 'high' ? `${OUT}/sweep-sheet.png` : `${OUT}/sweep-sheet-low.png`, 'image/jpeg'); log(t, q, 'stations', n); await page.close(); }
  results.sweep = { everyMeters: 25, stations, files: 'verification/sweep/<quality>-<distance>m.jpg (960x540)', sheets: ['sweep-sheet.png (High)', 'sweep-sheet-low.png (Low)'], cameraNote: 'player car parked on the centre line at each station, game chase camera snapped behind it' };
  check(t, 'sweep thumbnails every 25 m on High and Low + contact sheets', stations.high >= 100 && stations.low === stations.high && fs.existsSync(`${OUT}/sweep-sheet.png`), stations);
}

const t0 = Date.now(); let failed = null;
try { if (want('tests')) await tests(); if (want('shots')) await shots(); if (want('perf')) await perf(); if (want('lap')) await lap(); if (want('sweep')) await sweep(); } catch (e) { failed = e; console.error(e); log('runner', 'ERROR', String(e.stack || e)); results.runnerError = String(e.message || e); }
if (!failed) delete results.runnerError;
const tl = Object.entries(results).filter(([, v]) => v && Array.isArray(v.checks)); const nFail = tl.reduce((n, [, v]) => n + v.checks.filter(c => !c.pass).length, 0); const nAll = tl.reduce((n, [, v]) => n + v.checks.length, 0);
results.summary = { checks: nAll, failed: nFail, failedNames: tl.flatMap(([k, v]) => v.checks.filter(c => !c.pass).map(c => `${k}: ${c.name}`)), minutes: +((Date.now() - t0) / 60000).toFixed(1) }; save();
console.log(`\n==== verification: ${nAll - nFail}/${nAll} checks passed${nFail ? ' — FAILED: ' + results.summary.failedNames.join(' | ') : ''} (${results.summary.minutes} min) ====`);
await browser.close(); server.close(); process.exit(failed || nFail ? 1 : 0);
