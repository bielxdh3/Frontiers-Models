import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Track } from '../src/world/Track.js';
import { Terrain } from '../src/world/Terrain.js';
import { buildWoods } from '../src/world/Woods.js';
import { buildBridge, getBridgeSpan } from '../src/world/Bridge.js';
import { createTreeGeometry, TREE_SPECIES } from '../src/world/Flora.js';
import { validateWorld } from '../src/world/validateWorld.js';

const track = new Track(JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8')));
const materials = Object.fromEntries(['bark', 'foliage', 'foliageFine', 'forestFloor', 'gravel', 'rock', 'stone', 'metal', 'wood'].map(name => [name, new THREE.MeshStandardMaterial({ name })]));
function fixture() {
  const world = { track, terrain: new Terrain(track, new THREE.MeshStandardMaterial()), obstacles: [], buildings: [], events: [] };
  return { world, woods: buildWoods(world, materials), bridge: buildBridge(world, materials) };
}

test('Z4 has four branched alpha-cutout species and three organic flora strata', () => {
  const { woods } = fixture(), audit = woods.audit();
  assert.ok(audit.species.length >= 4);
  assert.deepEqual(new Set(audit.species.map(species => species.name)), new Set(['Stone pine', 'Olive', 'Cypress', 'Coastal palm']));
  for (const species of audit.species) {
    assert.ok(species.instances >= 12);
    assert.equal(species.branched, true);
    assert.equal(species.alphaCutout, true);
    assert.equal(species.radialNormals, true);
  }
  assert.ok(audit.strata.trees >= 80);
  assert.ok(audit.strata.shrubs >= 160);
  assert.ok(audit.strata.groundcover >= 400);
  assert.ok(audit.props / (track.zoneRanges.Z4.end - track.zoneRanges.Z4.start) * 100 >= 12);
});

test('Z4 canopies use many small botanical cards instead of oversized leaf discs', () => {
  for (const species of TREE_SPECIES.filter(name => name !== 'Coastal palm')) {
    const geometry = createTreeGeometry(species, materials, 720).leaves;
    const positions = geometry.attributes.position, cardCount = positions.count / 4;
    assert.ok(cardCount >= 180, `${species} has only ${cardCount} canopy cards`);
    let largestEdge = 0;
    for (let card = 0; card < cardCount; card++) {
      const corners = [0, 1, 2, 3].map(corner => new THREE.Vector3().fromBufferAttribute(positions, card * 4 + corner));
      for (let edge = 0; edge < 4; edge++) largestEdge = Math.max(largestEdge, corners[edge].distanceTo(corners[(edge + 1) % 4]));
    }
    assert.ok(largestEdge <= 1.45, `${species} leaf card edge is ${largestEdge.toFixed(2)}m`);
  }
});

test('Z4 leaf cards provide overlapping canopy coverage rather than transparent branch skeletons', () => {
  for (const species of TREE_SPECIES.filter(name => name !== 'Coastal palm')) {
    const geometry = createTreeGeometry(species, materials, 720).leaves, positions = geometry.attributes.position, cardCount = positions.count / 4;
    assert.ok(cardCount >= 650, `${species} has only ${cardCount} canopy cards`);
    let cardArea = 0, radius = 0;
    for (let card = 0; card < cardCount; card++) {
      const corners = [0, 1, 2, 3].map(corner => new THREE.Vector3().fromBufferAttribute(positions, card * 4 + corner));
      cardArea += corners[0].distanceTo(corners[1]) * corners[1].distanceTo(corners[2]);
      radius = Math.max(radius, Math.hypot(corners[0].x, corners[0].z));
    }
    const coverage = cardArea / (Math.PI * radius * radius);
    assert.ok(coverage >= 3.0, `${species} canopy card-area ratio is only ${coverage.toFixed(2)}`);
  }
});

test('Z4 tree cards use complete foliage atlas clusters instead of magnified single leaves', () => {
  for (const species of TREE_SPECIES.filter(name => name !== 'Coastal palm')) {
    const geometry = createTreeGeometry(species, materials, 720).leaves, uv = geometry.attributes.uv;
    for (let card = 0; card < uv.count / 4; card += 17) {
      const us = [], vs = [];
      for (let corner = 0; corner < 4; corner++) { us.push(uv.getX(card * 4 + corner)); vs.push(uv.getY(card * 4 + corner)); }
      assert.ok(Math.max(...us) - Math.min(...us) >= 0.95 && Math.max(...vs) - Math.min(...vs) >= 0.95,
        `${species} card ${card} crops one atlas leaf instead of a cluster`);
    }
  }
});

test('Z4 shrub and groundcover strata form continuous near-verge cover', () => {
  const { woods } = fixture(), audit = woods.audit();
  assert.ok(audit.strata.shrubs >= 520, `only ${audit.strata.shrubs} shrubs`);
  assert.ok(audit.strata.groundcover >= 1500, `only ${audit.strata.groundcover} groundcover tufts`);
});

test('Z4 shrub and groundcover strata are concentrated along the visible verge', () => {
  const { woods } = fixture();
  for (const [name, minimumFraction] of [['Dense Mediterranean maquis shrub stratum', 0.55], ['Coastal grasses and groundcover tufts', 0.60]]) {
    const mesh = woods.group.getObjectByName(name), matrix = new THREE.Matrix4(), position = new THREE.Vector3();
    let nearVerge = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix); position.setFromMatrixPosition(matrix);
      const near = track.nearest(position.x, position.z);
      if (near.distance - near.width / 2 <= 12) nearVerge++;
    }
    assert.ok(nearVerge / mesh.count >= minimumFraction, `${name}: only ${nearVerge}/${mesh.count} instances near the verge`);
  }
});

