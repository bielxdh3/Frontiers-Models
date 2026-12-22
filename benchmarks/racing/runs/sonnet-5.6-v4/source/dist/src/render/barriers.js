// Walls, parapets, guardrail and fences built exactly on the collision lines in
// layout.js, so every barrier the car can hit is one the player can see.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mod } from '../core/math.js';
import { VERGE } from '../world/world.js';
import { addNightLights } from './glsl.js';

const CHUNK = 64;

// Cross-sections in (q = metres outward from the barrier line, y above ground),
// listed from the road-facing base over the top to the back.
const WALLS = {
  seawall: { wall: [[0.02, -0.35], [0.02, 0.5], [0.45, 0.5], [0.45, -1.4]], cap: [[-0.05, 0.5], [-0.05, 0.63], [0.52, 0.63], [0.52, 0.5]], stone: 'sea' },
  parapet: { wall: [[0.02, -0.35], [0.02, 0.82], [0.42, 0.82], [0.42, -1.6]], cap: [[-0.04, 0.82], [-0.04, 0.96], [0.48, 0.96], [0.48, 0.82]], stone: 'sea' },
  rock: { wall: [[0.02, -0.35], [0.06, 0.62], [0.2, 0.74], [0.55, 0.7], [0.7, -0.3]], cap: null, stone: 'retaining' }
};

