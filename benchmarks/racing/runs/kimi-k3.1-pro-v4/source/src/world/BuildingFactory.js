import * as THREE from 'three';

export const ARCHETYPES = ['casa', 'shop', 'loggia', 'tower-house', 'public', 'courtyard'];

function add(parent, geometry, material, name, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material); mesh.name = name;
  mesh.position.set(...position); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function box(parent, size, position, material, name) { return add(parent, new THREE.BoxGeometry(...size), material, name, position); }

function roof(parent, width, depth, y, rise, material, timber) {
  const overhang = 0.42, half = depth / 2 + overhang, slope = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    const slab = box(parent, [width + overhang * 2, 0.16, Math.hypot(half, rise)], [0, y + rise / 2, side * half / 2], material, 'Terracotta roof with overhanging eaves');
    slab.rotation.x = side * slope;
    for (let x = -width / 2; x <= width / 2; x += 0.65) {
      const tile = add(parent, new THREE.CylinderGeometry(0.055, 0.055, Math.hypot(half, rise), 6), material, 'Rounded terracotta tile channel', [x, y + rise / 2 + 0.10, side * half / 2]);
      tile.rotation.x = Math.PI / 2 + side * slope;
    }
    box(parent, [width + 0.65, 0.16, 0.16], [0, y - 0.02, side * (depth / 2 + 0.28)], timber, 'Exposed eave beam');
  }
  const ridge = add(parent, new THREE.CylinderGeometry(0.13, 0.13, width + 0.9, 8), material, 'Terracotta ridge cap', [0, y + rise + 0.08, 0]); ridge.rotation.z = Math.PI / 2;
  return overhang;
}

function framedWindow(parent, x, y, z, width, height, materials, shutters = true) {
  box(parent, [width + 0.26, height + 0.25, 0.13], [x, y, z], materials.stone, 'Window stone reveal');
  box(parent, [width, height, 0.055], [x, y, z + 0.075], materials.window, 'Recessed glazed window');
  for (const side of [-1, 1]) {
    box(parent, [0.065, height, 0.07], [x + side * (width / 2 - 0.03), y, z + 0.12], materials.frame, 'Window jamb');
    box(parent, [width, 0.065, 0.07], [x, y + side * (height / 2 - 0.03), z + 0.12], materials.frame, 'Window cross frame');
    if (shutters) {
      const shutter = box(parent, [width * 0.40, height * 0.96, 0.065], [x + side * width * 0.77, y, z + 0.11], materials.shutter, 'Painted timber shutter');
      shutter.rotation.y = side * 0.16;
      for (let slat = -3; slat <= 3; slat++) box(parent, [width * 0.34, 0.025, 0.025], [x + side * width * 0.77, y + slat * height / 8, z + 0.155], materials.frame, 'Shutter louver');
    }
  }
  box(parent, [0.045, height, 0.07], [x, y, z + 0.125], materials.frame, 'Window mullion');
}

