import * as THREE from 'three';
import { World } from './world/World.js';
import { VehiclePhysics } from './vehicle/VehiclePhysics.js';
import { AIController } from './vehicle/AIController.js';
import { createCar, syncCar } from './vehicle/CarFactory.js';
import { auditCar } from './vehicle/CarAudit.js';
import { RenderingPipeline } from './rendering/Pipeline.js';
import { MaterialLibrary } from './rendering/MaterialLibrary.js';
import { clamp, damp } from './core/math.js';
import { attachVehicleLights } from './rendering/VehicleLights.js';
import { RaceSession } from './game/RaceSession.js';
import { Input } from './game/Input.js';
import { GameUI } from './game/GameUI.js';
import { AudioSystem } from './audio/AudioSystem.js';

const app = document.querySelector('#app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
app.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab5c0); scene.fog = new THREE.FogExp2(0xb4b7aa, 0.00065);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 6000);
let renderCamera = camera;
const pipeline = new RenderingPipeline(renderer, scene, camera);
await pipeline.load();

const trackData = await fetch('./track.json').then(response => response.json());
const materialLibrary = new MaterialLibrary();
const materials = await materialLibrary.load(renderer, (progress, label) => {
  const status = document.querySelector('#loading span');
  const line = document.querySelector('.loading-line i');
  if (status) status.textContent = `${label} · ${Math.round(progress * 100)}%`;
  if (line) { line.style.animation = 'none'; line.style.width = `${Math.max(3, progress * 100)}%`; }
});
const world = new World(scene, trackData, materials);
const gridS = [24, 18, 12, 6, 0, world.track.length - 6];
const vehicles = Array.from({ length: 6 }, (_, index) => {
  const physics = new VehiclePhysics(world.track, world, { id: index === 0 ? 'player' : `ai-${index}`, ai: index > 0 });
  physics.fullReset(gridS[index], index % 2 === 0 ? -1.65 : 1.65);
  return physics;
});
const player = vehicles[0];
let car = createCar({ type: 'GT', livery: 0 });
const carVisuals = [car];
for (let i = 1; i < 6; i++) carVisuals.push(createCar({ type: i % 2 ? 'Roadster' : 'GT', livery: i }));
carVisuals.forEach(visual => scene.add(visual));
const secondaryCar = carVisuals[1];
let vehicleLights = carVisuals.map(visual => attachVehicleLights(visual));
const controllers = vehicles.map((physics, index) => new AIController(physics, world.track, { pace: index === 0 ? 0.92 : [0.96, 0.91, 0.94, 0.90, 0.93][index - 1] }));
const audio = new AudioSystem(); audio.configure({ player, cars: vehicles, carType: 'GT' });
let visualTime = 0, countdownGoRemaining = 0, showcaseRotating = false;
const session = new RaceSession({
  cars: vehicles, controllers, track: world.track,
  onEvent: event => {
    world.events.push(event);
    if (event.type === 'countdown') { ui.showCountdown(event.value); audio.ui('countdown'); }
    if (event.type === 'race-start') { ui.setScreen('racing'); ui.showCountdown(0); countdownGoRemaining = 0.7; }
    if (event.type === 'finish' && event.car === 'player') audio.ui('finish');
  },
});
pipeline.registerObject(scene);
const precompileStats = pipeline.precompile({ setLighting });

let cameraMode = 'menu', timeScale = 1, last = performance.now(), accumulator = 0;
let cameraInitialized = false, renderEnabled = true;
const input = new Input({ onCamera: () => toggleCamera(), onPause: () => togglePause() });
const ui = new GameUI(app, { onAction: handleAction, onSetting: handleSetting, onVolume: (kind, value) => audio.setVolume(kind, value) });
ui.initializeMap(world.track); ui.setScreen('menu');

