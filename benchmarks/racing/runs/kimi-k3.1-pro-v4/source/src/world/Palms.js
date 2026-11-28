import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/math.js';

export function createPalm(materials, seed = 1) {
  const random = mulberry32(seed);
  const group = new THREE.Group();
  group.name = 'Coastal palm';
  group.userData.species = 'Coastal palm';
  const woodParts = [], positions = [], normals = [], uvs = [], indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const branch = (a, b, radiusA, radiusB) => {
    const direction = b.clone().sub(a), length = direction.length();
    const geometry = new THREE.CylinderGeometry(radiusB, radiusA, length, 9, 1, false);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction.normalize());
    geometry.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), quaternion, new THREE.Vector3(1, 1, 1)));
    woodParts.push(geometry);
  };

  const height = 7.4 + random() * 3.7;
  const lean = new THREE.Vector3((random() - 0.5) * 1.25, 0, (random() - 0.5) * 1.25);
  let previous = new THREE.Vector3(0, 0, 0);
  for (let segment = 1; segment <= 9; segment++) {
    const t = segment / 9;
    const next = new THREE.Vector3(lean.x * t * t, height * t, lean.z * t * t);
    branch(previous, next, 0.23 - t * 0.07, 0.23 - t * 0.075);
    previous = next;
  }
  const crown = previous.clone();

  for (let frond = 0; frond < 13; frond++) {
    const angle = frond / 13 * Math.PI * 2 + random() * 0.18;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const lateral = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const length = 3.0 + random() * 1.4;
    const lift = 0.8 + random() * 0.8;
    const nodes = [];
    for (let step = 0; step <= 7; step++) {
      const t = step / 7;
      nodes.push(crown.clone().addScaledVector(radial, length * t).add(new THREE.Vector3(0, Math.sin(t * Math.PI) * lift - t * t * (1.1 + random() * 0.35), 0)));
      if (step) branch(nodes[step - 1], nodes[step], 0.045 * (1 - t * 0.65), 0.045 * (1 - t * 0.78));
    }
    for (let leaflet = 0; leaflet < 11; leaflet++) {
      const t = 0.16 + leaflet / 11 * 0.80;
      const scaled = t * 7, index = Math.min(6, Math.floor(scaled));
      const center = nodes[index].clone().lerp(nodes[index + 1], scaled - index);
      for (const side of [-1, 1]) {
        const leafletLength = (0.45 + Math.sin(t * Math.PI) * 0.65) * (0.85 + random() * 0.25);
        const base = center.clone();
        const tip = center.clone().addScaledVector(lateral, side * leafletLength).addScaledVector(radial, 0.25 + t * 0.20).add(new THREE.Vector3(0, -0.12 - t * 0.22, 0));
        const along = tip.clone().sub(base).normalize();
        const across = new THREE.Vector3().crossVectors(along, up).normalize();
        const width = 0.18 + Math.sin(t * Math.PI) * 0.11;
        const vertex = positions.length / 3;
        const corners = [base.clone().addScaledVector(across, -width / 2), base.clone().addScaledVector(across, width / 2), tip.clone().addScaledVector(across, width / 2), tip.clone().addScaledVector(across, -width / 2)];
        const radialNormal = center.clone().sub(crown).add(new THREE.Vector3(0, 0.7, 0)).normalize();
        for (const corner of corners) { positions.push(...corner.toArray()); normals.push(...radialNormal.toArray()); }
        const cell = Math.floor(random() * 6), column = cell % 3, row = Math.floor(cell / 3);
        const u0 = column / 3 + 0.008, u1 = (column + 1) / 3 - 0.008;
        const v0 = 1 - (row + 1) / 2 + 0.008, v1 = 1 - row / 2 - 0.008;
        uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
        indices.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
      }
    }
  }

  const trunk = new THREE.Mesh(mergeGeometries(woodParts), materials.bark);
  trunk.name = 'Palm branching trunk';
  trunk.castShadow = trunk.receiveShadow = true;
  group.add(trunk);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const leafMaterial = materials.foliage ?? new THREE.MeshStandardMaterial({ color: 0x6f873c, side: THREE.DoubleSide });
  const leaves = new THREE.Mesh(geometry, leafMaterial);
  leaves.name = 'Textured palm fronds';
  leaves.castShadow = leaves.receiveShadow = true;
  leaves.userData = { alphaCutout: true, radialNormals: true };
  group.add(leaves);
  return group;
}