class Sweep {
  constructor() { this.pos = []; this.uv = []; this.index = []; this.prev = null; this.along = 0; }
  ring(points, along) {
    // duplicate vertices between profile segments keep the edges crisp
    const base = this.pos.length / 3;
    let v = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      this.uv.push(along, v, along, v + len);
      v += len;
    }
    const count = (points.length - 1) * 2;
    if (this.prev !== null) {
      for (let i = 0; i < count; i += 2) {
        const a = this.prev + i, b = base + i;
        if (this.flip) this.index.push(a, b + 1, a + 1, a, b, b + 1);
        else this.index.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
    this.prev = base;
  }
  cap(points, outward) {
    const base = this.pos.length / 3;
    for (const p of points) { this.pos.push(p.x, p.y, p.z); this.uv.push(p.q, p.h); }
    for (let i = 1; i < points.length - 1; i++) {
      if (outward) this.index.push(base, base + i, base + i + 1);
      else this.index.push(base, base + i + 1, base + i);
    }
  }
  cut() { this.prev = null; }
  geometry() {
    if (!this.index.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

function surface(assets, atmosphere, night, id, tile, color, extra = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    map: assets.tiled(id, 'diff', tile),
    normalMap: assets.tiled(id, 'nor', tile),
    roughnessMap: assets.tiled(id, 'arm', tile),
    aoMap: assets.tiled(id, 'arm', tile),
    roughness: 1,
    side: THREE.DoubleSide,
    ...extra
  });
  atmosphere.register(material, (shader) => addNightLights(shader, night, { cars: true }), 'barrier');
  return material;
}

export function createBarrierMaterials(assets, atmosphere, night) {
  const std = (params, key) => {
    const m = new THREE.MeshStandardMaterial(params);
    atmosphere.register(m, (shader) => addNightLights(shader, night, { cars: true }), key);
    return m;
  };
  const acg = (name, tile) => {
    const t = assets.tiled(name, 'nor', tile);
    return t;
  };
  return {
    sea: surface(assets, atmosphere, night, 'stone_wall', 2.4, new THREE.Color(1.05, 0.99, 0.9)),
    retaining: surface(assets, atmosphere, night, 'rustic_stone_wall_02', 2.2, new THREE.Color(1.05, 1.0, 0.94)),
    coping: surface(assets, atmosphere, night, 'concrete_wall_003', 1.8, new THREE.Color(0.92, 0.88, 0.8)),
    wood: surface(assets, atmosphere, night, 'weathered_brown_planks', 1.6, new THREE.Color(1.0, 0.92, 0.82)),
    steel: std({
      // the scanned steel is polished (mean roughness 0.19); galvanised rail is matter
      color: 0xb4b8bc, metalness: 0.72, roughness: 2.6,
      map: assets.tiled('metal', 'diff', 1.2), roughnessMap: assets.tiled('metal', 'rough', 1.2), normalMap: acg('metal', 1.2),
      side: THREE.DoubleSide
    }, 'steel'),
    // painted-plaster photograph as the paint film, tinted to off-white
    white: std({
      color: new THREE.Color(1.7, 1.84, 1.72), map: assets.tiled('painted_plaster_wall', 'diff', 1.2), metalness: 0.25, roughness: 0.8,
      roughnessMap: assets.tiled('paint', 'rough', 1.0), normalMap: assets.tiled('paint', 'nor', 1.0)
    }, 'paint')
  };
}

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function buildBarriers(world, materials) {
  const { track, layout } = world;
  const group = new THREE.Group();
  group.name = 'barriers';
  const n = track.count;
  const f = {};

  const lineAt = (s, side) => {
    track.at(s, f);
    const dist = layout.barrier(s, side);
    const d = side * dist;
    const ground = world.roadHeight(s, side * Math.min(dist, f.halfW + VERGE));
    return { x: f.x + f.rx * d, z: f.z + f.rz * d, y: ground, ox: f.rx * side, oz: f.rz * side, heading: f.heading };
  };
  const place = (p, q, h) => ({ x: p.x + p.ox * q, y: p.y + h, z: p.z + p.oz * q, q, h });

  const posts = {
    guardrail: { geometry: box(0.09, 0.92, 0.12, 0, 0.33, 0), material: materials.steel, spacing: 2, q: 0.1 },
    // a concrete footing under every guardrail post, placed with the posts
    footing: { geometry: box(0.3, 0.2, 0.34, 0, 0.0, 0), material: materials.coping, spacing: 2, q: 0.1 },
    fence: { geometry: box(0.15, 1.35, 0.15, 0, 0.45, 0), material: materials.wood, spacing: 2.6, q: 0.07 },
    rail: { geometry: mergeGeometries([new THREE.CylinderGeometry(0.035, 0.035, 1.25, 8).translate(0, 0.3, 0), new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.94, 0)]), material: materials.white, spacing: 2.2, q: 0.05 }
  };

  for (const side of [-1, 1]) {
    for (let start = 0; start < n; start += Math.round(CHUNK / track.ds)) {
      const end = Math.min(n, start + Math.round(CHUNK / track.ds));
      const sweeps = {};
      const sweep = (key) => {
        if (!sweeps[key]) { sweeps[key] = new Sweep(); sweeps[key].flip = side > 0; }
        return sweeps[key];
      };
      const instances = {};
      const typeAt = (k) => layout.barrierType(track.samples[mod(k, n)].s, side);
      for (let k = start; k <= end; k++) {
        const s = track.samples[mod(k, n)].s;
        const along = k * track.ds;
        const type = typeAt(k);
        const active = new Set();
        const wall = WALLS[type];
        if (wall) {
          const p = lineAt(s, side);
          const starts = typeAt(k - 1) !== type, ends = typeAt(k + 1) !== type;
          const parts = [[wall.stone, wall.wall], ...(wall.cap ? [['coping', wall.cap]] : [])];
          for (const [mat, profile] of parts) {
            const key = `${type}:${mat}`;
            const pts = profile.map(([q, h]) => place(p, q, h));
            const sw = sweep(key);
            if (starts) sw.cap(pts, side < 0);
            sw.ring(pts, along);
            if (ends) sw.cap(pts, side > 0);
            active.add(key);
          }
        } else if (type === 'guardrail') {
          const p = lineAt(s, side);
          const key = 'guardrail:steel';
          const beam = [[0.03, 0.4], [-0.025, 0.47], [0.02, 0.555], [-0.025, 0.64], [0.03, 0.71]].map(([q, h]) => place(p, q, h));
          sweep(key).ring(beam, along);
          active.add(key);
        } else if (type === 'fence') {
          const p = lineAt(s, side);
          for (const [h, key] of [[0.52, 'fence:wood'], [0.9, 'fence2:wood']]) {
            const rail = [[0.0, h], [0.0, h + 0.13], [0.06, h + 0.13], [0.06, h], [0.0, h]].map(([q, y]) => place(p, q, y));
            sweep(key).ring(rail, along);
            active.add(key);
          }
        } else if (type === 'rail') {
          const p = lineAt(s, side);
          for (const [h, key] of [[0.48, 'rail:white'], [0.86, 'rail2:white']]) {
            const r = 0.032;
            const tube = [[-r, h], [0, h + r], [r, h], [0, h - r], [-r, h]].map(([q, y]) => place(p, q + 0.05, y));
            sweep(key).ring(tube, along);
            active.add(key);
          }
        }
        for (const key in sweeps) if (!active.has(key)) sweeps[key].cut();
      }
      // posts, spaced by arc length
      for (const [type, post] of Object.entries(posts)) {
        const s0 = start * track.ds, s1 = end * track.ds;
        for (let s = Math.ceil(s0 / post.spacing) * post.spacing; s < s1; s += post.spacing) {
          if (layout.barrierType(s, side) !== type) continue;
          const p = lineAt(s, side);
          const at = place(p, post.q, 0);
          const matrix = new THREE.Matrix4().makeRotationY(-p.heading).setPosition(at.x, at.y, at.z);
          (instances[type] ??= []).push(matrix);
          if (type === 'guardrail') (instances.footing ??= []).push(matrix);
        }
      }
      for (const [key, sw] of Object.entries(sweeps)) {
        const g = sw.geometry();
        if (!g) continue;
        const mesh = new THREE.Mesh(g, materials[key.split(':')[1]]);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.name = `barrier_${key}`;
        group.add(mesh);
      }
      // Posts are merged, not instanced: they share materials with the rails, and a
      // material drawn both ways makes three.js rebuild its program key on every switch.
      for (const [type, list] of Object.entries(instances)) {
        const post = posts[type];
        const mesh = new THREE.Mesh(mergeGeometries(list.map((m) => post.geometry.clone().applyMatrix4(m))), post.material);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.name = `posts_${type}`;
        group.add(mesh);
      }
    }
  }
  return group;
}