function setCameraMode(mode) {
  cameraMode = mode; renderCamera = camera; cameraInitialized = false; showcaseRotating = false;
  scene.fog = new THREE.FogExp2(pipeline.mode === 'Night' ? 0x101c31 : 0xb4b7aa, pipeline.mode === 'Night' ? 0.0011 : 0.00065);
  camera.near = mode === 'cockpit' ? 0.045 : 0.1; camera.updateProjectionMatrix();
}
function toggleCamera() {
  if (!['grid', 'countdown', 'racing', 'paused'].includes(session.state)) return;
  setCameraMode(cameraMode === 'cockpit' ? 'chase' : 'cockpit');
}
function applyStaticPose(pose) {
  setCameraMode('static'); ui.setScreen('debug');
  camera.position.copy(pose.position); camera.lookAt(pose.target);
  camera.fov = pose.fov ?? 60; camera.updateProjectionMatrix();
}
function syncVisuals(dt) {
  visualTime += dt;
  carVisuals.forEach((visual, index) => { syncCar(visual, vehicles[index], dt); visual.updateMatrixWorld(true); });
  if (cameraMode === 'chase') {
    const f = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const desired = player.position.clone().addScaledVector(f, -6.4).add(new THREE.Vector3(0, 2.6, 0));
    if (!cameraInitialized) { camera.position.copy(desired); cameraInitialized = true; }
    else camera.position.lerp(desired, 1 - Math.exp(-7 * dt));
    camera.position.y = Math.max(camera.position.y, world.terrain.sampleHeight(camera.position.x, camera.position.z) + 0.5);
    camera.lookAt(player.position.clone().addScaledVector(f, 5).add(new THREE.Vector3(0, 1.0, 0)));
    camera.fov = damp(camera.fov, 62 + clamp(player.speedKmh / 240, 0, 1) * 9 + (player.boosting ? 3 : 0), 4, dt); camera.updateProjectionMatrix();
  } else if (cameraMode === 'cockpit') {
    const eye = new THREE.Vector3(-0.37 - clamp(player.vLat * 0.0008, -0.012, 0.012), 1.145 + Math.sin(player.raceTime * 24) * Math.min(0.003, player.speedKmh * 0.000015), -0.61);
    camera.position.copy(car.localToWorld(eye.clone()));
    const target = car.localToWorld(new THREE.Vector3(-0.37, 1.015, 5));
    camera.lookAt(target); camera.fov = damp(camera.fov, 69 + (player.boosting ? 2 : 0), 5, dt); camera.updateProjectionMatrix();
  } else if (cameraMode === 'menu' || (cameraMode === 'showcase' && showcaseRotating)) {
    const angle = visualTime * (cameraMode === 'menu' ? 0.10 : 0.24) + 0.65;
    const radius = cameraMode === 'menu' ? 7.8 : 4.5;
    camera.position.set(car.position.x + Math.sin(angle) * radius, car.position.y + (cameraMode === 'menu' ? 2.35 : 1.35), car.position.z + Math.cos(angle) * radius);
    camera.lookAt(car.position.clone().add(new THREE.Vector3(0, 0.72, 0)));
    camera.fov = cameraMode === 'menu' ? 55 : 47; camera.updateProjectionMatrix();
  }
}
function renderFrame() {
  if (!renderEnabled) return;
  const animatedTime = ['menu', 'showcase'].includes(cameraMode) ? visualTime : player.raceTime;
  world.update(animatedTime, pipeline.mode === 'Night'); materialLibrary.update(animatedTime);
  if (cameraMode === 'overhead') renderer.render(scene, renderCamera);
  else { pipeline.renderPass.camera = renderCamera; pipeline.ao.camera = renderCamera; pipeline.render(); }
}
function physicsStep(dt) {
  if (session.state === 'racing') input.update(player, true);
  else input.update(player, false);
  session.step(dt);
}
function animate(now) {
  requestAnimationFrame(animate);
  const realDt = clamp((now - last) / 1000, 0, 0.05); last = now;
  accumulator += realDt * timeScale;
  let steps = 0;
  while (accumulator >= 1 / 120 && steps < 120) { physicsStep(1 / 120); accumulator -= 1 / 120; steps++; }
  syncVisuals(realDt); audio.update({ racing: session.state === 'racing', night: pipeline.mode === 'Night' }); ui.update(session, player, vehicles);
  if (countdownGoRemaining > 0) { countdownGoRemaining -= realDt; if (countdownGoRemaining <= 0) ui.hideCountdown(); }
  renderFrame();
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); pipeline.resize(innerWidth, innerHeight);
});

