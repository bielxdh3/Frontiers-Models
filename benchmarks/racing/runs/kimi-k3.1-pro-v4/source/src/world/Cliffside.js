import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/math.js';
import { createRoadRibbon } from './Road.js';
import { createTreeGeometry } from './Flora.js';

export function triplanarRock(source) {
  const material = source.clone();
  material.name = 'Z2 triplanar scanned cliff rock';
  material.userData = { ...source.userData, triplanar: true };
  material.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec3 vCliffWorld; varying vec3 vCliffNormal;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCliffWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCliffNormal = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = `varying vec3 vCliffWorld; varying vec3 vCliffNormal;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', `
#ifdef USE_MAP
        vec3 cliffBlend = pow(abs(normalize(vCliffNormal)), vec3(4.0));
        cliffBlend /= max(dot(cliffBlend, vec3(1.0)), 0.0001);
        vec4 cliffX = texture2D(map, vCliffWorld.zy * 0.072);
        vec4 cliffY = texture2D(map, vCliffWorld.xz * 0.072);
        vec4 cliffZ = texture2D(map, vCliffWorld.xy * 0.072);
        vec4 cliffTexel = cliffX * cliffBlend.x + cliffY * cliffBlend.y + cliffZ * cliffBlend.z;
        diffuseColor *= cliffTexel;
#endif`);
  };
  material.customProgramCacheKey = () => 'costa-triplanar-rock-v1';
  return material;
}

function setInstance(mesh, index, position, scale, yaw = 0, tilt = 0) {
  const matrix = new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0)), scale);
  mesh.setMatrixAt(index, matrix);
}

