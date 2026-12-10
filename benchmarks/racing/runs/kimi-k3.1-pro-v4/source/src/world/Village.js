import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuilding, ARCHETYPES } from './BuildingFactory.js';
import { createRoadRibbon } from './Road.js';
import { mulberry32 } from '../core/math.js';

function mesh(parent, geometry, material, name, position) {
  const object = new THREE.Mesh(geometry, material); object.name = name; object.position.copy(position);
  object.castShadow = object.receiveShadow = true; parent.add(object); return object;
}
function bakeUnits(units, group) {
  const batches = new Map();
  for (const unit of units) {
    unit.updateMatrixWorld(true);
    unit.traverse(object => {
      if (!object.isMesh) return;
      const key = object.material.uuid;
      if (!batches.has(key)) batches.set(key, { material: object.material, geometries: [] });
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(object.matrixWorld); batches.get(key).geometries.push(geometry);
    });
  }
  for (const { material, geometries } of batches.values()) {
    const merged = mergeGeometries(geometries, false);
    const object = mesh(group, merged, material, `Village static batch · ${material.name || material.uuid}`, new THREE.Vector3());
    object.castShadow = !material.transparent;
    geometries.forEach(geometry => geometry.dispose());
  }
}

export function buildVillage(world, materials) {
  const { track } = world, range = track.zoneRanges.Z3, length = range.end - range.start;
  const group = new THREE.Group(); group.name = 'Z3 Multi-depth coastal village';
  const random = mulberry32(track.seed + 303), units = [], lampLights = [];
  const windowMaterials = [0xffb56b, 0xffd79a, 0xe99a58, 0xffc783].map(color => new THREE.MeshStandardMaterial({ color: 0x6d6254, emissive: color, emissiveIntensity: 0, roughness: 0.28, metalness: 0.08 }));
  const wallPalette = [0xf1dcc2, 0xdfb995, 0xe7cfa9, 0xc9d2c2, 0xe3c0b0, 0xd9d5c6].map((color, index) => {
    const material = (index % 2 ? materials.plasterWarm : materials.plaster).clone(); material.color.set(color); material.name = `Scanned Mediterranean plaster ${index}`; return material;
  });
  const plazaS = range.start + length * 0.52, churchS = plazaS + 10;
  const alleys = [range.start + length * 0.29, range.start + length * 0.73];
  let scaleUnit = null, church = null;

  function place(s, side, row = 0, archetype = 'casa', landmark = false) {
    const seed = units.length + Math.round(s) + row * 17;
    const frame = track.frameAt(s), width = landmark ? 20 : 13.0 + (seed % 4) * 1.25, depth = landmark ? 11 : 7.5 + (seed % 3) * 0.8;
    const rowGap = row ? 20 + (seed % 3) * 2 : 0;
    const offset = side * (frame.width / 2 + 4.0 + depth / 2 + rowGap);
    const position = frame.position.clone().addScaledVector(frame.right, offset);
    const near = track.nearest(position.x, position.z);
    if (near.distance < near.width / 2 + 3 + depth / 2) return null;
    position.y = world.terrain.sampleHeight(position.x, position.z);
    const facadeDirection = frame.right.clone().multiplyScalar(-side);
    const yaw = Math.atan2(facadeDirection.x, facadeDirection.z);
    const unit = createBuilding(materials, { width, depth, floors: landmark ? 2 : 2 + seed % 2, archetype, seed, wallMaterial: wallPalette[seed % wallPalette.length], lit: seed % 5 !== 0 }, windowMaterials);
    unit.position.copy(position); unit.rotation.y = yaw; unit.updateMatrixWorld(true);
    if (landmark) {
      const towerMat = wallPalette[(seed + 2) % wallPalette.length], towerX = -width * 0.30, towerY = 12.8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.1, 14.5, 4.1), towerMat); tower.position.set(towerX, 7.25, -1.4); tower.castShadow = true; unit.add(tower);
      for (const x of [-1.45, 1.45]) for (const z of [-1.45, 1.45]) {
        const column = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.45), materials.stone); column.position.set(towerX + x, towerY, -1.4 + z); unit.add(column);
      }
      const belfryDark = new THREE.MeshStandardMaterial({ color: 0x292c2b, roughness: 1 });
      for (const z of [-3.48, 0.68]) { const opening = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.08), belfryDark); opening.position.set(towerX, towerY, z); unit.add(opening); }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.25, 4.3, 4), materials.roof); spire.position.set(towerX, 15.9, -1.4); spire.rotation.y = Math.PI / 4; spire.castShadow = true; unit.add(spire);
      const beacon = new THREE.PointLight(0xffb46a, 0, 55, 2); beacon.position.set(towerX, 13.1, -1.4); unit.add(beacon); lampLights.push(beacon);
      unit.updateMatrixWorld(true);
    }
    const bounds = new THREE.Box3().setFromObject(unit).expandByScalar(-0.035);
    if (world.buildings.some(building => bounds.intersectsBox(building.bounds))) return null;
    const data = { id: `village-unit-${units.length}`, bounds, s, side, row, archetype, position: position.clone(), foundation: true };
    unit.userData = { ...unit.userData, ...data, position: position.clone() };
    units.push(unit); world.buildings.push(data);
    world.obstacles.push({ id: data.id, position: position.clone(), baseY: position.y, radius: depth / 2, foundation: true, rigid: true });
    if (!scaleUnit && side === 1 && row === 0) scaleUnit = unit;
    if (landmark) church = unit;
    return unit;
  }

  const frontCount = Math.ceil(length / 20.5);
  for (let i = 0; i < frontCount; i++) {
    const s = range.start + (i + 0.5) * length / frontCount;
    for (const side of [-1, 1]) {
      if (side === 1 && Math.abs(s - plazaS) < 17) continue;
      if (alleys.some(alley => Math.abs(s - alley) < 8)) continue;
      place(s, side, 0, ARCHETYPES[(i + (side > 0 ? 2 : 0)) % ARCHETYPES.length]);
    }
  }
  const backCount = 22;
  for (let i = 0; i < backCount; i++) {
    const s = range.start + 18 + (i + 0.5) * (length - 36) / backCount, side = i % 2 ? 1 : -1;
    place(s, side, 1, ARCHETYPES[(i + 3) % ARCHETYPES.length]);
  }
  for (let attempt = 0; attempt < 8 && !church; attempt++) place(churchS + attempt * 5, 1, 1, 'public', true);
  bakeUnits(units, group);

  const parcels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials.stone, units.length);
  parcels.name = 'Village grounded paved parcels';
  for (let i = 0; i < units.length; i++) {
    const unit = units[i], position = unit.position.clone(); position.y += 0.02;
    const matrix = new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, unit.rotation.y, 0)),
      new THREE.Vector3(unit.userData.width + 3, 0.12, unit.userData.depth + 4));
    parcels.setMatrixAt(i, matrix);
  }
  parcels.receiveShadow = true; parcels.instanceMatrix.needsUpdate = true; group.add(parcels);

  for (const side of [-1, 1]) {
    group.add(createRoadRibbon(track, sample => side * (sample.width / 2 + 0.12), sample => side * (sample.width / 2 + 2.5), materials.stone,
      { yOffset: 0.15, filter: sample => sample.zone === 'Z3', name: 'Continuous raised village sidewalk' }));
    group.add(createRoadRibbon(track, sample => side * (sample.width / 2 + 2.5), sample => side * (sample.width / 2 + 3.4), materials.gravel,
      { yOffset: 0.012, filter: sample => sample.zone === 'Z3', name: 'Village threshold gravel transition' }));
  }
  for (const alley of alleys) {
    const frame = track.frameAt(alley);
    for (const side of [-1, 1]) {
      const alleyMesh = createRoadRibbon(track, sample => side * (sample.width / 2 + 2.6), sample => side * (sample.width / 2 + 29), materials.gravel,
        { yOffset: 0.02, filter: sample => Math.abs(sample.s - alley) < 2.4, name: 'Non-playable visual side alley' });
      group.add(alleyMesh);
    }
  }

  const curbCount = Math.floor(length / 3.8) * 2;
  const curbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.28, 3.75), materials.stone, curbCount); curbs.name = 'Grounded village curb stones';
  for (let i = 0; i < curbCount; i++) {
    const side = i % 2 ? 1 : -1, s = range.start + Math.floor(i / 2) * length / Math.floor(length / 3.8), frame = track.frameAt(s);
    const p = frame.position.clone().addScaledVector(frame.right, side * (frame.width / 2 + 0.18)); p.y = world.terrain.sampleHeight(p.x, p.z) + 0.12;
    const matrix = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(frame.tangent.x, frame.tangent.z), 0)), new THREE.Vector3(1, 1, 1)); curbs.setMatrixAt(i, matrix);
  }
  curbs.castShadow = curbs.receiveShadow = true; group.add(curbs);

  const lampBulb = new THREE.MeshStandardMaterial({ color: 0xffd9a3, emissive: 0xffa94f, emissiveIntensity: 0.25 });
  const lampCount = Math.floor(length / 40);
  for (let i = 0; i < lampCount; i++) {
    const s = range.start + 18 + i * length / lampCount, frame = track.frameAt(s), side = i % 2 ? 1 : -1;
    const p = frame.position.clone().addScaledVector(frame.right, side * (frame.width / 2 + 2.9)); p.y = world.terrain.sampleHeight(p.x, p.z);
    mesh(group, new THREE.CylinderGeometry(0.065, 0.12, 4.8, 9), materials.metal, 'Village sodium lamp post', p.clone().add(new THREE.Vector3(0, 2.4, 0)));
    mesh(group, new THREE.SphereGeometry(0.18, 10, 8), lampBulb, 'Warm village lantern', p.clone().add(new THREE.Vector3(0, 4.65, 0)));
    const light = new THREE.PointLight(0xffa552, 0, 29, 2); light.position.copy(p).add(new THREE.Vector3(0, 4.45, 0)); group.add(light); lampLights.push(light);
  }
  const bollardCount = Math.floor(length / 13);
  const bollards = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.82, 8), materials.stone, bollardCount); bollards.name = 'Village sidewalk bollards';
  for (let i = 0; i < bollardCount; i++) {
    const s = range.start + i * length / bollardCount, frame = track.frameAt(s), side = i % 3 ? 1 : -1;
    const p = frame.position.clone().addScaledVector(frame.right, side * (frame.width / 2 + 2.25)); p.y = world.terrain.sampleHeight(p.x, p.z) + 0.41;
    bollards.setMatrixAt(i, new THREE.Matrix4().setPosition(p));
  }
  bollards.castShadow = true; group.add(bollards);

  const plazaFrame = track.frameAt(plazaS), plazaCenter = plazaFrame.position.clone().addScaledVector(plazaFrame.right, plazaFrame.width / 2 + 10);
  plazaCenter.y = world.terrain.sampleHeight(plazaCenter.x, plazaCenter.z);
  mesh(group, new THREE.CylinderGeometry(12, 12.4, 0.22, 40), materials.stone, 'Framed village plaza', plazaCenter.clone().add(new THREE.Vector3(0, 0.02, 0)));
  for (const angle of [0.4, 2.2, 3.8, 5.4]) {
    const p = plazaCenter.clone().add(new THREE.Vector3(Math.cos(angle) * 8.5, 0.55, Math.sin(angle) * 8.5));
    mesh(group, new THREE.BoxGeometry(2.5, 1.0, 2.5), materials.stone, 'Plaza planter', p);
    for (let leaf = 0; leaf < 7; leaf++) {
      const card = mesh(group, new THREE.PlaneGeometry(1.6, 2.1), materials.foliage, 'Plaza alpha-cutout shrub', p.clone().add(new THREE.Vector3((random() - 0.5) * 1.3, 1.1, (random() - 0.5) * 1.3))); card.rotation.y = random() * Math.PI;
    }
  }

  const activity = new THREE.Group(); activity.name = 'Village plaza furniture and activity';
  activity.position.copy(plazaCenter).add(new THREE.Vector3(0, 0.13, 0));
  activity.rotation.y = Math.atan2(plazaFrame.tangent.x, plazaFrame.tangent.z); group.add(activity);
  const canvasMaterials = [0xb55d42, 0xd4b16a, 0xe5d4b2].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide }));
  const clothingMaterials = [0x355e62, 0xb55d42, 0xd4b16a, 0x465d3b].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xc98f6b, roughness: 0.92 });
  const tableSpots = [[-5.8, -6.0], [-5.2, -1.8], [-4.7, 2.5], [-3.4, 6.4]];
  for (let index = 0; index < tableSpots.length; index++) {
    const [x, z] = tableSpots[index];
    mesh(activity, new THREE.CylinderGeometry(0.78, 0.78, 0.09, 16), materials.wood, 'Cafe table top', new THREE.Vector3(x, 0.76, z));
    mesh(activity, new THREE.CylinderGeometry(0.07, 0.11, 0.72, 8), materials.metal, 'Cafe table grounded pedestal', new THREE.Vector3(x, 0.36, z));
    for (const side of [-1, 1]) {
      mesh(activity, new THREE.BoxGeometry(0.52, 0.10, 0.50), materials.wood, 'Cafe chair seat', new THREE.Vector3(x, 0.46, z + side * 1.05));
      mesh(activity, new THREE.BoxGeometry(0.52, 0.65, 0.08), materials.wood, 'Cafe chair back', new THREE.Vector3(x, 0.78, z + side * 1.28));
      for (const leg of [-1, 1]) mesh(activity, new THREE.BoxGeometry(0.07, 0.42, 0.07), materials.wood, 'Cafe chair grounded leg', new THREE.Vector3(x + leg * 0.18, 0.21, z + side * 1.05));
    }
    if (index < 3) {
      mesh(activity, new THREE.CylinderGeometry(0.035, 0.045, 2.9, 8), materials.wood, 'Plaza umbrella grounded pole', new THREE.Vector3(x, 1.45, z));
      mesh(activity, new THREE.ConeGeometry(1.65, 0.48, 16), canvasMaterials[index], 'Plaza umbrella canopy', new THREE.Vector3(x, 2.72, z));
    }
  }
  for (const z of [-6, 0, 6]) {
    mesh(activity, new THREE.BoxGeometry(0.58, 0.12, 2.2), materials.wood, 'Plaza bench seat', new THREE.Vector3(5.8, 0.48, z));
    mesh(activity, new THREE.BoxGeometry(0.10, 0.65, 2.2), materials.wood, 'Plaza bench back', new THREE.Vector3(6.05, 0.82, z));
    for (const leg of [-0.75, 0.75]) mesh(activity, new THREE.BoxGeometry(0.12, 0.42, 0.12), materials.metal, 'Plaza bench grounded leg', new THREE.Vector3(5.8, 0.21, z + leg));
  }
  const peopleSpots = [[-7.2, -5.0], [-3.5, -3.0], [-7.0, -0.5], [-2.2, -1.0], [-6.5, 3.8], [-2.0, 4.0], [1.0, 5.0], [2.0, -4.5]];
  for (let index = 0; index < peopleSpots.length; index++) {
    const [x, z] = peopleSpots[index], person = new THREE.Group(); person.name = 'Plaza pedestrian'; person.position.set(x, 0, z); person.rotation.y = random() * Math.PI * 2; activity.add(person);
    const clothing = clothingMaterials[index % clothingMaterials.length];
    for (const side of [-1, 1]) {
      mesh(person, new THREE.CylinderGeometry(0.065, 0.075, 0.70, 7), clothing, 'Pedestrian grounded leg', new THREE.Vector3(side * 0.09, 0.35, 0));
      const arm = mesh(person, new THREE.CylinderGeometry(0.05, 0.055, 0.58, 7), clothing, 'Pedestrian arm', new THREE.Vector3(side * 0.25, 1.04, 0)); arm.rotation.z = side * 0.22;
    }
    mesh(person, new THREE.CylinderGeometry(0.18, 0.24, 0.64, 8), clothing, 'Pedestrian torso', new THREE.Vector3(0, 1.03, 0));
    mesh(person, new THREE.SphereGeometry(0.15, 10, 8), skinMaterial, 'Pedestrian head', new THREE.Vector3(0, 1.52, 0));
  }
  activity.userData.props = tableSpots.length * 6 + 6 + peopleSpots.length;

  function getStreetPose() {
    const s = church ? church.userData.s - 52 : range.start + length * 0.42, frame = track.frameAt(s);
    const position = frame.position.clone().add(new THREE.Vector3(0, 3.2, 0));
    const target = church ? church.position.clone().add(new THREE.Vector3(0, 7.5, 0)).addScaledVector(track.frameAt(church.userData.s).right, -15) : track.frameAt(s + 50).position.clone();
    return { position, target, fov: 61, s };
  }
  function getScalePose() {
    const unit = scaleUnit ?? units[0], frame = track.frameAt(unit.userData.s);
    const position = track.pointAt(unit.userData.s, unit.userData.side * (frame.width / 2 + 0.8)).position; position.y += 1.5;
    const target = unit.localToWorld(unit.userData.doorLocal.clone());
    return { position, target, fov: 53, s: unit.userData.s, unit };
  }
  const audit = () => ({
    units: units.length, archetypes: new Set(units.map(unit => unit.userData.archetype)).size,
    depthTiers: new Set(units.map(unit => unit.userData.row)).size, alleys: alleys.length, plazas: 1,
    landmark: church ? 'Church and bell tower' : null, lamps: lampLights.length,
    litWindows: units.reduce((sum, unit) => sum + unit.userData.recessedWindows, 0), props: lampCount + bollardCount + 8 + activity.userData.props,
  });
  return {
    group, units, audit, lampLights, windowMaterials, getStreetPose, getScalePose,
    update(time, night = false) {
      for (const light of lampLights) light.intensity = night ? (light === lampLights[lampLights.length - 1] ? 65 : 48) : 0;
      for (const material of windowMaterials) material.emissiveIntensity = night ? 2.8 : 0;
      lampBulb.emissiveIntensity = night ? 5.5 : 0.25;
    },
  };
}