export function createBuilding(materials, config, windowMaterials) {
  const { width = 14, depth = 8, floors = 2, archetype = 'casa', seed = 1, wallMaterial = materials.plaster, lit = true } = config;
  const group = new THREE.Group(); group.name = `Architectural unit ${archetype} ${seed}`;
  const height = floors * 3.0 + 0.35, front = depth / 2;
  const cache = materials.__buildingDetails ??= {
    darkWindow: new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.24, metalness: 0.15 }),
    shutters: [0x355e62, 0x6f5038, 0x465d3b, 0x6b3c35].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.83 })),
    awnings: [0xb55d42, 0xd4b16a].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.86, side: THREE.DoubleSide })),
  };
  const detail = { stone: materials.stone, window: lit ? windowMaterials[seed % windowMaterials.length] : cache.darkWindow, frame: materials.wood, shutter: cache.shutters[seed % cache.shutters.length] };
  box(group, [width + 0.15, 1.5, depth + 0.15], [0, -0.65, 0], materials.stone, 'Extended sunk foundation plinth');
  box(group, [width, height, depth], [0, height / 2, 0], wallMaterial, 'Textured masonry envelope');
  box(group, [width + 0.12, 0.58, depth + 0.10], [0, 0.29, 0], materials.stone, 'Grounded wall-base grime course');
  for (let floor = 1; floor < floors; floor++) box(group, [width + 0.16, 0.13, depth + 0.14], [0, floor * 3.0, 0], materials.stone, 'Facade string course');
  for (const x of [-width / 2 + 0.20, width / 2 - 0.20]) {
    for (let y = 0.85; y < height; y += 0.65) box(group, [0.42, 0.28, 0.20], [x, y, front + 0.08], materials.stone, 'Dressed corner quoin');
  }
  const bays = Math.max(2, Math.floor(width / 3.2));
  let recessedWindows = 0;
  for (let floor = 0; floor < floors; floor++) {
    for (let bay = 0; bay < bays; bay++) {
      const x = -width / 2 + (bay + 0.5) * width / bays;
      if (floor === 0 && bay === Math.floor(bays / 2)) continue;
      framedWindow(group, x, floor * 3 + 1.65, front + 0.025, 1.05, 1.42, detail, (seed + bay) % 3 !== 0);
      recessedWindows++;
    }
  }
  const doorX = bays > 2 ? width / bays * 0.5 : 0;
  box(group, [1.55, 2.40, 0.18], [doorX, 1.20, front + 0.04], materials.stone, 'Door stone surround');
  box(group, [1.18, 2.10, 0.10], [doorX, 1.05, front + 0.14], materials.wood, 'Framed 2.1 meter timber door');
  for (const x of [-0.42, 0.42]) box(group, [0.075, 2.02, 0.055], [doorX + x, 1.05, front + 0.21], detail.frame, 'Door frame');
  box(group, [1.65, 0.16, 0.62], [doorX, 0.08, front + 0.30], materials.stone, 'Grounded doorstep');
  for (const side of [-1, 1]) for (let floor = 0; floor < floors; floor++) {
    const sideWindow = new THREE.Group(); sideWindow.position.set(side * (width / 2 + 0.025), 0, 0); sideWindow.rotation.y = side * Math.PI / 2; group.add(sideWindow);
    framedWindow(sideWindow, 0, floor * 3 + 1.65, 0, 0.95, 1.35, detail, false); recessedWindows++;
  }
  const overhang = roof(group, width, depth, height + 0.05, 1.35 + (seed % 3) * 0.18, materials.roof, materials.wood);
  const features = ['balcony', 'awning', 'planter', 'chimney'], feature = features[seed % features.length];
  if (feature === 'balcony') {
    box(group, [3.25, 0.18, 1.05], [0, 3.18, front + 0.52], materials.stone, 'Cantilevered balcony slab');
    for (let x = -1.45; x <= 1.45; x += 0.36) box(group, [0.035, 0.92, 0.035], [x, 3.70, front + 0.98], materials.metal, 'Balcony iron baluster');
    box(group, [3.05, 0.055, 0.055], [0, 4.15, front + 0.98], materials.metal, 'Balcony handrail');
  } else if (feature === 'awning') {
    const awning = box(group, [3.4, 0.075, 1.55], [doorX, 2.55, front + 0.68], cache.awnings[seed % 2], 'Shop canvas awning'); awning.rotation.x = -0.16;
    for (const x of [-1.5, 1.5]) box(group, [0.045, 2.35, 0.045], [doorX + x, 1.20, front + 1.32], materials.metal, 'Awning support');
  } else if (feature === 'planter') {
    box(group, [2.1, 0.38, 0.48], [0, 3.0, front + 0.32], materials.roof, 'Terracotta window planter');
    for (let x = -0.85; x <= 0.85; x += 0.28) {
      const leaf = add(group, new THREE.PlaneGeometry(0.55, 0.75), materials.foliage, 'Alpha-cutout planter foliage', [x, 3.42, front + 0.32]); leaf.rotation.y = x * 1.8;
    }
  } else {
    box(group, [0.85, 2.0, 0.85], [width * 0.28, height + 1.20, -depth * 0.15], wallMaterial, 'Masonry chimney');
    box(group, [1.02, 0.18, 1.02], [width * 0.28, height + 2.20, -depth * 0.15], materials.stone, 'Chimney cap');
  }
  if (archetype === 'loggia' || archetype === 'public') {
    for (let x = -width / 2 + 1.1; x < width / 2; x += 2.2) {
      box(group, [0.28, 2.65, 0.28], [x, 1.33, front + 0.65], materials.stone, 'Street loggia column');
      box(group, [2.0, 0.24, 0.45], [x, 2.72, front + 0.65], materials.stone, 'Loggia lintel');
    }
  }
  group.userData = { archetype, recessedWindows, framedDoor: true, roofOverhang: overhang, feature, width, depth, floors, doorLocal: new THREE.Vector3(doorX, 1.05, front + 0.20) };
  return group;
}
