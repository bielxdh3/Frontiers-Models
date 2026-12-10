import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { attachVehicleLights } from '../src/rendering/VehicleLights.js';
import { RenderingPipeline } from '../src/rendering/Pipeline.js';

function carFixture() {
  const car = new THREE.Group();
  car.userData.materials = {
    headlight: new THREE.MeshStandardMaterial({ emissive: 0xc4eaff, emissiveIntensity: 0.4 }),
    taillight: new THREE.MeshStandardMaterial({ emissive: 0xff1609, emissiveIntensity: 0.4 }),
  };
  return car;
}

test('Golden Hour uses the pure-sky HDRI for background and Venice HDRI for reflections', () => {
  const pipeline = Object.create(RenderingPipeline.prototype);
  pipeline.scene = new THREE.Scene();
  pipeline.hemi = new THREE.HemisphereLight();
  pipeline.csm = { lights: [new THREE.DirectionalLight()] };
  pipeline.renderer = { toneMappingExposure: 1 };
  pipeline.bloom = {};
  pipeline.hdris = { golden: new THREE.Texture(), goldenBackground: new THREE.Texture(), night: new THREE.Texture() };
  pipeline.setMode('Golden Hour');
  assert.equal(pipeline.scene.environment, pipeline.hdris.golden, 'Venice no longer drives Golden Hour reflections');
  assert.equal(pipeline.scene.background, pipeline.hdris.goldenBackground, 'Venice buildings still appear in the camera background');
  pipeline.setMode('Night');
  assert.equal(pipeline.scene.environment, pipeline.hdris.night);
  assert.equal(pipeline.scene.background, pipeline.hdris.night);
});

test('Night vehicle rig has two functional projected headlights and red tail lights', () => {
  const car = carFixture(), rig = attachVehicleLights(car);
  assert.equal(rig.audit().headlights, 2);
  assert.equal(rig.audit().tailLights, 2);
  assert.equal(rig.audit().enabled, false);
  assert.ok(rig.headlights.every(light => light.isSpotLight && light.intensity === 0 && light.distance >= 60));
  assert.ok(rig.headlights.every(light => light.target.parent === rig.group && light.target.position.z > 20));
  rig.setEnabled(true);
  assert.ok(rig.headlights.every(light => light.intensity > 0));
  assert.ok(rig.tailLights.every(light => light.intensity > 0));
  assert.equal(rig.audit().enabled, true);
  assert.ok(rig.beams.every(beam => beam.visible));
  assert.ok(car.userData.materials.headlight.emissiveIntensity > 1);
});

test('Night glow and tail lights stay subtle instead of drawing disks and flooding asphalt', () => {
  const rig = attachVehicleLights(carFixture()); rig.setEnabled(true);
  assert.ok(rig.beams.every(beam => beam.material.opacity <= 0.008 && beam.material.side === THREE.FrontSide),
    'headlight glow is opaque enough to read as a hard cone disk');
  assert.ok(rig.tailLights.every(light => light.intensity <= 3), 'tail lights flood the road with red light');
});

test('Night rig disables cleanly without duplicating nodes', () => {
  const car = carFixture(), rig = attachVehicleLights(car);
  const count = car.children.length;
  rig.setEnabled(true); rig.setEnabled(false);
  assert.equal(car.children.length, count);
  assert.ok(rig.headlights.every(light => light.intensity === 0));
  assert.ok(rig.tailLights.every(light => light.intensity === 0));
  assert.ok(rig.beams.every(beam => !beam.visible));
});

