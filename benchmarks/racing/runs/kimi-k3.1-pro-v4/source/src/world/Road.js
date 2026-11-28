import * as THREE from 'three';

export function createRoadRibbon(track, offsetA, offsetB, material, { yOffset = 0, step = 1, filter = null, name = 'Road ribbon' } = {}) {
  const positions = [], uvs = [], indices = [];
  let vertex = 0;
  for (let i = 0; i < track.count; i += step) {
    const j = (i + step) % track.count;
    if (filter && !filter(track.samples[i], i)) continue;
    const a = track.samples[i], b = track.samples[j];
    for (const [sample, v] of [[a, a.s], [b, i + step >= track.count ? track.length : b.s]]) {
      for (const offsetFn of [offsetA, offsetB]) {
        const offset = typeof offsetFn === 'function' ? offsetFn(sample) : offsetFn;
        positions.push(sample.position.x + sample.right.x * offset, track.roadHeight(sample, offset) + yOffset, sample.position.z + sample.right.z * offset);
        uvs.push(offset / 4, v / 4);
      }
    }
    indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
    vertex += 4;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.userData.source = 'track.json sampled road vertices';
  return mesh;
}

export function buildRoad(track, materials) {
  const group = new THREE.Group();
  group.name = 'Spline-derived road and integrated shoulders';
  const asphalt = createRoadRibbon(track, s => -s.width / 2, s => s.width / 2, materials.asphalt, { name: 'Road visual mesh + physics collider data' });
  asphalt.userData.physicsCollider = true;
  group.add(asphalt);
  group.add(createRoadRibbon(track, s => -s.width / 2 - 1.6, s => -s.width / 2, materials.shoulder, { yOffset: -0.025, name: 'Left integrated shoulder' }));
  group.add(createRoadRibbon(track, s => s.width / 2, s => s.width / 2 + 1.6, materials.shoulder, { yOffset: -0.025, name: 'Right integrated shoulder' }));
  for (const side of [-1, 1]) {
    group.add(createRoadRibbon(track, s => side * (s.width / 2 - 0.42), s => side * (s.width / 2 - 0.28), materials.line, { yOffset: 0.012, name: 'Conforming edge line' }));
  }
  group.add(createRoadRibbon(track, -0.07, 0.07, materials.line, { yOffset: 0.014, step: 5, filter: (_, i) => Math.floor(i / 5) % 2 === 0, name: 'Conforming dashed center line' }));
  return { group, asphalt };
}