function setLighting(mode) {
  pipeline.setMode(mode); vehicleLights.forEach(rig => rig.setEnabled(mode === 'Night'));
  scene.fog = new THREE.FogExp2(mode === 'Night' ? 0x101c31 : 0xb4b7aa, mode === 'Night' ? 0.0011 : 0.00065);
  world.update(player.raceTime, mode === 'Night');
}
function setQuality(quality) {
  pipeline.setQuality(quality); world.setQuality(quality);
}
function prepareShowcase() {
  session.menu(); player.fullReset(34, 0); syncVisuals(0); cameraMode = 'showcase'; showcaseRotating = true; cameraInitialized = false;
}
function selectCar(type, livery) {
  if (car.userData.modelType === type && car.userData.livery === livery) return;
  const old = car; scene.remove(old); vehicleLights[0].setEnabled(false);
  old.traverse(object => { object.geometry?.dispose(); if (object.material) for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose(); });
  car = createCar({ type, livery }); car.userData.livery = livery; carVisuals[0] = car; scene.add(car);
  vehicleLights[0] = attachVehicleLights(car); vehicleLights[0].setEnabled(pipeline.mode === 'Night');
  pipeline.registerObject(car); audio.configure({ player, cars: vehicles, carType: type }); syncVisuals(0);
}
async function startRace(config = {}, withAudio = false) {
  selectCar(config.carType || 'GT', Number(config.livery ?? 0));
  setLighting(config.lighting || 'Golden Hour'); setQuality(config.quality || 'High');
  audio.configure({ player, cars: vehicles, carType: config.carType || 'GT' });
  if (withAudio) await audio.unlock();
  audio.reset(); session.start(config); setCameraMode('chase'); ui.setScreen(session.state);
  if (session.state === 'countdown') ui.showCountdown(3); else ui.hideCountdown();
  audio.update({ racing: false, night: pipeline.mode === 'Night' });
  return session.snapshot();
}
function restartRace() {
  audio.reset(); session.restart(); setCameraMode('chase'); ui.setScreen(session.state);
  if (session.state === 'countdown') ui.showCountdown(3);
  return session.snapshot();
}
function returnToMenu() {
  session.menu(); audio.reset(); audio.update({ racing: false }); cameraMode = 'menu'; showcaseRotating = false; ui.setScreen('menu');
}
function togglePause() {
  if (session.state === 'paused') { session.resume(); audio.setPaused(false); ui.setScreen(session.state); }
  else if (['grid', 'countdown', 'racing'].includes(session.state)) { session.pause(); audio.setPaused(true); ui.setScreen('pause'); }
}
async function handleAction(action, config) {
  audio.ui(action === 'start' ? 'confirm' : 'navigate');
  if (action === 'garage') { prepareShowcase(); ui.setScreen('garage'); }
  if (action === 'setup') ui.setScreen('setup');
  if (action === 'settings') ui.setScreen('settings');
  if (action === 'menu') returnToMenu();
  if (action === 'start') await startRace(config, true);
  if (action === 'restart') restartRace();
  if (action === 'resume' || action === 'pause') togglePause();
}
function handleSetting(key, value, config) {
  if (key === 'carType' || key === 'livery') selectCar(config.carType, config.livery);
  if (key === 'lighting') setLighting(value);
  if (key === 'quality') setQuality(value);
}