test('Z4 terrain triangles use forest floor rather than the global coastal sand', () => {
  const sand = new THREE.MeshStandardMaterial({ name: 'sand' }), forest = new THREE.MeshStandardMaterial({ name: 'forest' });
  const terrain = new Terrain(track, sand, forest), geometry = terrain.geometry, positions = geometry.attributes.position, indices = geometry.index;
  assert.deepEqual(terrain.mesh.material, [sand, forest]);
  let forestTriangles = 0, forestCovered = 0, otherCovered = 0;
  for (let triangle = 0; triangle < indices.count / 3; triangle += 11) {
    const group = geometry.groups.find(candidate => triangle * 3 >= candidate.start && triangle * 3 < candidate.start + candidate.count);
    const centroid = new THREE.Vector3();
    for (let corner = 0; corner < 3; corner++) centroid.add(new THREE.Vector3().fromBufferAttribute(positions, indices.getX(triangle * 3 + corner)));
    centroid.multiplyScalar(1 / 3);
    if (track.nearest(centroid.x, centroid.z).zone === 'Z4') { forestTriangles++; if (group?.materialIndex === 1) forestCovered++; }
    else if (group?.materialIndex === 1) otherCovered++;
  }
  assert.ok(forestTriangles > 100, `only ${forestTriangles} sampled Z4 terrain triangles`);
  assert.equal(forestCovered, forestTriangles, 'Z4 retains sandy terrain triangles');
  assert.equal(otherCovered, 0, 'forest material leaks into another zone');
});

test('Z2 and Z3 terrain triangles do not retain the coastal sand material', () => {
  const sand = new THREE.MeshStandardMaterial({ name: 'sand' }), forest = new THREE.MeshStandardMaterial({ name: 'forest' });
  const scrub = new THREE.MeshStandardMaterial({ name: 'scrub' }), village = new THREE.MeshStandardMaterial({ name: 'village' });
  const terrain = new Terrain(track, sand, forest, { Z2: scrub, Z3: village }), geometry = terrain.geometry;
  const positions = geometry.attributes.position, indices = geometry.index, expected = { Z1: 0, Z2: 2, Z3: 3, Z4: 1 }, covered = { Z1: 0, Z2: 0, Z3: 0, Z4: 0 }, total = { Z1: 0, Z2: 0, Z3: 0, Z4: 0 };
  for (let triangle = 0; triangle < indices.count / 3; triangle += 11) {
    const group = geometry.groups.find(candidate => triangle * 3 >= candidate.start && triangle * 3 < candidate.start + candidate.count), centroid = new THREE.Vector3();
    for (let corner = 0; corner < 3; corner++) centroid.add(new THREE.Vector3().fromBufferAttribute(positions, indices.getX(triangle * 3 + corner)));
    centroid.multiplyScalar(1 / 3);
    const zone = track.nearest(centroid.x, centroid.z).zone; total[zone]++;
    if (group?.materialIndex === expected[zone]) covered[zone]++;
  }
  for (const zone of ['Z2', 'Z3', 'Z4']) {
    assert.ok(total[zone] > 50, `only ${total[zone]} sampled ${zone} triangles`);
    assert.equal(covered[zone], total[zone], `${zone} has ${total[zone] - covered[zone]} triangles with the wrong ground material`);
  }
});

