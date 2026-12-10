import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Track } from '../src/world/Track.js';
import { Terrain } from '../src/world/Terrain.js';
import { buildVillage } from '../src/world/Village.js';
import { validateWorld } from '../src/world/validateWorld.js';

const track = new Track(JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8')));
const materials = Object.fromEntries(['plaster', 'plasterWarm', 'stone', 'roof', 'wood', 'metal', 'bark', 'foliage', 'gravel'].map(name => [name, new THREE.MeshStandardMaterial({ name })]));
function fixture() {
  const world = { track, terrain: new Terrain(track, new THREE.MeshStandardMaterial()), obstacles: [], buildings: [], events: [] };
  return { world, village: buildVillage(world, materials) };
}

test('Z3 is a multi-depth inhabited village with a landmark and public space', () => {
  const { village, world } = fixture();
  const audit = village.audit();
  assert.ok(audit.units >= 60, `${audit.units} units`);
  assert.ok(audit.archetypes >= 5);
  assert.ok(audit.depthTiers >= 2);
  assert.ok(audit.alleys >= 2);
  assert.ok(audit.plazas >= 1);
  assert.equal(audit.landmark, 'Church and bell tower');
  assert.equal(world.buildings.length, audit.units);
  const report = validateWorld(world);
  assert.deepEqual(report.errors, []);
});

test('Z3 architecture has real recesses, framed doors, eaves and tailored detail', () => {
  const { village } = fixture();
  assert.ok(village.units.every(unit => unit.userData.recessedWindows > 0));
  assert.ok(village.units.every(unit => unit.userData.framedDoor));
  assert.ok(village.units.every(unit => unit.userData.roofOverhang >= 0.25));
  assert.ok(village.units.every(unit => ['balcony', 'awning', 'planter', 'chimney'].includes(unit.userData.feature)));
});

test('Z3 landmark is founded on a street-level terrace and its shot looks up to the tower', () => {
  const { village } = fixture();
  const church = village.units.find(unit => unit.children.some(child => child.isPointLight));
  assert.ok(church, 'landmark church with beacon exists');
  const frame = track.frameAt(church.userData.s);
  assert.ok(Math.abs(church.position.y - frame.position.y) <= 4,
    `church base ${church.position.y.toFixed(2)}m vs street ${frame.position.y.toFixed(2)}m`);
  const pose = village.getStreetPose();
  assert.ok(pose.target.y > pose.position.y + 1,
    `street camera ${pose.position.y.toFixed(2)}m aims down to ${pose.target.y.toFixed(2)}m`);
});

test('S5 street composition preserves the landmark without one facade dominating the frame', () => {
  const { village } = fixture(), church = village.units.find(unit => unit.children.some(child => child.isPointLight));
  const pose = village.getStreetPose(), camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true);
  const churchPoint = church.position.clone().add(new THREE.Vector3(0, 8, 0)).project(camera);
  assert.ok(Math.abs(churchPoint.x) < 0.65 && Math.abs(churchPoint.y) < 0.7, 'church leaves the central composition');
  let largestFacade = 0, dominantId = null;
  for (const unit of village.units) {
    if (unit === church) continue;
    const box = new THREE.Box3().setFromObject(unit), center = box.getCenter(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse);
    if (center.z > 0) continue;
    const points = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) points.push(new THREE.Vector3(x, y, z).project(camera));
    if (points.some(point => point.z > 1 || point.z < -1)) continue;
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const area = Math.max(0, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) / 4);
    if (area > largestFacade) { largestFacade = area; dominantId = unit.userData.id; }
  }
  assert.ok(largestFacade <= 0.40, `${dominantId} occupies ${(largestFacade * 100).toFixed(1)}% of the frame`);
});

test('Z3 buildings stand on grounded paved parcels instead of bare coastal terrain', () => {
  const { village, world } = fixture(), parcels = village.group.getObjectByName('Village grounded paved parcels');
  assert.ok(parcels?.isInstancedMesh, 'no instanced paved parcel geometry exists');
  assert.ok(parcels.count >= village.units.length, `only ${parcels.count} parcels for ${village.units.length} buildings`);
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  for (const unit of village.units) {
    let found = false;
    for (let i = 0; i < parcels.count; i++) {
      parcels.getMatrixAt(i, matrix); matrix.decompose(position, quaternion, scale);
      if (Math.hypot(position.x - unit.position.x, position.z - unit.position.z) > 0.1) continue;
      found = scale.x >= unit.userData.width + 2 && scale.z >= unit.userData.depth + 2 && Math.abs(position.y - world.terrain.sampleHeight(position.x, position.z)) <= 0.15;
      if (found) break;
    }
    assert.ok(found, `${unit.userData.id} lacks a grounded paved parcel covering its footprint`);
  }
});

test('S5 plaza has grounded readable furniture and public activity in the street composition', () => {
  const { village } = fixture(), activity = village.group.getObjectByName('Village plaza furniture and activity');
  assert.ok(activity?.isGroup, 'plaza furniture and activity are absent');
  const tables = [], umbrellas = [], benches = [], people = [];
  activity.traverse(object => {
    if (object.name === 'Cafe table top') tables.push(object);
    if (object.name === 'Plaza umbrella canopy') umbrellas.push(object);
    if (object.name === 'Plaza bench seat') benches.push(object);
    if (object.name === 'Plaza pedestrian') people.push(object);
  });
  assert.ok(tables.length >= 4 && umbrellas.length >= 3 && benches.length >= 3 && people.length >= 6,
    `tables=${tables.length}, umbrellas=${umbrellas.length}, benches=${benches.length}, people=${people.length}`);
  assert.ok(people.every(person => Math.abs(person.position.y) < 0.001), 'pedestrians do not stand on the plaza surface');
  const pose = village.getStreetPose(), camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true); activity.updateMatrixWorld(true);
  const visible = [...tables, ...umbrellas, ...people].filter(object => {
    const point = object.getWorldPosition(new THREE.Vector3()).project(camera);
    return point.z >= -1 && point.z <= 1 && Math.abs(point.x) <= 0.95 && Math.abs(point.y) <= 0.95;
  });
  assert.ok(visible.length >= 6, `only ${visible.length} activity anchors project inside the S5 frame`);
});

test('Z3 Night lighting uses real lamps and varied emissive windows', () => {
  const { village } = fixture();
  village.update(0, false);
  assert.ok(village.lampLights.every(light => light.intensity === 0));
  village.update(0, true);
  const audit = village.audit();
  assert.ok(audit.lamps >= 20);
  assert.ok(audit.litWindows >= 60);
  assert.ok(village.lampLights.every(light => light.intensity > 0));
  assert.ok(village.windowMaterials.some(material => material.emissiveIntensity > 0));
  assert.ok(new Set(village.windowMaterials.map(material => material.emissive.getHex())).size >= 3);
});

test('Z3 reproducible street and scale poses stay on the spline pipeline', () => {
  const { village } = fixture();
  for (const pose of [village.getStreetPose(), village.getScalePose()]) {
    assert.ok(pose.position.isVector3 && pose.target.isVector3);
    const near = track.nearest(pose.position.x, pose.position.z);
    assert.ok(near.distance < 30);
  }
});
