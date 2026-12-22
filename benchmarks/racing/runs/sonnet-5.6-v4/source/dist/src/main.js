// Boot: renderer, asset loading with real progress, world, stage and the loop.
import * as THREE from 'three';
import { buildRacingLine } from './ai/racingLine.js';
import { GameAudio } from './audio/audio.js';
import { Fleet } from './cars/fleet.js';
import { RaceCamera } from './game/camera.js';
import { Game } from './game/game.js';
import { Input } from './game/input.js';
import { loadSettings } from './game/settings.js';
import { Assets } from './render/assets.js';
import { Stage } from './render/stage.js';
import { Hud } from './ui/hud.js';
import { Menus } from './ui/menus.js';
import { svgText } from './ui/type.js';
import { buildScenery } from './world/scenery.js';
import { validateWorld } from './world/validate.js';
import { World } from './world/world.js';

const loadFill = document.getElementById('load-fill');
const loadLabel = document.getElementById('load-label');
const progress = (value, label) => {
  loadFill.style.width = `${Math.round(value * 100)}%`;
  if (label) loadLabel.textContent = label;
};
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

/** One frame with nothing culled or hidden, every level of detail included. */
function warmUp(stage) {
  const saved = [];
  stage.scene.traverse((o) => {
    if (o.isLight || o.isCamera) return;
    saved.push([o, o.visible, o.frustumCulled, o.autoUpdate]);
    o.visible = true;
    o.frustumCulled = false;
    if (o.isLOD) o.autoUpdate = false; // else only the level for this camera is drawn
  });
  stage.render(0, {});
  for (const [o, visible, culled, auto] of saved) {
    o.visible = visible;
    o.frustumCulled = culled;
    if (o.isLOD) o.autoUpdate = auto;
  }
}

async function boot() {
  document.querySelector('#loading .brand').innerHTML = `${svgText('COSTA', { height: 64, weight: 1.15 })}${svgText('DOURADA', { height: 64, weight: 1.15, className: 'accent' })}`;
  const params = new URLSearchParams(location.search);
  const settings = loadSettings(params);
  const quality = settings.quality;
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false; // count every pass of the post chain

  progress(0.02, 'Surveying the coast');
  const def = await (await fetch('track.json')).json();
  const world = new World(def);
  const line = buildRacingLine(world);
  const scenery = buildScenery(world); // also records the footprints validateWorld checks
  const check = validateWorld(world);
  if (!check.ok) console.error('validateWorld failed', check.errors.slice(0, 20));

  const assets = new Assets(renderer, { low: quality === 'low' });
  await assets.load((v) => progress(0.04 + v * 0.56, 'Loading materials'), [
    { key: 'foliage/color', url: 'assets/foliage/atlas_color.png', srgb: true },
    { key: 'foliage/normal', url: 'assets/foliage/atlas_normal.jpg', srgb: false }
  ]);
  const tower = scenery.church && { x: scenery.church.tower.x, z: scenery.church.tower.z, y: scenery.church.y };
  const audio = new GameAudio(world, { church: tower });
  await audio.preload((v) => progress(0.6 + v * 0.1, 'Loading sound'));
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => audio.unlock());
  progress(0.7, 'Building the coast');
  await frame();
  const stage = new Stage(renderer, assets, world, line, quality, scenery);
  const fleet = new Fleet(stage);
  const chase = new RaceCamera(stage.camera, world);
  const input = new Input();
  const hud = new Hud(document.getElementById('hud'), world);
  const menus = new Menus(document.getElementById('ui'), { cue: (name) => audio.cue(name) });
  // manual: scripted captures step the game; skipRender: tests fast-forward a race
  const state = { autopilot: params.has('autopilot'), frozen: false, freeCamera: false, manual: false, skipRender: false, fps: 0, frames: 0 };
  const game = new Game({ renderer, world, line, stage, fleet, chase, audio, input, hud, menus, settings, quality, state });

  const resize = () => {
    const scale = quality === 'low' ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.25);
    stage.setSize(window.innerWidth, window.innerHeight, scale);
    hud.resize();
  };
  window.addEventListener('resize', resize);
  resize();

  // Draw everything once in both lightings now: shader variants (including
  // shadow and post passes), buffers and textures reach the GPU here instead of
  // stalling a frame mid-race.
  progress(0.8, 'Compiling shaders');
  await frame();
  game.startRace({ intro: false });
  const other = settings.time === 'night' ? 'golden' : 'night';
  // the scene is always drawn into linear HDR targets, so compile for one
  const linear = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  for (const [mode, value] of [[other, 0.86], [settings.time, 0.95]]) {
    stage.setMode(mode);
    fleet.update(game.race.entries, 0, 0, stage.camera, false);
    renderer.setRenderTarget(linear);
    await renderer.compileAsync(stage.scene, stage.camera); // all at once: the driver builds them in parallel
    renderer.setRenderTarget(null);
    warmUp(stage);
    progress(value, 'Compiling shaders');
    await frame();
  }
  linear.dispose();
  progress(1, 'Ready');

  const then = sessionStorage.getItem('costa-dourada.then');
  sessionStorage.removeItem('costa-dourada.then');
  if (params.get('start') === 'race') game.startRace({ intro: false });
  else if (then === 'race') game.startRace();
  else game.menu();
  document.getElementById('loading').style.display = 'none';

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    requestAnimationFrame(loop);
    if (state.manual) return; // scripted captures step the game themselves
    game.update(dt);
    state.frames++;
    state.fps += (1 / dt - state.fps) * 0.05;
  };
  requestAnimationFrame(loop);

  window.__game = {
    game, state, world, line, stage, chase, input, fleet, renderer, audio, settings, scenery, hud,
    get race() { return game.race; },
    info: () => ({ fps: state.fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    teleport(s, d = 0, speed = 0) {
      game.race.player.car.place(s, d, speed);
      chase.snap = true;
      stage.post.cut();
    },
    look(position, target, fov = 62) {
      state.freeCamera = true;
      stage.camera.position.set(...position);
      stage.camera.fov = fov;
      stage.camera.near = 0.35;
      stage.camera.lookAt(...target);
      stage.camera.updateProjectionMatrix();
      stage.atmosphere.refit();
      stage.post.cut();
    },
    release() { state.freeCamera = false; chase.snap = true; },
    /** Deterministic stepping for captures and tests (with state.manual set). */
    advance(frames = 1, dt = 1 / 60) { for (let i = 0; i < frames; i++) game.update(dt); }
  };
  window.__ready = true;
}

boot().catch((error) => {
  console.error(error);
  loadLabel.textContent = `Failed to start: ${error.message}`;
});
