import * as THREE from 'three';
import { addMesh, beam, panel, rounded, sideExtrusion } from './geometry.js';
import { createWheel } from './WheelFactory.js';
import { createCockpit } from './Cockpit.js';

export const LIVERIES = [
  { color: 0xd94a32, accent: 0xf1d6b0, number: 7 },
  { color: 0x186b86, accent: 0xe7b85b, number: 18 },
  { color: 0xe3d9c7, accent: 0x263e51, number: 23 },
  { color: 0x27313b, accent: 0xd9513c, number: 41 },
  { color: 0x718248, accent: 0xf0d08a, number: 56 },
  { color: 0x793b70, accent: 0xe9b7d8, number: 72 },
];

function materialsFor(color, accent) {
  return {
    paint: new THREE.MeshPhysicalMaterial({ color, metalness: 0.72, roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.10, envMapIntensity: 1.35 }),
    accent: new THREE.MeshPhysicalMaterial({ color: accent, metalness: 0.55, roughness: 0.25, clearcoat: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x4f7180, metalness: 0.08, roughness: 0.045, transparent: true, opacity: 0.24, transmission: 0.32, thickness: 0.012, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd5d9d7, metalness: 0.96, roughness: 0.19 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x30383c, metalness: 0.82, roughness: 0.33 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.91, metalness: 0.0 }),
    tread: new THREE.MeshStandardMaterial({ color: 0x202224, roughness: 0.96 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x161b1e, roughness: 0.73, metalness: 0.05 }),
    brakeDisc: new THREE.MeshStandardMaterial({ color: 0x8e9696, metalness: 0.90, roughness: 0.38 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xd74a28, metalness: 0.55, roughness: 0.33 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xe8f5ff, emissive: 0xc4eaff, emissiveIntensity: 4.2, roughness: 0.18 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0xff2a18, emissive: 0xff1609, emissiveIntensity: 3.4, roughness: 0.25 }),
    reverse: new THREE.MeshStandardMaterial({ color: 0xe5d9c5, emissive: 0xd8e6ef, emissiveIntensity: 0.6 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x171c20, roughness: 0.78 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.92 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xa6bac4, metalness: 0.96, roughness: 0.08 }),
  };
}

function sideBodyShape(roadster) {
  const s = new THREE.Shape();
  s.moveTo(-2.20, 0.30); s.lineTo(-2.20, 0.78); s.lineTo(-1.74, 0.94);
  s.lineTo(-0.90, roadster ? 0.91 : 0.98); s.lineTo(0.45, roadster ? 0.88 : 0.96);
  s.lineTo(1.55, 0.80); s.lineTo(2.18, 0.68); s.lineTo(2.23, 0.38); s.lineTo(2.23, 0.30);
  s.lineTo(1.82, 0.30); s.lineTo(1.82, 0.38); s.absarc(1.38, 0.38, 0.445, 0, Math.PI, false);
  s.lineTo(0.935, 0.30); s.lineTo(-0.935, 0.30); s.lineTo(-0.935, 0.38);
  s.absarc(-1.38, 0.38, 0.445, 0, Math.PI, false); s.lineTo(-1.825, 0.30); s.closePath();
  return s;
}

function doorShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.80, 0.43); s.lineTo(-0.82, 0.88); s.lineTo(0.43, 0.90); s.lineTo(0.63, 0.44); s.closePath(); return s;
}

function glassQuad(parent, vertices, material, name) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 1,0, 0,1, 1,1], 2));
  geometry.setIndex([0, 1, 2, 2, 1, 3]); geometry.computeVertexNormals();
  return addMesh(parent, geometry, material, name);
}

function numberMaterial(number, accent) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d'); c.clearRect(0, 0, 256, 256);
  c.fillStyle = '#f4f0e6'; c.beginPath(); c.arc(128, 128, 105, 0, Math.PI * 2); c.fill();
  c.strokeStyle = `#${accent.toString(16).padStart(6, '0')}`; c.lineWidth = 13; c.stroke();
  c.fillStyle = '#14212a'; c.font = '700 142px Segoe UI, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(number), 128, 139);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.userData = { liveryGraphic: true };
  return new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -3 });
}

