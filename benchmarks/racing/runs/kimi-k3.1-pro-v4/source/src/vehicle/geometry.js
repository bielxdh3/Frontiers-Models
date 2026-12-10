import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function addMesh(parent, geometry, material, name, position = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) mesh.position.set(...position);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function rounded(parent, size, position, material, name, radius = 0.04, segments = 2) {
  return addMesh(parent, new RoundedBoxGeometry(...size, segments, radius), material, name, position);
}

export function beam(parent, a, b, width, depth, material, name = 'Structural beam') {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const mesh = addMesh(parent, new RoundedBoxGeometry(width, depth, direction.length(), 1, Math.min(width, depth) * 0.25), material, name);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.normalize());
  return mesh;
}

export function panel(parent, { name, material, x0, x1, z0, z1, nx = 12, nz = 12, height }) {
  const positions = [], uvs = [], indices = [];
  for (let iz = 0; iz <= nz; iz++) {
    const v = iz / nz, z = z0 + (z1 - z0) * v;
    for (let ix = 0; ix <= nx; ix++) {
      const u = ix / nx, x = x0 + (x1 - x0) * u;
      positions.push(x, height(x, z, u, v), z); uvs.push(u, v);
    }
  }
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const a = z * (nx + 1) + x, b = a + 1, c = a + nx + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return addMesh(parent, geometry, material, name);
}

export function sideExtrusion(parent, shape, side, material, name, { inner = 0.82, depth = 0.12, bevel = 0.018 } = {}) {
  let geometry = new THREE.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 32 });
  if (geometry.index) geometry = geometry.toNonIndexed();
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i);
    p.setXYZ(i, side * (inner + sz), sy, sx);
  }
  // The positive-side basis reflection reverses winding; restore outward faces explicitly.
  if (side > 0) {
    for (const attribute of Object.values(geometry.attributes)) {
      const array = attribute.array, size = attribute.itemSize;
      for (let i = 0; i < p.count; i += 3) for (let c = 0; c < size; c++) {
        const a = (i + 1) * size + c, b = (i + 2) * size + c;
        [array[a], array[b]] = [array[b], array[a]];
      }
    }
  }
  geometry.computeVertexNormals();
  return addMesh(parent, geometry, material, name);
}

export function mergeParts(geometries) {
  const merged = mergeGeometries(geometries, false);
  geometries.forEach(g => g.dispose());
  return merged;
}

export function transformed(geometry, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const g = geometry.clone();
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)), new THREE.Vector3(...scale));
  g.applyMatrix4(matrix);
  return g;
}
