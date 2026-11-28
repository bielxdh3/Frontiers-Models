import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Track } from '../src/world/Track.js';
import { Terrain } from '../src/world/Terrain.js';
import { buildCliffside } from '../src/world/Cliffside.js';

const track = new Track(JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8')));
const materials = Object.fromEntries(['rock', 'stone', 'metal', 'gravel', 'shoulder', 'bark', 'foliage'].map(name => [name, new THREE.MeshStandardMaterial()]));
function fixture() {
  const world = { track, terrain: new Terrain(track, new THREE.MeshStandardMaterial()), obstacles: [], events: [] };
  return { world, cliffside: buildCliffside(world, materials) };
}

test('Z2 has a winding climb, triplanar rock and anchored guardrails', () => {
  const { cliffside } = fixture();
  const audit = cliffside.audit();
  assert.ok(audit.corners >= 3);
  assert.ok(audit.elevationGain >= 40);
  assert.equal(audit.triplanar, true);
  assert.ok(audit.guardrails >= 30);
  assert.ok(audit.props / (track.zoneRanges.Z2.end - track.zoneRanges.Z2.start) * 100 >= 12);
});

test('Z2 overlook pose looks from the mirante across the sea and lower switchback', () => {
  const { world, cliffside } = fixture();
  assert.equal(typeof cliffside.getOverlookPose, 'function');
  const pose = cliffside.getOverlookPose(), frame = track.frameAt(pose.s);
  const lateral = pose.position.clone().sub(frame.position).dot(frame.right);
  assert.equal(pose.s, cliffside.overlookS);
  assert.ok(lateral < -frame.width / 2, 'camera is on the sea-side overlook');
  assert.ok(pose.position.y - world.terrain.sampleHeight(pose.position.x, pose.position.z) > 1.5);
  assert.ok(pose.target.y < pose.position.y - 8, 'vista looks down to the coast below');
  assert.ok(pose.target.clone().sub(pose.position).dot(frame.right) < -20, 'vista looks seaward');
});

test('Z2 overlook parapet forms a tangential wall instead of radial bollards', () => {
  const { cliffside } = fixture(), overlook = cliffside.group.getObjectByName('Cliffside mirante overlook');
  const center = overlook.children[0].position;
  for (const block of overlook.children.filter(child => child.geometry?.type === 'BoxGeometry')) {
    const radial = block.position.clone().sub(center).setY(0).normalize();
    const alongWall = new THREE.Vector3(1, 0, 0).applyQuaternion(block.quaternion);
    assert.ok(Math.abs(alongWall.dot(radial)) < 0.05, 'parapet width points into the overlook instead of along its arc');
  }
});

test('Z2 overlook camera keeps the coastal vista clear of foreground masonry', () => {
  const { cliffside } = fixture(), pose = cliffside.getOverlookPose(), overlook = cliffside.group.getObjectByName('Cliffside mirante overlook');
  const camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true); overlook.updateMatrixWorld(true);
  const occluded = [];
  for (const y of [-0.45, -0.25, 0, 0.25]) for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), camera);
    if (ray.intersectObject(overlook, true)[0]) occluded.push([x, y]);
  }
  assert.deepEqual(occluded, [], 'foreground platform or parapet blocks the reviewed view');
});

test('Z2 cliff cladding shares smooth seams instead of random disconnected peaks', () => {
  const { cliffside } = fixture(), geometry = cliffside.group.getObjectByName('Triplanar vertical cliff cladding').geometry;
  const positions = geometry.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), previous = new THREE.Vector3();
  let maxTopStep = 0, hasPrevious = false;
  for (let segment = 0; segment < positions.count / 6; segment++) {
    for (let level = 0; level < 3; level++) {
      a.fromBufferAttribute(positions, segment * 6 + 3 + level); b.fromBufferAttribute(positions, segment * 6 + 6 + level);
      if (segment < positions.count / 6 - 1) assert.ok(a.distanceTo(b) < 0.0001, `open level-${level} seam at segment ${segment}: ${a.distanceTo(b).toFixed(3)}m`);
    }
    a.fromBufferAttribute(positions, segment * 6 + 2);
    if (hasPrevious) maxTopStep = Math.max(maxTopStep, a.distanceTo(previous));
    previous.copy(a); hasPrevious = true;
  }
  assert.ok(maxTopStep <= 4.8, `cliff skyline changes by ${maxTopStep.toFixed(2)}m within one 4m section`);
});

