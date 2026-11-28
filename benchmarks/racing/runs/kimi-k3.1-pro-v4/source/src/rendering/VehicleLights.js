import * as THREE from 'three';

export function attachVehicleLights(car) {
  const group = new THREE.Group(); group.name = 'Functional Night vehicle lighting'; car.add(group);
  const headlights = [], tailLights = [], beams = [];
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xb9d8ff, transparent: true, opacity: 0.006, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  for (const side of [-1, 1]) {
    const light = new THREE.SpotLight(0xd7e8ff, 0, 92, 0.37, 0.58, 1.7);
    light.name = 'Projected headlight beam'; light.position.set(side * 0.57, 0.72, 2.12); light.castShadow = false;
    light.target.position.set(side * 0.35, 0.10, 34); group.add(light, light.target); headlights.push(light);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(5.6, 31, 24, 1, true), beamMaterial);
    beam.name = 'Subtle volumetric headlight glow'; beam.position.set(side * 0.55, 0.45, 17.1); beam.rotation.x = -Math.PI / 2; beam.visible = false;
    group.add(beam); beams.push(beam);
    const tail = new THREE.PointLight(0xff1808, 0, 5.5, 2); tail.name = 'Tail-light asphalt glow'; tail.position.set(side * 0.55, 0.48, -2.35);
    group.add(tail); tailLights.push(tail);
  }
  let enabled = false;
  function setEnabled(value) {
    enabled = !!value;
    for (const light of headlights) light.intensity = enabled ? 520 : 0;
    for (const light of tailLights) light.intensity = enabled ? 2.8 : 0;
    for (const beam of beams) beam.visible = enabled;
    if (car.userData.materials?.headlight) car.userData.materials.headlight.emissiveIntensity = enabled ? 7.5 : 0.8;
    if (car.userData.materials?.taillight) car.userData.materials.taillight.emissiveIntensity = enabled ? 6.0 : 0.8;
  }
  setEnabled(false);
  return { group, headlights, tailLights, beams, setEnabled, audit: () => ({ headlights: headlights.length, tailLights: tailLights.length, enabled, functional: headlights.every(light => light.isSpotLight && light.target.parent === group) }) };
}
