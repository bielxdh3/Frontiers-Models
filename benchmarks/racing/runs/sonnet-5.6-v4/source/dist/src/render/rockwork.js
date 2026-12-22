// The cliff face and every boulder, drawn with the terrain's splat material so
// their rock is triplanar-mapped and matches the hillsides around them.
import * as THREE from 'three';
import { createNoise2D, createRng } from '../core/rng.js';

const CHUNK = 128;

/** Non-indexed geometry with the splat attributes the ground material reads. */
function splatGeometry(position, normal, splat) {
  const count = position.length / 3;
  const a = new Uint8Array(count * 4), b = new Uint8Array(count * 4), n = new Int8Array(count * 4);
  for (let i = 0; i < count; i++) {
    b[i * 4] = Math.round(splat[i * 2] * 255);
    b[i * 4 + 1] = Math.round(splat[i * 2 + 1] * 255);
    for (let c = 0; c < 3; c++) n[i * 4 + c] = Math.round(normal[i * 3 + c] * 127);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
  g.setAttribute('splatA', new THREE.BufferAttribute(a, 4, true));
  g.setAttribute('splatB', new THREE.BufferAttribute(b, 4, true));
  g.computeBoundingSphere();
  return g;
}

/** Mixes flat facet normals with smooth ones: craggy without looking low-poly. */
function facet(position, smooth, amount = 0.65) {
  const normal = new Float32Array(position.length);
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const face = new THREE.Vector3(), e = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < position.length; i += 9) {
    for (let k = 0; k < 3; k++) p[k].fromArray(position, i + k * 3);
    face.subVectors(p[2], p[1]).cross(e.subVectors(p[0], p[1])).normalize();
    for (let k = 0; k < 3; k++) {
      n.fromArray(smooth, i + k * 3).lerp(face, amount).normalize();
      n.toArray(normal, i + k * 3);
    }
  }
  return normal;
}

