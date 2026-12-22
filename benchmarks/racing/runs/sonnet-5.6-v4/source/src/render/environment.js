// Builds the meshes for everything the placement pass put down: houses with a
// lighter far level, landmarks, street furniture near the camera, rock, cloth,
// vegetation and the night's lamp light. Grouped by map square for culling.
import * as THREE from 'three';
import { createArchMaterial } from './arch.js';
import { MeshBuilder } from './builder.js';
import { buildHouse } from './houses.js';
import { bakeLampMap } from './lampmap.js';
import { buildBridge, buildChurch, buildGantry, buildJetty, buildLighthouse, buildOverlook, buildPlaza, buildStreet } from './landmarks.js';
import { buildCloth, createBeacon, createClothMaterial, createStartLights } from './motion.js';
import { buildBanner, buildProp, buildReflector, buildString, buildWall } from './props.js';
import { buildCliffMesh, buildRocks, cliffBoulders, foamRocks } from './rockwork.js';
import { buildVegetation, createLeafMaterial } from './vegetation.js';
import { MAX_FOAM_ROCKS } from './water.js';

const CHUNK = 96;
// props big or bright enough to be seen across the bay stay in the landscape layer
const LANDSCAPE_PROPS = new Set([
  'tent', 'kiosk', 'parasol', 'cabin', 'boat', 'lifeguard', 'buoy', 'fountain', 'obelisk', 'pole', 'placeSign',
  'passage', 'lampIron', 'lampSea', 'flagPole', 'shrine'
]);

class Chunks {
  constructor(size) { this.size = size; this.cells = new Map(); }
  cell(x, z) {
    const i = Math.floor(x / this.size), j = Math.floor(z / this.size);
    const key = `${i},${j}`;
    let c = this.cells.get(key);
    if (!c) this.cells.set(key, (c = { key, x: (i + 0.5) * this.size, z: (j + 0.5) * this.size, mb: new MeshBuilder(), list: [] }));
    return c;
  }
}

/** Mesh from a builder; `centre` makes it relative to an LOD anchor. */
function toMesh(mb, material, name, centre = null) {
  const geometry = mb.build();
  if (!geometry) return null;
  const mesh = new THREE.Mesh(geometry, material);
  if (centre) mesh.position.set(-centre.x, 0, -centre.z);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = name;
  return mesh;
}

function lodFor(cell, near, far, distance) {
  const lod = new THREE.LOD();
  lod.position.set(cell.x, 0, cell.z);
  lod.addLevel(near ?? new THREE.Group(), 0);
  lod.addLevel(far ?? new THREE.Group(), distance, 0.03);
  return lod;
}

const keeperHouse = (at) => ({
  type: 'cottage', detail: 2, seed: 4242, x: at.x, y: at.y, z: at.z, rot: at.rot, floor: at.floor,
  w: 7, d: 5.5, floors: 1, storey: 3.1, wall: 'plaster', color: 0xf2ece0, trim: 0xe2d6bf, shutter: 0x2e5d7a, door: 0x2c4f6b,
  sign: 0, balcony: false, flowers: true, awningOn: false, roof: 'gableX', roofTiles: 'clay', chimney: true
});

