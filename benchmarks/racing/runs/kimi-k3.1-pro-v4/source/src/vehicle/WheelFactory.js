import * as THREE from 'three';
import { addMesh, beam, mergeParts, transformed, rounded } from './geometry.js';

export function createWheel(chassis, { x, z, front, materials, roadster = false }) {
  const side = Math.sign(x);
  const hub = new THREE.Group();
  hub.name = `WheelHub_${side < 0 ? 'L' : 'R'}${front ? 'F' : 'R'}`;
  hub.userData.isWheelHub = true; hub.userData.front = front; hub.userData.baseY = 0.365;
  hub.position.set(x, 0.365, z); hub.rotation.order = 'YXZ'; chassis.add(hub);

  const profile = [
    [0.245, -0.125], [0.292, -0.142], [0.333, -0.132], [0.356, -0.105],
    [0.365, -0.070], [0.367, -0.025], [0.367, 0.025], [0.365, 0.070],
    [0.356, 0.105], [0.333, 0.132], [0.292, 0.142], [0.245, 0.125],
  ].map(p => new THREE.Vector2(...p));
  const tireGeometry = new THREE.LatheGeometry(profile, 72);
  tireGeometry.rotateZ(Math.PI / 2);
  const tire = addMesh(hub, tireGeometry, materials.rubber, 'Profiled performance tire');
  tire.userData.primarySurface = 'rubber';

  const treadBase = new THREE.BoxGeometry(0.074, 0.006, 0.056);
  const treadParts = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 40; i++) {
    const angle = i / 40 * Math.PI * 2 + row * 0.037;
    treadParts.push(transformed(treadBase, [(row - 1) * 0.085, Math.cos(angle) * 0.368, Math.sin(angle) * 0.368], [angle, 0, (row - 1) * 0.11]));
  }
  addMesh(hub, mergeParts(treadParts), materials.tread, 'Geometric tire tread blocks');
  treadBase.dispose();

  const discGeometry = new THREE.CylinderGeometry(0.208, 0.208, 0.022, 64, 1, false);
  discGeometry.rotateZ(Math.PI / 2);
  addMesh(hub, discGeometry, materials.brakeDisc, 'Ventilated brake disc', [side * 0.115, 0, 0]);
  const discHub = new THREE.CylinderGeometry(0.062, 0.062, 0.035, 40);
  discHub.rotateZ(Math.PI / 2); addMesh(hub, discHub, materials.darkMetal, 'Brake disc bell', [side * 0.135, 0, 0]);

  const ringGeometry = new THREE.TorusGeometry(0.242, 0.018, 12, 72);
  ringGeometry.rotateY(Math.PI / 2);
  addMesh(hub, ringGeometry, materials.chrome, 'Forged rim outer lip', [side * 0.145, 0, 0]);
  const innerRing = new THREE.TorusGeometry(0.187, 0.010, 8, 64); innerRing.rotateY(Math.PI / 2);
  addMesh(hub, innerRing, materials.darkMetal, 'Rim inner barrel', [side * 0.14, 0, 0]);

  const spokeCount = roadster ? 7 : 10;
  for (let i = 0; i < spokeCount; i++) {
    const angle = i / spokeCount * Math.PI * 2;
    const split = roadster ? 0.0 : 0.055;
    beam(hub, [side * 0.15, Math.cos(angle) * 0.055, Math.sin(angle) * 0.055], [side * 0.15, Math.cos(angle + split) * 0.224, Math.sin(angle + split) * 0.224], roadster ? 0.028 : 0.018, 0.026, materials.chrome, 'Multi-spoke forged wheel');
    if (!roadster) beam(hub, [side * 0.148, Math.cos(angle + 0.11) * 0.07, Math.sin(angle + 0.11) * 0.07], [side * 0.148, Math.cos(angle + 0.18) * 0.22, Math.sin(angle + 0.18) * 0.22], 0.012, 0.018, materials.darkMetal, 'Split spoke detail');
  }
  const cap = new THREE.CylinderGeometry(0.052, 0.052, 0.035, 40); cap.rotateZ(Math.PI / 2);
  addMesh(hub, cap, materials.paint, 'Unbranded center cap', [side * 0.158, 0, 0]);

  const caliper = rounded(chassis, [0.065, 0.16, 0.075], [x + side * 0.12, 0.40, z - 0.13], materials.caliper, 'Fixed brake caliper', 0.02, 2);
  caliper.userData.isBrakeCaliper = true;
  return { hub, tire, caliper };
}
