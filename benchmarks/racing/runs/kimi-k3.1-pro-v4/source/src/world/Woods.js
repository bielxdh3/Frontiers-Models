import * as THREE from 'three';
import { mulberry32 } from '../core/math.js';
import { createRoadRibbon } from './Road.js';
import { createTreeGeometry, createGrassGeometry, TREE_SPECIES } from './Flora.js';

function matrixAt(position, yaw, scale, scaleY = scale) {
  return new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(scale, scaleY, scale));
}

export function buildWoods(world, materials) {
  const { track } = world, range = track.zoneRanges.Z4, length = range.end - range.start;
  const group = new THREE.Group(); group.name = 'Z4 Multi-strata coastal woods';
  const random = mulberry32(track.seed + 404), speciesAudits = [], distantMeshes = [];
  for (const side of [-1, 1]) {
    group.add(createRoadRibbon(track, sample => side * (sample.width / 2 + 0.12), sample => side * (sample.width / 2 + 2.5), materials.forestFloor,
      { yOffset: 0.015, filter: sample => sample.zone === 'Z4', name: 'Conforming pine-needle and dirt shoulder' }));
  }
  const perSpecies = 60, farPerSpecies = 24, treeCount = perSpecies * TREE_SPECIES.length, farTreeCount = farPerSpecies * TREE_SPECIES.length;
  const farRandom = mulberry32(track.seed + 444);
  for (let speciesIndex = 0; speciesIndex < TREE_SPECIES.length; speciesIndex++) {
    const species = TREE_SPECIES[speciesIndex], geometry = createTreeGeometry(species, materials, track.seed + speciesIndex * 71);
    const trunks = new THREE.InstancedMesh(geometry.trunk, materials.bark, perSpecies), leaves = new THREE.InstancedMesh(geometry.leaves, geometry.material, perSpecies);
    trunks.name = `${species} branching trunks`; leaves.name = `${species} radial alpha-cutout canopy`;
    for (let instance = 0; instance < perSpecies; instance++) {
      const i = instance * TREE_SPECIES.length + speciesIndex, s = range.start + 6 + i / treeCount * (length - 12), frame = track.frameAt(s), side = i % 2 ? 1 : -1;
      const radius = species === 'Coastal palm' ? 0.32 : 0.40, offset = side * (frame.width / 2 + 4.0 + Math.pow(random(), 1.35) * 14);
      const p = frame.position.clone().addScaledVector(frame.right, offset); p.y = world.terrain.sampleHeight(p.x, p.z);
      const scale = 0.72 + random() * 0.48, matrix = matrixAt(p, random() * Math.PI * 2, scale);
      trunks.setMatrixAt(instance, matrix); leaves.setMatrixAt(instance, matrix);
      world.obstacles?.push({ id: `woods-${speciesIndex}-${instance}`, position: p.clone(), baseY: p.y, radius: radius * scale, rigid: true });
    }
    trunks.castShadow = trunks.receiveShadow = true; leaves.castShadow = leaves.receiveShadow = true;
    trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true; group.add(trunks, leaves);

    const farGeometry = createTreeGeometry(species, materials, track.seed + speciesIndex * 71 + 500, 420);
    const farTrunks = new THREE.InstancedMesh(farGeometry.trunk, materials.bark, farPerSpecies);
    const farLeaves = new THREE.InstancedMesh(farGeometry.leaves, farGeometry.material, farPerSpecies), distantMatrices = [];
    farTrunks.name = `${species} deep woodland trunks`; farLeaves.name = `${species} deep woodland canopy`;
    for (let instance = 0; instance < farPerSpecies; instance++) {
      const i = instance * TREE_SPECIES.length + speciesIndex, s = range.start + 12 + i / farTreeCount * (length - 24);
      const frame = track.frameAt(s), side = i % 2 ? -1 : 1, offset = side * (frame.width / 2 + 20 + farRandom() * 10);
      const p = frame.position.clone().addScaledVector(frame.right, offset); p.y = world.terrain.sampleHeight(p.x, p.z);
      const scale = 0.85 + farRandom() * 0.35, matrix = matrixAt(p, farRandom() * Math.PI * 2, scale);
      distantMatrices.push(matrix.clone()); farTrunks.setMatrixAt(instance, matrix); farLeaves.setMatrixAt(instance, matrix);
      world.obstacles?.push({ id: `woods-far-${speciesIndex}-${instance}`, position: p.clone(), baseY: p.y, radius: (species === 'Coastal palm' ? 0.32 : 0.40) * scale, rigid: true });
    }
    farTrunks.castShadow = farTrunks.receiveShadow = farLeaves.castShadow = farLeaves.receiveShadow = true;
    farTrunks.instanceMatrix.needsUpdate = farLeaves.instanceMatrix.needsUpdate = true; group.add(farTrunks, farLeaves);
    distantMeshes.push({ mesh: farTrunks, matrices: distantMatrices }, { mesh: farLeaves, matrices: distantMatrices });
    speciesAudits.push({ name: species, instances: perSpecies + farPerSpecies, branched: geometry.branchCount >= 8, alphaCutout: geometry.leaves.userData.alphaCutout === true, radialNormals: geometry.leaves.userData.radialNormals === true });
  }

  const shrubCount = 560, shrubGeometry = createTreeGeometry('Olive', materials, track.seed + 900, 240);
  const shrubs = new THREE.InstancedMesh(shrubGeometry.leaves, materials.foliage, shrubCount); shrubs.name = 'Dense Mediterranean maquis shrub stratum';
  for (let i = 0; i < shrubCount; i++) {
    const spacing = length / shrubCount, s = range.start + (i + 0.5) * spacing + (random() - 0.5) * spacing * 0.6, frame = track.frameAt(s), side = i % 2 ? 1 : -1;
    const p = frame.position.clone().addScaledVector(frame.right, side * (frame.width / 2 + 3.1 + Math.pow(random(), 2.2) * 22)); p.y = world.terrain.sampleHeight(p.x, p.z);
    shrubs.setMatrixAt(i, matrixAt(p, random() * Math.PI * 2, 0.20 + random() * 0.22));
  }
  shrubs.castShadow = shrubs.receiveShadow = true; shrubs.instanceMatrix.needsUpdate = true; group.add(shrubs);

  const groundcoverCount = 1700, grasses = new THREE.InstancedMesh(createGrassGeometry(), materials.foliageFine, groundcoverCount); grasses.name = 'Coastal grasses and groundcover tufts';
  for (let i = 0; i < groundcoverCount; i++) {
    const spacing = length / groundcoverCount, s = range.start + (i + 0.5) * spacing + (random() - 0.5) * spacing * 0.7, frame = track.frameAt(s), side = i % 2 ? 1 : -1;
    const p = frame.position.clone().addScaledVector(frame.right, side * (frame.width / 2 + 1.8 + Math.pow(random(), 2.4) * 26)); p.y = world.terrain.sampleHeight(p.x, p.z);
    grasses.setMatrixAt(i, matrixAt(p, random() * Math.PI * 2, 0.70 + random() * 0.75, 0.34 + random() * 0.30));
  }
  grasses.receiveShadow = true; grasses.instanceMatrix.needsUpdate = true; group.add(grasses);

  const fenceCount = Math.floor(length / 6.5), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), materials.wood, fenceCount);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.12, 6.4), materials.wood, fenceCount);
  posts.name = 'Woodland fence posts'; rails.name = 'Woodland fence rails';
  for (let i = 0; i < fenceCount; i++) {
    const s = range.start + i * length / fenceCount, frame = track.frameAt(s), p = frame.position.clone().addScaledVector(frame.right, frame.width / 2 + 3.25);
    p.y = world.terrain.sampleHeight(p.x, p.z); posts.setMatrixAt(i, matrixAt(p.clone().add(new THREE.Vector3(0, 0.575, 0)), 0, 1));
    rails.setMatrixAt(i, matrixAt(p.clone().add(new THREE.Vector3(0, 0.83, 0)), Math.atan2(frame.tangent.x, frame.tangent.z), 1));
  }
  posts.castShadow = rails.castShadow = true; group.add(posts, rails);

  function getWoodsPose() {
    const s = range.start + length * 0.73, frame = track.frameAt(s), position = frame.position.clone().add(new THREE.Vector3(0, 2.0, 0));
    const target = track.frameAt(s + 42).position.clone().add(new THREE.Vector3(0, 1.0, 0)); return { position, target, fov: 62, s };
  }
  function setQuality(quality) {
    const high = quality === 'High';
    for (const { mesh, matrices } of distantMeshes) {
      const count = high ? matrices.length : Math.ceil(matrices.length / 2);
      mesh.count = count;
      for (let i = 0; i < count; i++) {
        const source = count === 1 ? 0 : Math.round(i * (matrices.length - 1) / (count - 1));
        mesh.setMatrixAt(i, matrices[source]);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  const audit = () => ({ species: speciesAudits, treeRows: 2, strata: { trees: treeCount + farTreeCount, shrubs: shrubCount, groundcover: groundcoverCount }, props: fenceCount * 2 });
  return { group, audit, getWoodsPose, setQuality };
}