export function buildCliffMesh(world, cliffs, material) {
  const group = new THREE.Group();
  group.name = 'cliffs';
  for (const run of cliffs) {
    const cols = run.length, rows = run[0].column.length;
    const grid = new THREE.BufferGeometry();
    const pos = new Float32Array(cols * rows * 3);
    run.forEach((c, i) => c.column.forEach((p, j) => pos.set(p, (i * rows + j) * 3)));
    const index = [];
    for (let i = 0; i < cols - 1; i++) {
      for (let j = 0; j < rows - 1; j++) {
        const a = i * rows + j, b = (i + 1) * rows + j, c = b + 1, d = a + 1;
        index.push(a, d, c, a, c, b);
      }
    }
    grid.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    grid.setIndex(index);
    grid.computeVertexNormals();
    // the face must look at the road
    const mid = run[cols >> 1];
    const f = world.track.at(mid.s);
    const nm = grid.attributes.normal;
    let towards = 0;
    for (let j = 1; j < rows - 1; j++) {
      const k = (cols >> 1) * rows + j;
      towards += -(nm.getX(k) * f.rx + nm.getZ(k) * f.rz);
    }
    if (towards < 0) {
      for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
      grid.setIndex(index);
      grid.computeVertexNormals();
    }
    const flat = grid.toNonIndexed();
    const position = flat.attributes.position.array;
    const splat = new Float32Array((position.length / 3) * 2);
    // nearly all rock: flat ledge facets would otherwise show through as tan soil cards
    for (let i = 0; i < splat.length; i += 2) { splat[i] = 0.08; splat[i + 1] = 0.92; }
    const mesh = new THREE.Mesh(splatGeometry(position, facet(position, flat.attributes.normal.array, 0.6), splat), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.name = 'cliff';
    group.add(mesh);
  }
  return group;
}

/** Boulders stuck into the cliff face to break up its silhouette. */
export function cliffBoulders(world, cliffs) {
  const rng = createRng(`${world.seed}/cliff-boulders`);
  const out = [];
  for (const run of cliffs) {
    for (let i = 1; i < run.length - 1; i += rng.int(1, 3)) {
      const { s, column } = run[i];
      const row = rng.int(2, column.length - 2);
      const r = rng.range(0.45, row > column.length - 4 ? 1.5 : 1.05);
      const f = world.track.at(s);
      const [x, y, z] = column[row];
      out.push({ x: x + f.rx * r * 0.72, z: z + f.rz * r * 0.72, y: y - r * 0.5, r, h: r * rng.range(0.8, 1.5), seed: rng.int(1, 1e9) });
    }
  }
  return out;
}

function rockShape(seed, detail) {
  const rng = createRng(`rock-shape-${seed}`);
  const noise = createNoise2D(`rock-noise-${seed}`);
  const base = new THREE.IcosahedronGeometry(1, detail);
  const p = base.attributes.position;
  const planes = Array.from({ length: 7 }, () => ({
    n: new THREE.Vector3(rng.range(-1, 1), rng.range(-0.4, 1), rng.range(-1, 1)).normalize(),
    d: rng.range(0.62, 0.9)
  }));
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const lumps = noise.fbm(v.x * 1.8 + v.y * 0.9 + 3, v.z * 1.8 - v.y * 1.1, 3);
    const fine = noise.fbm(v.x * 4.5 - v.z * 1.5, v.y * 4.5 + v.z * 2.1 + 7, 2);
    const grit = noise.fbm(v.x * 9 + v.y * 4 - 5, v.z * 9 - v.y * 3, 2);
    v.multiplyScalar(0.68 + lumps * 0.62 + (fine - 0.5) * 0.24 + (grit - 0.5) * 0.09);
    // flat fracture faces
    for (const plane of planes) {
      const over = v.dot(plane.n) - plane.d;
      if (over > 0) v.addScaledVector(plane.n, -over * 0.84);
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  base.computeVertexNormals(); // non-indexed: these are the facet normals
  return { position: p.array, normal: base.attributes.normal.array };
}

/** Merged boulder meshes per chunk. */
export function buildRocks(world, rocks, material, { low = false } = {}) {
  const pebbles = Array.from({ length: 4 }, (_, i) => rockShape(i + 30, 1));
  const small = Array.from({ length: 4 }, (_, i) => rockShape(i, low ? 1 : 2));
  const big = Array.from({ length: 5 }, (_, i) => rockShape(i + 10, low ? 2 : 4));
  const huge = low ? big : Array.from({ length: 3 }, (_, i) => rockShape(i + 20, 6));
  const chunks = new Map();
  for (const rock of rocks) {
    if (low && rock.shingle && rock.seed % 2) continue;
    const key = `${Math.floor(rock.x / CHUNK)},${Math.floor(rock.z / CHUNK)}${rock.shingle ? ',s' : ''}`;
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(rock);
  }
  const group = new THREE.Group();
  group.name = 'rocks';
  const q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4();
  const scale = new THREE.Vector3(), centre = new THREE.Vector3(), v = new THREE.Vector3();
  const f = {};
  for (const list of chunks.values()) {
    const shapes = list.map((r) => {
      const set = r.shingle ? pebbles : r.foot || r.r < 0.7 ? small : r.r < 1.8 ? big : huge;
      return set[r.seed % set.length];
    });
    const total = shapes.reduce((n, s) => n + s.position.length, 0);
    const position = new Float32Array(total), round = new Float32Array(total);
    const splat = new Float32Array((total / 3) * 2);
    let offset = 0, nearest = Infinity;
    list.forEach((rock, i) => {
      const shape = shapes[i];
      e.set((((rock.seed >> 3) % 100) - 50) / 160, (rock.seed % 628) / 100, (((rock.seed >> 11) % 100) - 50) / 160);
      q.setFromEuler(e);
      scale.set(rock.r * 1.06, rock.h * 0.78, rock.r * 1.06);
      centre.set(rock.x, rock.y + rock.h * 0.4, rock.z);
      m.compose(centre, q, scale);
      for (let k = 0; k < shape.position.length; k += 3) {
        v.fromArray(shape.position, k).applyMatrix4(m).toArray(position, offset + k);
        v.sub(centre).normalize().toArray(round, offset + k);
        // shingle varies in tone from stone to stone
        const dry = rock.shingle ? (rock.seed % 5) / 6 : rock.sea ? 0 : 0.25;
        splat[((offset + k) / 3) * 2] = dry;
        splat[((offset + k) / 3) * 2 + 1] = 1 - dry;
      }
      offset += shape.position.length;
      const p = world.track.project(rock.x, rock.z, -1, f);
      nearest = Math.min(nearest, p.dist);
    });
    // face normals of the scaled shapes, softened towards a sphere
    const normal = facet(position, round, 0.55);
    const mesh = new THREE.Mesh(splatGeometry(position, normal, splat), material);
    mesh.castShadow = nearest < 70 && !list[0].shingle;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.name = 'boulders';
    group.add(mesh);
  }
  return group;
}

/** Sea rocks nearest the road, for the ocean's foam rings. */
export function foamRocks(world, rocks, max) {
  const f = {};
  return rocks
    .filter((r) => r.sea && !r.foot && r.r > 0.7)
    // beach outcrops are what the player sees at the water's edge, so they rank closer
    .map((r) => ({ x: r.x, z: r.z, r: r.r * 0.95, dist: world.track.project(r.x, r.z, -1, f).dist - (r.outcrop ? 40 : 0) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, max);
}
