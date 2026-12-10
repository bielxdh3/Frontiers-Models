import * as THREE from 'three';
import { addMesh, beam, rounded } from './geometry.js';

function createCluster() {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 256;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData = { displayOnly: true, fileBacked: false };
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const update = physics => {
    const c = context;
    c.fillStyle = '#05090d'; c.fillRect(0, 0, 768, 256);
    const gradient = c.createLinearGradient(0, 0, 768, 0); gradient.addColorStop(0, '#48d9ef'); gradient.addColorStop(0.72, '#ffbd69'); gradient.addColorStop(1, '#ff614d');
    c.strokeStyle = '#1b3039'; c.lineWidth = 12; c.beginPath(); c.arc(190, 145, 96, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
    c.strokeStyle = gradient; c.lineWidth = 7; c.beginPath(); c.arc(190, 145, 96, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * Math.min(1, physics.rpm / 8000))); c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#eefcff'; c.font = '700 76px Segoe UI, Arial'; c.fillText(String(Math.round(physics.speedKmh)), 190, 157);
    c.font = '500 20px Segoe UI, Arial'; c.fillStyle = '#78a4af'; c.fillText('KM/H', 190, 190);
    c.fillStyle = '#ffbd69'; c.font = '700 82px Segoe UI, Arial'; c.fillText(String(physics.gear), 405, 158);
    c.font = '500 18px Segoe UI, Arial'; c.fillStyle = '#78a4af'; c.fillText('GEAR', 405, 190);
    c.textAlign = 'left'; c.fillStyle = '#b8d9df'; c.font = '500 22px Segoe UI, Arial'; c.fillText(`${Math.round(physics.rpm)} RPM`, 520, 90);
    c.fillStyle = '#152b34'; c.fillRect(520, 120, 190, 18); c.fillStyle = '#48d9ef'; c.fillRect(520, 120, 190 * physics.nitro, 18);
    c.fillStyle = '#78a4af'; c.font = '500 17px Segoe UI, Arial'; c.fillText('NITRO', 520, 166);
    texture.needsUpdate = true;
  };
  update({ speedKmh: 0, rpm: 1200, gear: 1, nitro: 1 });
  return { texture, material, update };
}

export function createCockpit(chassis, body, materials, { roadster = false } = {}) {
  const interior = new THREE.Group(); interior.name = 'Playable cockpit interior'; interior.userData.isCockpit = true; body.add(interior);
  rounded(interior, [1.52, 0.16, 1.5], [0, 0.42, -0.48], materials.interior, 'Cockpit floor and center tunnel', 0.06);
  rounded(interior, [1.48, 0.25, 0.48], [0, 0.86, 0.40], materials.interior, 'Sculpted dashboard', 0.09, 3);
  rounded(interior, [0.28, 0.28, 1.05], [0, 0.62, -0.25], materials.interior, 'Center console', 0.05);
  rounded(interior, [0.18, 0.055, 0.36], [0, 0.79, -0.16], materials.darkMetal, 'Console brushed trim', 0.02);
  beam(interior, [0, 0.79, -0.24], [0, 0.91, -0.30], 0.035, 0.035, materials.chrome, 'Gear selector stem');
  rounded(interior, [0.075, 0.065, 0.09], [0, 0.92, -0.30], materials.interior, 'Gear selector', 0.025);

  for (const side of [-1, 1]) {
    rounded(interior, [0.47, 0.16, 0.52], [side * 0.42, 0.57, -0.72], materials.seat, 'Sport seat cushion', 0.08, 3);
    const back = rounded(interior, [0.48, 0.68, 0.16], [side * 0.42, 0.87, -0.99], materials.seat, 'Sport seat back', 0.08, 3); back.rotation.x = -0.16;
    rounded(interior, [0.34, 0.16, 0.15], [side * 0.42, 1.20, -1.04], materials.seat, 'Integrated headrest', 0.055);
    rounded(interior, [0.12, 0.33, 0.52], [side * 0.77, 0.68, -0.38], materials.interior, 'Interior door panel', 0.04);
    rounded(interior, [0.035, 0.035, 0.19], [side * 0.70, 0.84, -0.40], materials.chrome, 'Interior door release', 0.01);
  }

  const cluster = createCluster();
  const display = addMesh(interior, new THREE.PlaneGeometry(0.55, 0.183), cluster.material, 'Working digital instrument cluster', [-0.37, 1.035, 0.145]);
  display.rotation.x = -0.18; display.userData.displayOnly = true;
  const steering = new THREE.Group(); steering.name = 'CockpitSteeringWheel'; steering.userData.isSteeringWheel = true;
  steering.position.set(-0.37, 0.89, 0.03); steering.rotation.x = -0.22; interior.add(steering);
  addMesh(steering, new THREE.TorusGeometry(0.165, 0.019, 12, 64), materials.interior, 'Leather steering rim');
  rounded(steering, [0.20, 0.075, 0.04], [0, -0.015, 0], materials.darkMetal, 'Steering wheel hub', 0.025);
  for (const angle of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
    beam(steering, [0, 0, 0], [Math.cos(angle) * 0.145, Math.sin(angle) * 0.145, 0], 0.025, 0.025, materials.chrome, 'Steering spoke');
  }
  rounded(steering, [0.05, 0.018, 0.014], [0, 0.135, 0.02], materials.caliper, 'Steering center marker', 0.005);

  const rearView = rounded(interior, [0.34, 0.105, 0.045], [0, roadster ? 1.16 : 1.20, 0.28], materials.darkMetal, 'Rear-view housing', 0.025);
  rounded(rearView, [0.29, 0.065, 0.008], [0, 0, -0.025], materials.mirror, 'Rear-view mirror', 0.015);
  return { interior, steeringWheel: steering, updateCluster: cluster.update, clusterTexture: cluster.texture };
}
