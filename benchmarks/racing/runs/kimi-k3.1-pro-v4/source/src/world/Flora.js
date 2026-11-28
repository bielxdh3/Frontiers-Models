import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../core/math.js';
import { createPalm } from './Palms.js';

export const TREE_SPECIES = ['Stone pine', 'Olive', 'Cypress', 'Coastal palm'];

function cardsGeometry(cards, canopyCenter, cluster = false) {
  const positions = [], normals = [], uvs = [], indices = [];
  cards.forEach((card, index) => {
    const normal = card.center.clone().sub(canopyCenter).add(new THREE.Vector3(0, 0.45, 0)).normalize();
    const corners = [new THREE.Vector3(-card.width / 2, -card.height / 2, 0), new THREE.Vector3(card.width / 2, -card.height / 2, 0), new THREE.Vector3(card.width / 2, card.height / 2, 0), new THREE.Vector3(-card.width / 2, card.height / 2, 0)];
    const base = index * 4;
    for (const corner of corners) { corner.applyQuaternion(card.rotation).add(card.center); positions.push(...corner.toArray()); normals.push(...normal.toArray()); }
    const cell = index % 6, column = cell % 3, row = Math.floor(cell / 3), pad = 0.009;
    const u0 = cluster ? pad : column / 3 + pad, u1 = cluster ? 1 - pad : (column + 1) / 3 - pad;
    const v0 = cluster ? pad : 1 - (row + 1) / 2 + pad, v1 = cluster ? 1 - pad : 1 - row / 2 - pad;
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v1); indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geometry.setIndex(indices);
  geometry.userData = { alphaCutout: true, radialNormals: true }; return geometry;
}

export function createTreeGeometry(species, materials, seed = 1, cardDensity = 720) {
  if (species === 'Coastal palm') {
    const palm = createPalm(materials, seed), trunk = palm.getObjectByName('Palm branching trunk'), leaves = palm.getObjectByName('Textured palm fronds');
    leaves.geometry.userData = { alphaCutout: true, radialNormals: true };
    return { trunk: trunk.geometry, leaves: leaves.geometry, branchCount: 22, material: materials.foliage };
  }
  const random = mulberry32(seed), branches = [], cards = [], up = new THREE.Vector3(0, 1, 0);
  const height = species === 'Cypress' ? 10.5 : species === 'Stone pine' ? 8.8 : 5.8;
  const canopyCenter = new THREE.Vector3(0, species === 'Cypress' ? 6.3 : height * 0.80, 0);
  const branch = (a, b, ra, rb) => {
    const direction = b.clone().sub(a), length = direction.length();
    const geometry = new THREE.CylinderGeometry(rb, ra, length, 7, 1, false);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction.normalize());
    geometry.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), quaternion, new THREE.Vector3(1, 1, 1))); branches.push(geometry);
  };
  let previous = new THREE.Vector3();
  for (let segment = 1; segment <= 6; segment++) {
    const t = segment / 6, next = new THREE.Vector3(Math.sin(t * 2.1) * 0.18, height * t, Math.sin(t * 1.3) * 0.15);
    branch(previous, next, 0.27 * (1 - t * 0.55), 0.27 * (1 - t * 0.65)); previous = next;
  }
  const branchCount = species === 'Cypress' ? 18 : 11;
  for (let i = 0; i < branchCount; i++) {
    const angle = i * 2.399 + random() * 0.3, radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const startY = species === 'Cypress' ? 2.2 + i / branchCount * 7.2 : height * (0.40 + random() * 0.25);
    const length = species === 'Cypress' ? 1.25 * (1 - i / branchCount * 0.55) : species === 'Stone pine' ? 3.0 + random() * 1.4 : 2.0 + random() * 1.1;
    const a = new THREE.Vector3(0, startY, 0), b = a.clone().addScaledVector(radial, length).add(new THREE.Vector3(0, species === 'Stone pine' ? 1.4 : 0.8, 0));
    branch(a, b, 0.11, 0.035);
    const twig = b.clone().addScaledVector(radial, 0.65).add(new THREE.Vector3(0, 0.5, 0)); branch(b, twig, 0.04, 0.012);
  }
  const cardCount = cardDensity;
  for (let i = 0; i < cardCount; i++) {
    const angle = random() * Math.PI * 2, radial = Math.sqrt(random());
    let center, width, cardHeight;
    if (species === 'Cypress') {
      const y = 2.3 + random() * 8.4, radius = 1.25 * (1 - (y - 2.3) / 10.5) + 0.25;
      center = new THREE.Vector3(Math.cos(angle) * radial * radius, y, Math.sin(angle) * radial * radius); width = 0.38 + random() * 0.35; cardHeight = 0.65 + random() * 0.55;
    } else {
      const radius = species === 'Stone pine' ? 4.0 : 2.75;
      center = new THREE.Vector3(Math.cos(angle) * radial * radius, canopyCenter.y + (random() - 0.45) * (species === 'Stone pine' ? 1.8 : 3.4), Math.sin(angle) * radial * radius);
      width = 0.42 + random() * 0.45; cardHeight = 0.35 + random() * 0.45;
    }
    cards.push({ center, width, height: cardHeight, rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler((random() - 0.5) * 1.2, random() * Math.PI * 2, (random() - 0.5) * 0.7)) });
  }
  return { trunk: mergeGeometries(branches), leaves: cardsGeometry(cards, canopyCenter, true), branchCount: branchCount + 6, material: species === 'Cypress' ? materials.foliageFine : materials.foliage };
}

export function createGrassGeometry() {
  const cards = [];
  for (let i = 0; i < 5; i++) cards.push({ center: new THREE.Vector3((i % 2 - 0.5) * 0.24, 0.42, (i % 3 - 1) * 0.12), width: 0.48, height: 0.85, rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i * Math.PI / 5, (i - 2) * 0.08)) });
  return cardsGeometry(cards, new THREE.Vector3(0, -0.5, 0));
}