test('Z2 cliff cladding uses every vertex and produces finite lighting normals', () => {
  const { cliffside } = fixture(), geometry = cliffside.group.getObjectByName('Triplanar vertical cliff cladding').geometry;
  const indices = geometry.index.array, positions = geometry.attributes.position, normals = geometry.attributes.normal;
  assert.equal(new Set(indices).size, positions.count, 'alternate frame vertices are abandoned by the triangle indices');
  assert.ok(Math.max(...indices) < positions.count, 'triangle indices exceed the position attribute');
  for (let i = 0; i < normals.count; i++) {
    const length = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
    assert.ok(Number.isFinite(length) && length > 0.999, `vertex ${i} has invalid lighting normal length ${length}`);
  }
});

test('Z2 overlook keeps the lower switchback inside the reviewed central composition', () => {
  const { cliffside } = fixture(), pose = cliffside.getOverlookPose();
  const lower = track.frameAt(Math.max(track.zoneRanges.Z2.start + 20, pose.s - 125)).position;
  const camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true);
  const projected = lower.clone().project(camera);
  assert.ok(Math.abs(projected.x) <= 0.35 && Math.abs(projected.y) <= 0.70,
    `lower switchback is outside the central third at ${projected.x.toFixed(2)}, ${projected.y.toFixed(2)}`);
});

test('S4 overlook has an unobstructed line of sight to the lower switchback road', () => {
  const { world, cliffside } = fixture(), pose = cliffside.getOverlookPose();
  const lower = track.frameAt(Math.max(track.zoneRanges.Z2.start + 20, pose.s - 125)).position.clone().add(new THREE.Vector3(0, 0.35, 0));
  const direction = lower.clone().sub(pose.position), distance = direction.length(), ray = new THREE.Raycaster(pose.position, direction.normalize(), 0, distance + 1);
  world.terrain.mesh.updateMatrixWorld(true); cliffside.group.updateMatrixWorld(true);
  const hit = ray.intersectObjects([world.terrain.mesh, cliffside.group], true)[0];
  assert.ok(!hit || hit.distance >= distance - 1.0,
    `lower switchback is occluded by ${hit?.object.name || 'unknown geometry'} ${(distance - (hit?.distance ?? distance)).toFixed(2)}m before the road`);
});

test('S4 has grounded coastal scrub on the sea-side foreground as well as the cliff', () => {
  const { world, cliffside } = fixture(), scrub = cliffside.group.getObjectByName('Grounded coastal maquis scrub');
  assert.ok(scrub?.isInstancedMesh, 'coastal scrub geometry is absent');
  assert.ok(scrub.count >= 400, `only ${scrub.count} coastal scrub instances`);
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
  let overlookSeaSide = 0, deepForeground = 0;
  for (let i = 0; i < scrub.count; i++) {
    scrub.getMatrixAt(i, matrix); position.setFromMatrixPosition(matrix);
    const near = track.nearest(position.x, position.z);
    assert.ok(near.distance - near.width / 2 >= 2.5, `scrub ${i} encroaches on the road`);
    assert.ok(Math.abs(position.y - world.terrain.sampleHeight(position.x, position.z)) <= 0.01, `scrub ${i} is not grounded`);
    if (Math.abs(near.s - cliffside.overlookS) <= 130 && near.lateral < -near.width / 2) {
      overlookSeaSide++;
      if (near.lateral < -(near.width / 2 + 25)) deepForeground++;
    }
  }
  assert.ok(overlookSeaSide >= 45, `only ${overlookSeaSide} scrub instances populate the reviewed sea-side foreground`);
  assert.ok(deepForeground >= 80, `only ${deepForeground} scrub instances cover the broad foreground beyond the immediate verge`);
});

test('Z2 rigid rocks respect the three meter exclusion and deterministic seed', () => {
  const a = fixture(), b = fixture();
  assert.deepEqual(a.cliffside.audit(), b.cliffside.audit());
  for (const obstacle of a.world.obstacles) {
    const near = track.nearest(obstacle.position.x, obstacle.position.z);
    assert.ok(near.distance >= near.width / 2 + 3 + obstacle.radius, obstacle.id);
    assert.ok(Math.abs(obstacle.baseY - a.world.terrain.sampleHeight(obstacle.position.x, obstacle.position.z)) <= 0.3);
  }
});