window.racingDebug = {
  ready: true, renderer, scene, world, player, secondaryCar, pipeline, session, audio, ui, vehicles, carVisuals, precompileStats,
  get car() { return car; },
  validateWorld: () => world.validate(),
  auditCars: () => [auditCar(car), auditCar(secondaryCar)],
  pipelineStats: () => pipeline.getStats(),
  materialAudit: () => materialLibrary.getAudit(),
  waterfrontAudit: () => world.waterfront.audit(),
  zoneAudit: () => world.zoneAudit(),
  nightAudit: () => vehicleLights.map(rig => ({ ...rig.audit(), headlightIntensity: rig.headlights[0].intensity, tailIntensity: rig.tailLights[0].intensity, villageLampsOn: world.village.lampLights.filter(light => light.intensity > 0).length })),
  getCarState: () => ({ position: player.position.toArray(), yaw: player.yaw, speedKmh: player.speedKmh, lateral: player.nearest.lateral, s: player.nearest.s, progress: player.totalProgress, laps: player.completedLaps, nitro: player.nitro, boosting: player.boosting, steer: player.steer, gear: player.gear, rpm: player.rpm, resets: player.resetCount, nextCheckpoint: player.nextCheckpoint, camera: cameraMode, fov: camera.fov, sessionState: session.state, steeringWheelRotation: car.userData.steeringWheel.rotation.z }),
  getRaceState: () => ({ session: session.snapshot(), audio: audio.stats(), cars: vehicles.map(vehicle => ({ id: vehicle.id, position: vehicle.position.toArray(), speedKmh: vehicle.speedKmh, progress: vehicle.totalProgress, laps: vehicle.completedLaps, lateral: vehicle.nearest?.lateral, offTrackTime: vehicle.offTrackTime, resets: vehicle.resetCount, finished: vehicle.finished })), events: world.events.slice() }),
  setInput: controls => { input.external = true; player.autopilot = false; Object.assign(player.controls, controls); },
  setAutopilot: value => { player.autopilot = value; input.external = !value; },
  setTimeScale: value => { timeScale = clamp(value, 0.1, 20); },
  setRenderEnabled: value => { renderEnabled = !!value; },
  resetCar: (s = 25, lane = 0) => { session.menu(); ui.setScreen('debug'); player.fullReset(s, lane); cameraInitialized = false; },
  step: seconds => {
    const count = Math.ceil(seconds * 120);
    for (let i = 0; i < count; i++) { input.update(player, true); if (player.autopilot) controllers[0].update(1 / 120, [player]); player.update(1 / 120); }
    syncVisuals(1 / 60); audio.update({ racing: true, night: pipeline.mode === 'Night' }); renderFrame();
  },
  stepRace: seconds => {
    const count = Math.ceil(seconds * 120);
    for (let i = 0; i < count && session.state !== 'results'; i++) { if (session.state === 'racing') input.update(player, true); session.step(1 / 120); }
    syncVisuals(1 / 60); audio.update({ racing: session.state === 'racing', night: pipeline.mode === 'Night' }); ui.update(session, player, vehicles); renderFrame();
    return session.snapshot();
  },
  startRace: config => startRace({ skipIntro: true, ...config }, false),
  restartRace, pauseRace: togglePause, menu: returnToMenu,
  setCameraMode,
  setLighting,
  setQuality,
  showcase: () => {
    setCameraMode('showcase'); ui.setScreen('debug'); syncCar(car, player); car.updateMatrixWorld(true);
    camera.position.copy(car.localToWorld(new THREE.Vector3(2.65, 1.02, 3.65)));
    camera.lookAt(car.localToWorld(new THREE.Vector3(0, 0.66, 0.20)));
    camera.fov = 47; camera.updateProjectionMatrix();
  },
  shoreline: () => {
    setCameraMode('shoreline'); ui.setScreen('debug');
    const pose = world.waterfront.getShorelinePose(); camera.position.copy(pose.position);
    camera.lookAt(pose.target); camera.fov = pose.fov; camera.updateProjectionMatrix();
  },
  cliffside: () => applyStaticPose(world.cliffside.getOverlookPose()),
  villageStreet: () => applyStaticPose(world.village.getStreetPose()),
  villageScale: () => applyStaticPose(world.village.getScalePose()),
  woods: () => applyStaticPose(world.woods.getWoodsPose()),
  bridge: () => applyStaticPose(world.bridge.getBridgePose()),
  overhead: () => {
    cameraMode = 'overhead'; scene.fog = null; ui.setScreen('debug');
    const box = new THREE.Box3(); world.track.samples.forEach(sample => box.expandByPoint(sample.position));
    const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), aspect = innerWidth / innerHeight;
    const height = Math.max(size.z * 1.25, size.x / aspect * 1.18);
    const ortho = new THREE.OrthographicCamera(-height * aspect / 2, height * aspect / 2, height / 2, -height / 2, 1, 4000);
    ortho.position.set(center.x, 1400, center.z + 0.01); ortho.up.set(0, 0, -1); ortho.lookAt(center.x, 0, center.z);
    renderCamera = ortho; renderFrame(); return true;
  },
};
car.userData.livery = 0;
document.querySelector('#loading')?.remove();
requestAnimationFrame(animate);