export function buildEnvironment(world, scenery, { assets, atmosphere, night, ground, water, quality }) {
  const low = quality === 'low';
  const reach = low ? 0.65 : 1;
  const group = new THREE.Group();
  group.name = 'environment';
  const arch = createArchMaterial(assets, atmosphere, night);
  const materials = { wood: arch, leaf: createLeafMaterial(assets, atmosphere, night, { high: !low }) };
  const track = world.track;
  const anchors = []; // flower boxes under windows, filled by the houses

  // ------------------------------------------------------------ landscape layer
  const landscape = new Chunks(160);
  const into = (x, z) => landscape.cell(x, z).mb;
  const { church, plaza, lighthouse, gantry, bridge, overlook } = scenery;
  let lantern = null, lights = null;
  if (church) buildChurch(into(church.x, church.z), church);
  if (plaza) buildPlaza(into(plaza.x, plaza.z), world, plaza);
  if (lighthouse) {
    const mb = into(lighthouse.x, lighthouse.z);
    lantern = buildLighthouse(mb, lighthouse);
    buildHouse(mb, keeperHouse(lighthouse.house), anchors);
  }
  if (gantry) lights = createStartLights(buildGantry(into(gantry.x, gantry.z), gantry), atmosphere);
  if (bridge) {
    const mid = track.at(track.wrapS(bridge.s0 + bridge.length / 2));
    buildBridge(into(mid.x, mid.z), world, bridge);
  }
  if (overlook) buildOverlook(into(overlook.x, overlook.z), world, overlook);
  for (const s of scenery.streets) buildStreet(into(s.x, s.z), world, s);
  for (const j of scenery.jetties) buildJetty(into(j.x, j.z), world, j);
  const floor = (x, z) => world.terrain.height(x, z);
  for (const w of scenery.walls) buildWall(into(w.a[0], w.a[1]), w, floor);
  for (const b of scenery.banners) {
    const f = track.at(b.s);
    buildBanner(into(f.x, f.z), world, b);
  }

  // ------------------------------------------------------------ street furniture
  const furniture = new Chunks(CHUNK);
  for (const p of scenery.props) {
    const layer = LANDSCAPE_PROPS.has(p.type) ? landscape : furniture;
    buildProp(layer.cell(p.x, p.z).mb, p);
  }
  for (const r of scenery.reflectors) buildReflector(furniture.cell(r.x, r.z).mb, r);
  for (const line of scenery.strings) buildString(furniture.cell((line.a[0] + line.b[0]) / 2, (line.a[2] + line.b[2]) / 2).mb, line);
  for (const line of scenery.laundry) {
    const mb = furniture.cell(line.a[0], line.a[2]).mb;
    buildString(mb, { a: line.a, b: line.b, sag: 0.25, wire: true });
  }

  // ------------------------------------------------------------ houses
  const blocks = new Chunks(CHUNK);
  for (const b of scenery.buildings) blocks.cell(b.x, b.z).list.push(b);
  for (const cell of blocks.cells.values()) {
    const near = new MeshBuilder(), far = new MeshBuilder();
    for (const b of cell.list) {
      buildHouse(near, b, anchors);
      buildHouse(far, { ...b, detail: 0 }, null);
    }
    group.add(lodFor(cell, toMesh(near, arch, `houses_${cell.key}`, cell), toMesh(far, arch, `houses-far_${cell.key}`, cell), 175 * reach));
  }
  for (const cell of landscape.cells.values()) {
    const mesh = toMesh(cell.mb, arch, `landscape_${cell.key}`);
    if (mesh) group.add(mesh);
  }
  for (const cell of furniture.cells.values()) {
    const mesh = toMesh(cell.mb, arch, `furniture_${cell.key}`, cell);
    if (mesh) group.add(lodFor(cell, mesh, null, low ? 150 : 230));
  }

  // ------------------------------------------------------------ cloth and light
  const cloth = buildCloth(scenery.flags, scenery.laundry);
  if (cloth) {
    const mesh = new THREE.Mesh(cloth, createClothMaterial(assets, atmosphere, night));
    mesh.castShadow = true;
    mesh.name = 'cloth';
    group.add(mesh);
  }
  if (lights) group.add(...lights.lenses);
  const beacon = lantern ? createBeacon(lantern, night) : null;
  if (beacon) group.add(beacon);
  const lamps = bakeLampMap(scenery.lamps);
  night.lampMap.value = lamps.texture;
  night.lampRect.value.copy(lamps.rect);

  // ------------------------------------------------------------ rock and plants
  group.add(buildCliffMesh(world, scenery.cliffs, ground));
  group.add(buildRocks(world, [...scenery.rocks, ...cliffBoulders(world, scenery.cliffs)], ground, { low }));
  water.setRocks(foamRocks(world, scenery.rocks, MAX_FOAM_ROCKS));
  group.add(buildVegetation({ ...scenery, plants: [...scenery.plants, ...anchors] }, materials, { low }));

  return {
    group,
    materials: { arch, leaf: materials.leaf },
    lights,
    setMode(mode) {
      const dark = mode === 'night';
      night.lampStrength.value = dark ? 3.5 : 0;
      if (beacon) beacon.visible = dark;
    }
  };
}