test('shader precompilation covers direct and composed High/Low Golden/Night variants and restores state', () => {
  const pipeline = Object.create(RenderingPipeline.prototype);
  const compiledVariants = [], lightingModes = [], precompileRatios = [];
  let directRenders = 0, composedRenders = 0;
  pipeline.scene = new THREE.Scene(); pipeline.camera = new THREE.PerspectiveCamera();
  pipeline.quality = 'High'; pipeline.mode = 'Golden Hour';
  pipeline.composer = { setPixelRatio(value) { precompileRatios.push(value); } };
  pipeline.renderer = {
    info: { programs: [{}, {}, {}] },
    setPixelRatio(value) { precompileRatios.push(value); },
    compile(scene, camera) {
      assert.equal(scene, pipeline.scene); assert.equal(camera, pipeline.camera);
      compiledVariants.push(`${pipeline.quality}:${pipeline.mode}`);
    },
    render(scene, camera) { assert.equal(scene, pipeline.scene); assert.equal(camera, pipeline.camera); directRenders++; },
    setRenderTarget(target) { assert.equal(target, null); },
  };
  pipeline.setQuality = quality => { pipeline.quality = quality; };
  pipeline.setMode = mode => { pipeline.mode = mode; };
  pipeline.render = () => { composedRenders++; };
  const stats = pipeline.precompile({ setLighting: mode => { lightingModes.push(mode); pipeline.setMode(mode); } });
  assert.deepEqual(compiledVariants, ['High:Golden Hour', 'High:Night', 'Low:Golden Hour', 'Low:Night']);
  assert.equal(directRenders, 4); assert.equal(composedRenders, 4);
  assert.deepEqual(lightingModes, ['Golden Hour', 'Night', 'Golden Hour', 'Night', 'Golden Hour']);
  assert.deepEqual(precompileRatios, Array(8).fill(0.25));
  assert.equal(pipeline.quality, 'High'); assert.equal(pipeline.mode, 'Golden Hour');
  assert.equal(stats.compiled, true); assert.equal(stats.programs, 3);
  assert.ok(Number.isFinite(stats.milliseconds) && stats.milliseconds >= 0);
});

test('resize updates the camera and CSM frustums through the supported API', () => {
  const pipeline = Object.create(RenderingPipeline.prototype);
  const calls = [];
  pipeline.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 6000);
  pipeline.csm = { updateFrustums() { calls.push('frustums'); } };
  pipeline.composer = { setSize(width, height) { calls.push(['composer', width, height]); } };
  pipeline.ao = { setSize(width, height) { calls.push(['ao', width, height]); } };
  pipeline.resize(1280, 720);
  assert.equal(pipeline.camera.aspect, 1280 / 720);
  assert.deepEqual(calls, ['frustums', ['composer', 1280, 720], ['ao', 1280, 720]]);
});

test('Low scales rendering cost and High restores every desktop feature', () => {
  const previousDpr = globalThis.devicePixelRatio; globalThis.devicePixelRatio = 2;
  try {
    const pipeline = Object.create(RenderingPipeline.prototype);
    pipeline.ao = { enabled: true }; pipeline.bloom = { enabled: true }; pipeline.smaa = { enabled: true };
    pipeline.composer = { renderTarget1: { samples: 4 }, renderTarget2: { samples: 4 }, setPixelRatio(value) { this.pixelRatio = value; } };
    pipeline.csm = { cascades: 3, shadowMapSize: 2048, lights: Array.from({ length: 3 }, () => new THREE.DirectionalLight()) };
    pipeline.renderer = { pixelRatio: 1.5, toneMapping: THREE.ACESFilmicToneMapping, setPixelRatio(value) { this.pixelRatio = value; } };
    pipeline.mode = 'Golden Hour'; pipeline.hdris = {};
    pipeline.setQuality('Low');
    const low = pipeline.getStats();
    assert.equal(low.ao.active, false); assert.equal(low.bloom, false);
    assert.equal(low.csm.activeCascades, 1); assert.equal(low.csm.shadowMapSize, 1024);
    assert.equal(low.msaaSamples, 0); assert.equal(low.smaa, true);
    assert.equal(pipeline.renderer.pixelRatio, 0.75); assert.equal(pipeline.composer.pixelRatio, 0.75);
    pipeline.setQuality('High');
    const high = pipeline.getStats();
    assert.equal(high.ao.active, true); assert.equal(high.bloom, true);
    assert.equal(high.csm.activeCascades, 3); assert.equal(high.csm.shadowMapSize, 2048);
    assert.equal(high.msaaSamples, 4); assert.equal(pipeline.renderer.pixelRatio, 1.5);
  } finally { if (previousDpr === undefined) delete globalThis.devicePixelRatio; else globalThis.devicePixelRatio = previousDpr; }
});