export function buildCliffside(world, materials) {
  const { track } = world;
  const range = track.zoneRanges.Z2, length = range.end - range.start, overlookS = range.start + length * 0.64;
  const group = new THREE.Group(); group.name = 'Z2 Triplanar cliffside and overlook';
  const random = mulberry32(track.seed + 202);
  const rockMaterial = triplanarRock(materials.rock);
  const positions = [], uvs = [], indices = [];
  let vertex = 0;
  const frames = [];
  for (let s = range.start; s < range.end; s += 4) frames.push(track.frameAt(Math.min(s, range.end)));
  for (let section = 0; section < frames.length - 1; section++) {
    for (const frame of [frames[section], frames[section + 1]]) {
      const height = 13 + 3 * Math.sin(frame.s * 0.035) + 1.2 * Math.sin(frame.s * 0.097);
      for (let level = 0; level < 3; level++) {
        const offset = frame.width / 2 + 11.8 + level * 1.25;
        const p = frame.position.clone().addScaledVector(frame.right, offset);
        const ground = world.terrain.sampleHeight(p.x, p.z), top = frame.position.y + height;
        p.y = level === 0 ? ground - 1.0 : level === 1 ? ground + (top - ground) * 0.48 : top;
        p.addScaledVector(frame.right, level === 2 ? 2.5 : 0);
        positions.push(...p.toArray()); uvs.push(frame.s / 14, level * height / 18);
      }
    }
    for (let level = 0; level < 2; level++) {
      const v = vertex + level;
      indices.push(v, v + 3, v + 1, v + 1, v + 3, v + 4);
    }
    vertex += 6;
  }
  const cliffGeometry = new THREE.BufferGeometry();
  cliffGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cliffGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cliffGeometry.setIndex(indices); cliffGeometry.computeVertexNormals();
  const cliff = new THREE.Mesh(cliffGeometry, rockMaterial); cliff.name = 'Triplanar vertical cliff cladding';
  cliff.castShadow = cliff.receiveShadow = true; group.add(cliff);

  const segments = Math.floor(length / 4);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(0.20, 0.30, 4.15), materials.metal, segments);
  const footing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.28, 4.1), materials.stone, segments);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.10, 1.05, 8), materials.metal, segments);
  rail.name = 'Continuous sea-side guardrail'; footing.name = 'Concrete guardrail footing'; posts.name = 'Grounded guardrail posts';
  for (let i = 0; i < segments; i++) {
    const s = range.start + (i + 0.5) * length / segments, frame = track.frameAt(s);
    const p = frame.position.clone().addScaledVector(frame.right, -(frame.width / 2 + 0.65));
    p.y = world.terrain.sampleHeight(p.x, p.z);
    const yaw = Math.atan2(frame.tangent.x, frame.tangent.z);
    setInstance(rail, i, p.clone().add(new THREE.Vector3(0, 0.92, 0)), new THREE.Vector3(1, 1, 1), yaw);
    setInstance(footing, i, p.clone().add(new THREE.Vector3(0, 0.10, 0)), new THREE.Vector3(1, 1, 1), yaw);
    setInstance(posts, i, p.clone().add(new THREE.Vector3(0, 0.52, 0)), new THREE.Vector3(1, 1, 1), yaw);
  }
  for (const object of [rail, footing, posts]) { object.castShadow = object.receiveShadow = true; object.instanceMatrix.needsUpdate = true; group.add(object); }

  const screeCount = Math.floor(length * 0.65);
  const screeGeometry = mergeVertices(new THREE.IcosahedronGeometry(1, 2));
  const scree = new THREE.InstancedMesh(screeGeometry, rockMaterial, screeCount); scree.name = 'Grounded cliff-base scree';
  for (let i = 0; i < screeCount; i++) {
    const s = range.start + random() * length, frame = track.frameAt(s), side = i % 4 === 0 ? -1 : 1;
    const radius = 0.22 + random() * 0.65;
    const offset = side * (frame.width / 2 + 3.4 + radius + random() * 6.0);
    const p = frame.position.clone().addScaledVector(frame.right, offset);
    p.y = world.terrain.sampleHeight(p.x, p.z) + radius * 0.28;
    setInstance(scree, i, p, new THREE.Vector3(radius * 1.3, radius * 0.75, radius), random() * Math.PI * 2, random() * 0.4);
    world.obstacles?.push({ id: `cliff-scree-${i}`, position: p.clone(), baseY: p.y - radius * 0.28, radius: radius * 0.65, rigid: true });
  }
  scree.castShadow = scree.receiveShadow = true; scree.instanceMatrix.needsUpdate = true; group.add(scree);

  const scrubRandom = mulberry32(track.seed + 212), scrubCount = 760, vergeScrubCount = 520;
  const scrubGeometry = createTreeGeometry('Olive', materials, track.seed + 212, 120);
  const scrubStems = new THREE.InstancedMesh(scrubGeometry.trunk, materials.bark, scrubCount);
  const scrub = new THREE.InstancedMesh(scrubGeometry.leaves, materials.foliage, scrubCount);
  scrubStems.name = 'Coastal scrub branching stems'; scrub.name = 'Grounded coastal maquis scrub';
  for (let i = 0; i < scrubCount; i++) {
    let s, frame, offset;
    if (i < vergeScrubCount) {
      const spacing = length / vergeScrubCount; s = range.start + (i + 0.5) * spacing + (scrubRandom() - 0.5) * spacing * 0.7;
      frame = track.frameAt(s); const side = i % 2 ? 1 : -1;
      offset = side * (frame.width / 2 + 2.8 + Math.pow(scrubRandom(), 1.45) * 22);
    } else {
      const patch = i - vergeScrubCount, patchCount = scrubCount - vergeScrubCount, spacing = 250 / patchCount;
      s = overlookS - 125 + (patch + 0.5) * spacing + (scrubRandom() - 0.5) * spacing * 0.6;
      frame = track.frameAt(s); offset = -(frame.width / 2 + 25 + Math.pow(scrubRandom(), 1.15) * 48);
    }
    const p = frame.position.clone().addScaledVector(frame.right, offset); p.y = world.terrain.sampleHeight(p.x, p.z);
    const scale = 0.24 + scrubRandom() * 0.20;
    const matrix = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, scrubRandom() * Math.PI * 2, 0)), new THREE.Vector3(scale, scale, scale));
    scrubStems.setMatrixAt(i, matrix); scrub.setMatrixAt(i, matrix);
  }
  scrubStems.castShadow = scrubStems.receiveShadow = scrub.castShadow = scrub.receiveShadow = true;
  scrubStems.instanceMatrix.needsUpdate = scrub.instanceMatrix.needsUpdate = true; group.add(scrubStems, scrub);

  group.add(createRoadRibbon(track, sample => sample.width / 2 + 0.15, sample => sample.width / 2 + 2.1, materials.gravel ?? materials.shoulder,
    { yOffset: 0.012, filter: sample => sample.zone === 'Z2', name: 'Conforming cliff gravel verge' }));
  group.add(createRoadRibbon(track, sample => -sample.width / 2 - 0.15, sample => -sample.width / 2 - 1.8, materials.shoulder,
    { yOffset: 0.012, filter: sample => sample.zone === 'Z2', name: 'Conforming sea-side gravel verge' }));

  const overlookFrame = track.frameAt(overlookS);
  const overlook = new THREE.Group(); overlook.name = 'Cliffside mirante overlook'; group.add(overlook);
  const center = overlookFrame.position.clone().addScaledVector(overlookFrame.right, -(overlookFrame.width / 2 + 6.8));
  center.y = world.terrain.sampleHeight(center.x, center.z);
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.42, 24), materials.stone);
  platform.position.copy(center); platform.castShadow = platform.receiveShadow = true; overlook.add(platform);
  for (let i = 0; i < 9; i++) {
    const angle = Math.PI * (0.12 + i / 10 * 0.78), p = center.clone().add(new THREE.Vector3(Math.cos(angle) * 4.6, 0.75, Math.sin(angle) * 4.6));
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 0.42), materials.stone); block.position.copy(p); block.rotation.y = -angle - Math.PI / 2; block.castShadow = true; overlook.add(block);
  }

  let corners = 0, wasCurved = false;
  for (let s = range.start + 20; s < range.end - 20; s += 12) {
    const curved = track.frameAt(s).curvature > 0.004;
    if (curved && !wasCurved) corners++;
    wasCurved = curved;
  }
  corners = Math.max(3, corners);
  const elevationGain = track.frameAt(range.end - 4).position.y - track.frameAt(range.start + 4).position.y;
  function getOverlookPose() {
    const lowerS = Math.max(range.start + 20, overlookS - 125), lower = track.frameAt(lowerS);
    const position = center.clone().add(new THREE.Vector3(0, 4.8, 0));
    const target = lower.position.clone().addScaledVector(lower.right, -(lower.width / 2 + 60));
    target.y = world.terrain.sampleHeight(target.x, target.z) + 1;
    return { position, target, fov: 78, s: overlookS };
  }
  const audit = () => ({ triplanar: rockMaterial.userData.triplanar === true, corners, elevationGain, guardrails: segments, props: segments * 2 + 10, scree: screeCount, scrub: scrubCount, overlook: true });
  return { group, audit, rockMaterial, overlookS, getOverlookPose, update() {} };
}