export function createCar({ type = 'GT', livery = 0 } = {}) {
  const roadster = type === 'Roadster';
  const scheme = LIVERIES[livery % LIVERIES.length];
  const materials = materialsFor(scheme.color, scheme.accent);
  const chassis = new THREE.Group(); chassis.name = `${type} chassis`; chassis.rotation.order = 'YXZ'; chassis.userData.lod0 = true; chassis.userData.modelType = type;
  const body = new THREE.Group(); body.name = 'Panelized body and cockpit'; chassis.add(body);
  const width = roadster ? 0.855 : 0.82;
  rounded(body, [1.60, 0.25, 4.12], [0, 0.44, 0], materials.plastic, 'Flat aero floor', 0.06, 2);
  for (const side of [-1, 1]) {
    sideExtrusion(body, sideBodyShape(roadster), side, materials.paint, `${side < 0 ? 'Left' : 'Right'} cutout fender and quarter panels`, { inner: width, depth: roadster ? 0.13 : 0.12 });
    sideExtrusion(body, doorShape(), side, materials.paint, 'Separate sculpted door panel', { inner: width + (roadster ? 0.132 : 0.122), depth: 0.018, bevel: 0.006 });
    beam(body, [side * (width + 0.14), 0.45, -0.81], [side * (width + 0.14), 0.88, -0.82], 0.012, 0.012, materials.darkMetal, 'Door shutline rear');
    beam(body, [side * (width + 0.14), 0.45, 0.62], [side * (width + 0.14), 0.90, 0.43], 0.012, 0.012, materials.darkMetal, 'Door shutline front');
    rounded(body, [0.025, 0.035, 0.20], [side * (width + 0.16), 0.81, -0.46], materials.chrome, 'Flush door handle', 0.009);
    rounded(body, [0.10, 0.10, 2.0], [side * 0.89, 0.34, -0.02], materials.plastic, 'Aero side skirt', 0.025);
    const number = addMesh(body, new THREE.PlaneGeometry(0.44, 0.44), numberMaterial(scheme.number, scheme.accent), 'Livery number decal', [side * (width + 0.155), 0.67, -0.10]);
    number.rotation.y = side * Math.PI / 2; if (side > 0) number.scale.x = -1; number.userData.liveryGraphic = true;
    beam(body, [side * 0.78, 0.91, 0.37], [side * 0.97, 1.01, 0.30], 0.035, 0.035, materials.darkMetal, 'Mirror stalk');
    const mirror = rounded(body, [0.23, 0.12, 0.30], [side * 1.00, 1.02, 0.29], materials.paint, 'Sculpted side mirror', 0.055, 3); mirror.rotation.y = side * 0.16;
    rounded(body, [0.17, 0.07, 0.012], [side * 1.01, 1.02, 0.135], materials.mirror, 'Mirror glass', 0.025);
  }

  panel(body, { name: 'Crisp separate hood panel', material: materials.paint, x0: -0.79, x1: 0.79, z0: 0.47, z1: 2.05, nx: 20, nz: 26, height: (x, z, u, v) => 0.94 - v * 0.23 + Math.pow(Math.abs(x) / 0.79, 3) * 0.035 });
  panel(body, { name: 'Rear deck panel', material: materials.paint, x0: -0.78, x1: 0.78, z0: -2.03, z1: -0.82, nx: 18, nz: 18, height: (x, z) => 0.93 + Math.pow(Math.abs(x) / 0.78, 3) * 0.035 });
  for (const side of [-1, 1]) {
    for (const zc of [-1.38, 1.38]) panel(body, { name: 'Separate crowned fender panel', material: materials.paint, x0: side < 0 ? -0.96 : 0.54, x1: side < 0 ? -0.54 : 0.96, z0: zc - 0.60, z1: zc + 0.60, nx: 10, nz: 24, height: (x, z) => 0.89 + 0.055 * (1 - Math.pow((z - zc) / 0.60, 2)) - Math.max(0, Math.abs(x) - 0.80) * 0.10 });
  }
  panel(body, { name: 'Hood livery stripe', material: materials.accent, x0: -0.11, x1: 0.11, z0: 0.48, z1: 2.04, nx: 2, nz: 20, height: (x, z, u, v) => 0.947 - v * 0.23 + Math.pow(Math.abs(x) / 0.79, 3) * 0.035 });

  rounded(body, [1.76, 0.22, 0.26], [0, 0.50, 2.12], materials.paint, 'Sculpted front bumper', 0.075, 3);
  rounded(body, [1.70, 0.07, 0.38], [0, 0.29, 2.11], materials.plastic, 'Front splitter', 0.025);
  rounded(body, [1.76, 0.25, 0.26], [0, 0.51, -2.11], materials.paint, 'Sculpted rear bumper', 0.07, 3);
  rounded(body, [1.67, 0.10, 0.34], [0, 0.31, -2.10], materials.plastic, 'Rear diffuser', 0.025);
  for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) beam(body, [x, 0.28, -2.26], [x, 0.37, -1.92], 0.025, 0.08, materials.plastic, 'Diffuser strake');
  rounded(body, [0.92, 0.17, 0.035], [0, 0.53, 2.265], materials.plastic, 'Recessed front grille', 0.03);
  for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) rounded(body, [0.025, 0.13, 0.025], [x, 0.53, 2.287], materials.darkMetal, 'Grille vane', 0.006);
  for (const side of [-1, 1]) {
    const light = rounded(body, [0.48, 0.105, 0.055], [side * 0.60, 0.69, 2.225], materials.headlight, 'LED headlight lens', 0.035, 3); light.rotation.y = side * -0.10;
    rounded(body, [0.48, 0.085, 0.045], [side * 0.60, 0.72, -2.238], materials.taillight, 'LED tail light lens', 0.03, 3);
    rounded(body, [0.13, 0.055, 0.03], [side * 0.24, 0.53, -2.245], materials.reverse, 'Reverse light', 0.015);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 32, 1, true), materials.darkMetal); exhaust.rotation.x = Math.PI / 2; exhaust.position.set(side * 0.63, 0.35, -2.24); body.add(exhaust);
  }

  if (!roadster) {
    panel(body, { name: 'Separate coupe roof', material: materials.paint, x0: -0.66, x1: 0.66, z0: -0.92, z1: 0.20, nx: 18, nz: 18, height: x => 1.32 - Math.pow(Math.abs(x) / 0.66, 2) * 0.055 });
    glassQuad(body, [[-0.72,0.94,0.52],[0.72,0.94,0.52],[-0.62,1.28,0.20],[0.62,1.28,0.20]], materials.glass, 'Laminated windshield');
    glassQuad(body, [[0.69,0.96,-1.40],[-0.69,0.96,-1.40],[0.61,1.28,-0.90],[-0.61,1.28,-0.90]], materials.glass, 'Rear windshield');
    for (const side of [-1, 1]) {
      glassQuad(body, [[side*0.75,0.94,0.47],[side*0.75,0.95,-1.30],[side*0.64,1.27,-0.86],[side*0.64,1.27,0.18]], materials.glass, 'Transparent side glazing');
      beam(body, [side*0.76,0.91,0.54], [side*0.65,1.31,0.20], 0.040, 0.045, materials.darkMetal, 'A pillar');
      beam(body, [side*0.75,0.94,-0.43], [side*0.65,1.31,-0.43], 0.060, 0.060, materials.darkMetal, 'B pillar');
      beam(body, [side*0.75,0.94,-1.42], [side*0.65,1.30,-0.90], 0.075, 0.065, materials.paint, 'C pillar');
    }
    rounded(body, [1.52, 0.055, 0.26], [0, 1.10, -1.84], materials.plastic, 'GT rear wing', 0.025);
    for (const x of [-0.52, 0.52]) beam(body, [x,0.91,-1.73], [x,1.10,-1.83], 0.035, 0.05, materials.darkMetal, 'Rear wing swan-neck support');
  } else {
    glassQuad(body, [[-0.76,0.88,0.49],[0.76,0.88,0.49],[-0.67,1.17,0.24],[0.67,1.17,0.24]], materials.glass, 'Roadster windscreen');
    for (const side of [-1,1]) {
      beam(body, [side*0.77,0.87,0.51], [side*0.68,1.20,0.23], 0.055, 0.055, materials.paint, 'Roadster A pillar');
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.20,0.035,10,48,Math.PI),materials.chrome); hoop.position.set(side*0.40,1.00,-0.90); body.add(hoop);
      rounded(body, [0.42,0.20,0.72], [side*0.38,0.94,-1.15], materials.paint, 'Roadster rear nacelle', 0.10, 4);
    }
    rounded(body, [1.63,0.08,0.22], [0,0.99,-1.91], materials.plastic, 'Roadster ducktail spoiler', 0.035);
  }

  const cockpit = createCockpit(chassis, body, materials, { roadster });
  const wheels = [];
  for (const z of [-1.38, 1.38]) for (const x of [-0.94, 0.94]) wheels.push(createWheel(chassis, { x, z, front: z > 0, materials, roadster }));
  chassis.userData.wheels = wheels.map(w => w.hub);
  chassis.userData.cockpit = cockpit.interior;
  chassis.userData.steeringWheel = cockpit.steeringWheel;
  chassis.userData.materials = materials;
  chassis.userData.updateCluster = cockpit.updateCluster;
  chassis.userData.headlights = [];
  chassis.userData.modelName = roadster ? 'Vento R' : 'Aurelia GT';
  return chassis;
}

export function syncCar(car, physics, dt = 1 / 60) {
  car.position.copy(physics.position); car.rotation.y = physics.yaw;
  const body = car.children.find(child => child.name === 'Panelized body and cockpit');
  if (body) {
    body.rotation.z = THREE.MathUtils.damp(body.rotation.z, -physics.controls.steer * Math.min(1, physics.speedKmh / 100) * 0.045 - physics.vLat * 0.003, 5, dt);
    body.rotation.x = THREE.MathUtils.damp(body.rotation.x, -physics.lastAcceleration * 0.0025, 5, dt);
  }
  for (const hub of car.userData.wheels) {
    hub.rotation.y = hub.userData.front ? physics.steer : 0;
    hub.rotation.x = physics.totalProgress / 0.367;
    hub.position.y = hub.userData.baseY + Math.sin(physics.totalProgress * 0.7 + hub.position.z) * Math.min(0.012, physics.speedKmh * 0.00008);
  }
  const wheel = car.userData.steeringWheel;
  // Wheel local X tilt is retained on the parent interior; only its local Z steering rotation is changed here.
  wheel.rotation.z = physics.steer * 5.2;
  if (car.userData.updateCluster) car.userData.updateCluster(physics);
}
