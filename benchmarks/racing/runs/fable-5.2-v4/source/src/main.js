import { Gfx } from './render.js';
import { Assets } from './materials.js';
import { buildWorld } from './world.js';
import { Game } from './game.js';
import { validateWorld } from './validate.js';
import { installTestHooks } from './testhooks.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('view'); const uiRoot = document.getElementById('ui');
const gfx = new Gfx(canvas); const assets = new Assets(gfx.renderer);
const game = window.__game = { gfx, assets, ready: false, errors: [], loadProgress: 0, loadLog: [] };
window.addEventListener('error', e => game.errors.push(String(e.message)));
window.addEventListener('unhandledrejection', e => game.errors.push(String(e.reason && e.reason.stack || e.reason)));
(async () => {
  const boot = document.createElement('div'); boot.className = 'ui-loading on';
  boot.innerHTML = `<div class="ld-box"><div class="ld-title">COSTA DOURADA</div><div class="ld-sub">COASTAL CIRCUIT</div><div class="ld-bar"><i></i></div><div class="ld-txt">Loading</div></div>`; uiRoot.appendChild(boot);
  const bar = boot.querySelector('.ld-bar i'), txt = boot.querySelector('.ld-txt'); let stage = 'sky', base = 0;
  const paint = () => { const a = assets.total ? assets.done / assets.total : 0; const f = Math.min(0.99, stage === 'textures' ? base + a * 0.3 : base); bar.style.width = Math.round(f * 100) + '%'; txt.textContent = stage + (assets.total ? `  ·  ${assets.done}/${assets.total} assets` : ''); game.loadProgress = f; };
  const setP = (label, f) => { stage = label; base = f; game.loadLog.push([label, +f.toFixed(3)]); paint(); return new Promise(r => setTimeout(r, 0)); }; const tick = setInterval(paint, 80);
  await setP('sky', 0.02); await gfx.loadEnv(assets);
  const world = game.world = await buildWorld(gfx, assets, (label, f) => setP(label, 0.05 + f * 0.5));
  await setP('textures', 0.58); await assets.ready();
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('costa-dourada-settings') || '{}'); } catch (e) { }
  const quality = params.get('q') || saved.quality || 'high'; const mode0 = 'golden';
  await setP('lighting', 0.9); gfx.configure(quality, mode0); if (world.setMode) world.setMode(mode0, quality);
  let audio = null, fx = null;
  try { const m = await import('./fx.js'); fx = new m.Fx(gfx, world, assets); } catch (e) { game.errors.push('fx: ' + (e.stack || e)); }
  try { const m = await import('./audio.js'); audio = new m.AudioSys(world); await setP('audio', 0.92); await audio.load(); } catch (e) { game.errors.push('audio: ' + (e.stack || e)); }
  const G = new Game({ gfx, assets, world, uiRoot, audio, fx }); G.settings.quality = quality; if (audio) audio.setVolumes(G.settings); Object.assign(game, { G, T: world.T });
  G.setShowroom(); await setP('compiling shaders', 0.95); try { await gfx.renderer.compileAsync(gfx.scene, gfx.camera); } catch (e) { }
  clearInterval(tick); bar.style.width = '100%'; game.loadProgress = 1; game.loadLog.push(['done', 1]); boot.remove(); G.modeApplied = true; G.goto('menu');
  // dev/test helpers (used by tools/verify.mjs)
  const T = world.T; game.validateWorld = () => validateWorld(world);
  game.setCam = (pos, tgt, fov = 62) => { gfx.camera.position.set(...pos); gfx.camera.lookAt(...tgt); gfx.setFov(fov); };
  game.trackCam = (idx, back = 8, up = 3, lat = 0, ahead = 30) => { const i = ((Math.round(idx) % T.N) + T.N) % T.N; const q = T.pos(i, lat); const j = (i + ahead) % T.N; gfx.camera.position.set(q.x - T.tx[i] * back, q.y + up, q.z - T.tz[i] * back); gfx.camera.lookAt(T.x[j], T.y[j] + 1, T.z[j]); };
  installTestHooks(game);
  game.freeCam = null; // when set to a function, it positions the camera each frame (screenshots / sweep)
  let last = performance.now();
  const loop = (t) => {
    const dt = Math.min(0.1, Math.max(1e-4, (t - last) / 1000)); last = t;
    if (game.freeCam) { game.freeCam(); if (world.setFocus) world.setFocus(gfx.camera.position.x, gfx.camera.position.z); if (world.update) world.update(dt, gfx.camera); gfx.carRect.set(2, 2, 2, 2); gfx.render(dt, { speedBlur: 0 }); }
    else { G.frame(dt); if (game.afterFrame) game.afterFrame(dt); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop); game.ready = true;
})().catch(e => { game.errors.push(String(e.stack || e)); console.error(e); });
