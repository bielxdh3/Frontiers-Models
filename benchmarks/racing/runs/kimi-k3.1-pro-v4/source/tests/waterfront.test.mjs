import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Track } from '../src/world/Track.js';
import { Terrain } from '../src/world/Terrain.js';
import { buildWaterfront } from '../src/world/Waterfront.js';

const data = JSON.parse(await readFile(new URL('../track.json', import.meta.url), 'utf8'));
const track = new Track(data);
const terrain = new Terrain(track, new THREE.MeshStandardMaterial());
const world = { track, terrain, obstacles: [], events: [] };
const materials = {
  sand: new THREE.MeshStandardMaterial(), rock: new THREE.MeshStandardMaterial(),
  stone: new THREE.MeshStandardMaterial(), metal: new THREE.MeshStandardMaterial(),
  paint: new THREE.MeshStandardMaterial(), wood: new THREE.MeshStandardMaterial(),
};

test('waterfront exposes animated depth water, shoreline foam, rock foam and wet sand', () => {
  const waterfront = buildWaterfront(world, materials);
  const audit = waterfront.audit();
  assert.equal(audit.depthShadedWater, true);
  assert.equal(audit.animatedWaves, true);
  assert.equal(audit.shorelineFoam, true);
  assert.equal(audit.rockFoam, true);
  assert.equal(audit.wetSand, true);
  assert.equal(audit.gantry, true);
  assert.ok(waterfront.group.getObjectByName('Depth-shaded coastal water'));
  assert.ok(waterfront.group.getObjectByName('Animated shoreline foam'));
  assert.ok(waterfront.group.getObjectByName('Darker wet sand shoreline'));
  const before = waterfront.water.material.uniforms.uTime.value;
  waterfront.update(2.5, false);
  assert.ok(waterfront.water.material.uniforms.uTime.value > before);
});

test('sea geometry stays seaward of the coastal shoreline instead of extending inland', () => {
  const waterfront = buildWaterfront(world, materials);
  waterfront.water.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(waterfront.water);
  assert.ok(bounds.min.z >= 480, `water reaches inland to z=${bounds.min.z.toFixed(1)}`);
  assert.ok(bounds.max.z >= 8000, 'water still reaches the distant horizon');
  assert.ok(bounds.min.x < -7000 && bounds.max.x > 7000, 'water retains its lateral horizon extent');
});

test('waterfront places at least 12 integrated non-flora props per 100 meters', () => {
  const waterfront = buildWaterfront(world, materials);
  const length = track.zoneRanges.Z1.end - track.zoneRanges.Z1.start;
  const audit = waterfront.audit();
  assert.ok(audit.props / length * 100 >= 12, `${audit.props} props over ${length}m`);
  assert.ok(audit.rigidObstacleViolations === 0);
});

test('wet sand and foam straddle the actual terrain waterline', () => {
  const waterfront = buildWaterfront(world, materials);
  const wet = waterfront.group.getObjectByName('Darker wet sand shoreline');
  wet.geometry.computeBoundingBox();
  assert.ok(wet.geometry.boundingBox.min.y < 0.35, 'wet band reaches below shallow water');
  assert.ok(wet.geometry.boundingBox.max.y > 0.35, 'wet band includes damp beach above water');
  const foam = waterfront.group.getObjectByName('Animated shoreline foam');
  const positions = foam.geometry.attributes.position;
  let grounded = 0;
  for (let i = 0; i < positions.count; i++) {
    const ground = terrain.sampleHeight(positions.getX(i), positions.getZ(i));
    if (Math.abs(ground - positions.getY(i)) < 0.65) grounded++;
  }
  assert.ok(grounded / positions.count > 0.75, `only ${grounded}/${positions.count} foam vertices meet the waterline`);
});

test('coastal rocks have smooth shared normals and enough geometry for close shots', () => {
  const waterfront = buildWaterfront(world, materials);
  const rock = waterfront.group.getObjectByName('Procedural coastal rock');
  assert.ok(rock.geometry.index, 'rock vertices are shared for smooth normals');
  assert.ok(rock.geometry.index.count / 3 >= 1000, 'rock silhouette is not faceted low-poly geometry');
});

test('waterfront frames the straight with grounded authored coastal palms', () => {
  const waterfront = buildWaterfront(world, materials);
  const palms = [];
  waterfront.group.traverse(object => { if (object.userData.species === 'Coastal palm') palms.push(object); });
  assert.ok(palms.length >= 8);
  for (const palm of palms) {
    assert.ok(palm.getObjectByName('Palm branching trunk'));
    assert.ok(palm.getObjectByName('Textured palm fronds'));
    assert.ok(Math.abs(palm.position.y - terrain.sampleHeight(palm.position.x, palm.position.z)) < 0.02);
  }
});

test('shoreline capture pose starts on the beach and looks at the foam contact', () => {
  const waterfront = buildWaterfront(world, materials);
  const pose = waterfront.getShorelinePose();
  const ground = terrain.sampleHeight(pose.position.x, pose.position.z);
  assert.ok(ground > 0.1, `camera ground is only ${ground}m above water`);
  assert.ok(pose.position.y - ground > 1 && pose.position.y - ground < 1.5);
  const targetGround = terrain.sampleHeight(pose.target.x, pose.target.z);
  assert.ok(Math.abs(targetGround) < 0.5, `target misses shallow shoreline: ${targetGround}m`);
});

test('waterfront rock and prop placement is deterministic', () => {
  const a = buildWaterfront(world, materials).audit();
  const b = buildWaterfront(world, materials).audit();
  assert.deepEqual(a, b);
});
