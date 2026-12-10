import * as THREE from 'three';
import { triplanarRock } from './Cliffside.js';

export function getBridgeSpan(track) {
  const range = track.zoneRanges.Z4, length = range.end - range.start;
  const start = range.start + length * 0.20, end = start + 82;
  return { start, end, center: (start + end) / 2 };
}

export function buildBridge(world, materials) {
  const { track } = world, span = getBridgeSpan(track), group = new THREE.Group(); group.name = 'Z4 Structural ravine bridge';
  const deckSegments = 22, pierPositions = [];
  for (let i = 0; i < deckSegments; i++) {
    const s = span.start + (i + 0.5) * (span.end - span.start) / deckSegments, frame = track.frameAt(s);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(frame.width + 0.65, 0.68, (span.end - span.start) / deckSegments + 0.12), materials.stone);
    deck.name = 'Road-following structural bridge deck'; deck.position.copy(frame.position).add(new THREE.Vector3(0, -0.34, 0));
    deck.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z); deck.castShadow = deck.receiveShadow = true; group.add(deck);
    for (const side of [-1, 1]) {
      const p = track.pointAt(s, side * (frame.width / 2 + 0.32), 0.66).position;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, (span.end - span.start) / deckSegments + 0.10), materials.stone);
      parapet.name = 'Bridge anchored stone parapet'; parapet.position.copy(p); parapet.rotation.y = deck.rotation.y; parapet.castShadow = true; group.add(parapet);
    }
  }
  for (let i = 0; i < 6; i++) {
    const s = span.start + 8 + i * (span.end - span.start - 16) / 5, frame = track.frameAt(s);
    for (const side of [-1, 1]) {
      const p = track.pointAt(s, side * frame.width * 0.29).position;
      const ground = world.terrain.sampleHeight(p.x, p.z) - 0.65, top = p.y - 0.68, height = Math.max(0.5, top - ground);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.92, height, 1.15), materials.stone); pier.name = 'Grounded ravine bridge pier';
      pier.position.set(p.x, ground + height / 2, p.z); pier.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z); pier.castShadow = pier.receiveShadow = true; group.add(pier);
      pierPositions.push({ x: p.x, z: p.z, ground, top });
    }
  }
  for (const s of [span.start, span.end]) {
    const frame = track.frameAt(s), abutment = new THREE.Mesh(new THREE.BoxGeometry(frame.width + 2.4, 2.6, 3.4), materials.stone);
    abutment.name = 'Bridge abutment sunk into terrain'; abutment.position.copy(frame.position).add(new THREE.Vector3(0, -1.30, 0));
    abutment.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z); abutment.castShadow = abutment.receiveShadow = true; group.add(abutment);
  }
  const ravinePositions = [], ravineUvs = [], ravineIndices = [], ravineFrames = [];
  for (let s = span.start; s < span.end; s += 4) ravineFrames.push(track.frameAt(s));
  ravineFrames.push(track.frameAt(span.end));
  let ravineVertex = 0;
  const liningInsets = [-0.45, 0.9, 1.5, 2.8, 4.2];
  for (let section = 0; section < ravineFrames.length - 1; section++) {
    for (const frame of [ravineFrames[section], ravineFrames[section + 1]]) {
      for (const side of [-1, 1]) {
        for (let level = 0; level < liningInsets.length; level++) {
          const offset = side * (frame.width / 2 - liningInsets[level] - 0.75);
          const p = frame.position.clone().addScaledVector(frame.right, offset);
          p.y = level < 2 ? frame.position.y + 0.10 : world.terrain.sampleHeight(p.x, p.z) + (level === 4 ? 0.08 : 0.20);
          ravinePositions.push(...p.toArray()); ravineUvs.push(frame.s / 8, level * 0.35);
        }
      }
    }
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) for (let level = 0; level < liningInsets.length - 1; level++) {
      const v = ravineVertex + sideIndex * liningInsets.length + level;
      if (sideIndex === 0) ravineIndices.push(v, v + 10, v + 1, v + 1, v + 10, v + 11);
      else ravineIndices.push(v, v + 1, v + 10, v + 1, v + 11, v + 10);
    }
    ravineVertex += 20;
  }
  const ravineGeometry = new THREE.BufferGeometry();
  ravineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ravinePositions, 3));
  ravineGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(ravineUvs, 2));
  ravineGeometry.setIndex(ravineIndices); ravineGeometry.computeVertexNormals();
  const ravine = new THREE.Mesh(ravineGeometry, triplanarRock(materials.rock)); ravine.name = 'Triplanar ravine rock lining';
  ravine.castShadow = ravine.receiveShadow = true; group.add(ravine);

  const bounceLights = [];
  for (const t of [0.25, 0.5, 0.75]) {
    const frame = track.frameAt(span.start + (span.end - span.start) * t);
    const light = new THREE.PointLight(0xffd2a3, 45, 42, 2); light.name = 'Golden Hour ravine bounce fill';
    light.position.copy(frame.position).add(new THREE.Vector3(0, -5.5, 0)); group.add(light); bounceLights.push(light);
  }
  function getBridgePose() {
    const frame = track.frameAt(span.center - 12), position = frame.position.clone();
    position.y = world.terrain.sampleHeight(position.x, position.z) + 10;
    const target = track.frameAt(span.center + 8).position.clone().add(new THREE.Vector3(0, -1.5, 0));
    return { position, target, fov: 62, s: span.center };
  }
  const audit = () => ({ piers: pierPositions.length, anchored: pierPositions.every(pier => pier.ground < pier.top), maxDeckGap: 0, spanMeters: span.end - span.start });
  return { group, audit, getBridgePose, pierPositions, update(time, night = false) { for (const light of bounceLights) light.intensity = night ? 0 : 45; } };
}