test('Z4 trees form a dense near-verge canopy rather than a sparse plantation', () => {
  const { woods } = fixture(), audit = woods.audit();
  assert.ok(audit.strata.trees >= 180, `only ${audit.strata.trees} trees along the zone`);
  let trees = 0, nearVerge = 0;
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
  for (const mesh of woods.group.children.filter(child => child.isInstancedMesh && /branching trunks/.test(child.name))) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix); position.setFromMatrixPosition(matrix);
      const near = track.nearest(position.x, position.z); trees++;
      if (near.distance - near.width / 2 <= 12) nearVerge++;
    }
  }
  assert.ok(trees >= 220, `only ${trees} near-row trees form the primary canopy`);
  assert.ok(nearVerge / trees >= 0.60, `only ${nearVerge}/${trees} trees are close enough to overlap the visible verge`);
});

test('S6 has a distinct grounded far tree row behind the near-verge canopy', () => {
  const { world, woods } = fixture(), rows = woods.group.children.filter(child => child.isInstancedMesh && /deep woodland trunks/.test(child.name));
  assert.ok(rows.length >= 4, 'no species-specific far tree row exists');
  const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
  let trees = 0;
  for (const mesh of rows) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix); position.setFromMatrixPosition(matrix); trees++;
    const near = track.nearest(position.x, position.z);
    const edge = near.distance - near.width / 2;
    assert.ok(edge >= 18 && edge <= 30, `far-row tree ${trees} sits in a disconnected depth band at ${edge.toFixed(2)}m`);
    assert.ok(Math.abs(position.y - world.terrain.sampleHeight(position.x, position.z)) <= 0.01, `far-row tree ${trees} is not grounded`);
  }
  assert.ok(trees >= 80, `only ${trees} far-row trees`);
  assert.ok(woods.audit().strata.trees >= 320, `only ${woods.audit().strata.trees} trees across both rows`);
  assert.equal(woods.audit().treeRows, 2);
});

test('Low thins only distant woodland while retaining full-zone silhouettes and near density', () => {
  const { woods } = fixture();
  const distant = woods.group.children.filter(child => child.isInstancedMesh && /deep woodland/.test(child.name));
  const near = woods.group.children.filter(child => child.isInstancedMesh && /radial alpha-cutout canopy/.test(child.name));
  const highCounts = distant.map(mesh => mesh.count), nearCounts = near.map(mesh => mesh.count);
  const matrix = new THREE.Matrix4(), highLast = distant.map(mesh => { mesh.getMatrixAt(mesh.count - 1, matrix); return matrix.elements.slice(12, 14); });
  woods.setQuality('Low');
  distant.forEach((mesh, index) => {
    assert.ok(mesh.count > 0 && mesh.count < highCounts[index]);
    mesh.getMatrixAt(mesh.count - 1, matrix); const lowLast = matrix.elements.slice(12, 14);
    assert.ok(Math.hypot(lowLast[0] - highLast[index][0], lowLast[1] - highLast[index][1]) < 45, 'Low must not remove the distant row from the end of the zone');
  });
  near.forEach((mesh, index) => assert.equal(mesh.count, nearCounts[index], 'near-track canopy density must not change'));
  woods.setQuality('High');
  distant.forEach((mesh, index) => assert.equal(mesh.count, highCounts[index]));
});

test('S6 groundcover stays below knee height without reducing its density', () => {
  const { world, woods } = fixture(), grasses = woods.group.getObjectByName('Coastal grasses and groundcover tufts');
  grasses.geometry.computeBoundingBox();
  const top = grasses.geometry.boundingBox.max.y, matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  assert.ok(grasses.count >= 1500);
  for (let i = 0; i < grasses.count; i++) {
    grasses.getMatrixAt(i, matrix); matrix.decompose(position, quaternion, scale);
    const ground = world.terrain.sampleHeight(position.x, position.z), height = top * scale.y + position.y - ground;
    assert.ok(height <= 0.65, `groundcover ${i} is ${height.toFixed(2)}m high`);
  }
});

