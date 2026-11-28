import * as THREE from 'three';

export function createPlaceholderCar(color = 0xe85d32) {
  const chassis = new THREE.Group(); chassis.name = 'P1 placeholder chassis';
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101317, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.52, 4.35), paint); body.position.y = 0.63; body.castShadow = true; chassis.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.0), paint); cabin.position.set(0, 1.05, -0.25); cabin.castShadow = true; chassis.add(cabin);
  const wheels = [];
  for (const z of [-1.38, 1.38]) for (const x of [-0.91, 0.91]) {
    const hub = new THREE.Group(); hub.name = `Wheel ${x < 0 ? 'L' : 'R'}${z > 0 ? 'F' : 'R'}`; hub.position.set(x, 0.36, z); hub.rotation.order = 'YXZ';
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 24), dark); tire.rotation.z = Math.PI / 2; tire.castShadow = true; hub.add(tire); chassis.add(hub); wheels.push({ hub, front: z > 0 });
  }
  chassis.userData.wheels = wheels;
  return chassis;
}

export function syncPlaceholder(car, physics) {
  car.position.copy(physics.position);
  car.rotation.set(0, physics.yaw, 0);
  for (const wheel of car.userData.wheels) {
    wheel.hub.rotation.y = wheel.front ? physics.steer : 0;
    wheel.hub.rotation.x = physics.totalProgress / 0.36;
  }
}