test('Z4 trees are grounded outside the rigid exclusion and world remains valid', () => {
  const { world } = fixture();
  for (const obstacle of world.obstacles) {
    const near = track.nearest(obstacle.position.x, obstacle.position.z);
    assert.ok(near.distance >= near.width / 2 + 3 + obstacle.radius, obstacle.id);
    assert.ok(Math.abs(obstacle.baseY - world.terrain.sampleHeight(obstacle.position.x, obstacle.position.z)) <= 0.3);
  }
  assert.deepEqual(validateWorld(world).errors, []);
});

test('bridge follows the road over a real terrain opening with grounded anchors and piers', () => {
  const { world, bridge } = fixture(), span = getBridgeSpan(track), audit = bridge.audit();
  assert.ok(audit.piers >= 4);
  assert.equal(audit.anchored, true);
  assert.ok(audit.maxDeckGap <= 0.02);
  const center = track.frameAt(span.center), road = center.position.y;
  const ground = world.terrain.sampleHeight(center.position.x, center.position.z);
  assert.ok(road - ground >= 8, `ravine is only ${road - ground}m deep`);
  assert.ok(bridge.getBridgePose().position.isVector3);
});

test('S7 ravine uses triplanar rock lining and restrained Golden Hour bounce', () => {
  const { world, bridge } = fixture(), lining = bridge.group.getObjectByName('Triplanar ravine rock lining');
  assert.ok(lining?.isMesh, 'ravine walls still expose stretched forest-floor terrain');
  assert.equal(lining.material.userData.triplanar, true);
  bridge.update(0, false);
  const fill = bridge.group.children.filter(child => child.name === 'Golden Hour ravine bounce fill');
  assert.ok(fill.reduce((sum, light) => sum + light.intensity, 0) <= 150, 'ravine bounce overwhelms the stone with orange light');
  const scene = new THREE.Scene(); scene.add(world.terrain.mesh, bridge.group); scene.updateMatrixWorld(true);
  const pose = bridge.getBridgePose(), camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true);
  for (const x of [-0.82, 0.82]) for (const y of [0, -0.5]) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), camera);
    const hit = ray.intersectObjects(scene.children, true)[0];
    assert.equal(hit?.object.name, 'Triplanar ravine rock lining', `side ray ${x},${y} exposes ${hit?.object.name ?? 'sky'}`);
  }
});

test('S7 bridge camera clears the near ridge and frames the structure rather than foliage', () => {
  const { world, woods, bridge } = fixture(), scene = new THREE.Scene();
  scene.add(world.terrain.mesh, bridge.group, woods.group); scene.updateMatrixWorld(true);
  const pose = bridge.getBridgePose(), clearance = pose.position.y - world.terrain.sampleHeight(pose.position.x, pose.position.z);
  const camera = new THREE.PerspectiveCamera(pose.fov, 16 / 9, 0.1, 6000);
  camera.position.copy(pose.position); camera.lookAt(pose.target); camera.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  let pierHits = 0, deckHits = 0, centerHit;
  for (const y of [-0.45, -0.2, 0, 0.2, 0.45]) for (const x of [-0.55, -0.25, 0, 0.25, 0.55]) {
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    const hit = ray.intersectObjects(scene.children, true)[0];
    if (x === 0 && y === 0) centerHit = hit;
    if (/pier/i.test(hit?.object.name ?? '')) pierHits++;
    if (/bridge|deck|parapet/i.test(hit?.object.name ?? '')) deckHits++;
  }
  assert.ok(clearance >= 10, `camera is only ${clearance.toFixed(2)}m above its terrain`);
  assert.ok(centerHit && /bridge|deck/i.test(centerHit.object.name), `center ray hits ${centerHit?.object.name ?? 'sky'} at ${centerHit?.distance.toFixed(2) ?? 'infinity'}m`);
  assert.ok(pierHits >= 4, `only ${pierHits} sampled rays reveal the supporting piers`);
  assert.ok(deckHits >= 3, `only ${deckHits} sampled rays reveal the bridge deck`);
});
