// Vegetation: branching trunks (architecture material, scanned bark) carrying
// leaf-cluster cards cut from scanned leaves. Card normals radiate from the
// canopy centre so crowns shade as volumes; leaves sway and glow when backlit.
// Instances are merged per chunk with a simplified far level.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { L } from './arch.js';
import { MeshBuilder } from './builder.js';
import { cellRect } from './foliage-layout.js';
import { addNightLights } from './glsl.js';
import { tone } from './houses.js';

const UP = new THREE.Vector3(0, 1, 0);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

/** Accumulates leaf cards. */
class Cards {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.sway = []; this.index = []; }

  vertex(p, n, u, v, color, sway) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.col.push(color[0], color[1], color[2]);
    this.sway.push(sway);
    return this.pos.length / 3 - 1;
  }

  /**
   * Quad centred on c with half-extents U (width) and W (height). Normals come
   * from `centre` (canopy volume) or are fixed to `normal`.
   */
  card(c, U, W, cell, { centre = null, normal = null, up = 0.35, tint = [1, 1, 1], sway = 0.5 } = {}) {
    const [u0, v0, u1, v1] = cellRect(cell);
    const [s0, s1] = Array.isArray(sway) ? sway : [sway, sway];
    const C = V(c), u = V(U), w = V(W);
    const corners = [
      [C.clone().sub(u).sub(w), u0, v0, s0], [C.clone().add(u).sub(w), u1, v0, s0],
      [C.clone().add(u).add(w), u1, v1, s1], [C.clone().sub(u).add(w), u0, v1, s1]
    ];
    const fixed = normal ? V(normal).normalize() : null;
    const middle = centre ? V(centre) : null;
    const ids = corners.map(([p, tu, tv, s]) => {
      const n = fixed ? fixed : middle ? p.clone().sub(middle).normalize().addScaledVector(UP, up).normalize() : u.clone().cross(w).normalize();
      return this.vertex(p, n, tu, tv, tint, s);
    });
    this.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    return this;
  }

  /** Card facing outward from `centre`, with a random roll. */
  leaf(p, centre, size, cell, rng, opts = {}) {
    const r = V(p).sub(V(centre)).normalize();
    r.x += rng.range(-0.35, 0.35);
    r.y += rng.range(-0.2, 0.45);
    r.z += rng.range(-0.35, 0.35);
    r.normalize();
    const u = new THREE.Vector3().crossVectors(UP, r);
    if (u.lengthSq() < 1e-3) u.set(1, 0, 0);
    u.normalize();
    const w = new THREE.Vector3().crossVectors(r, u).normalize();
    const roll = rng.range(-0.9, 0.9);
    const a = u.clone().multiplyScalar(Math.cos(roll)).addScaledVector(w, Math.sin(roll)).multiplyScalar(size);
    const b = w.clone().multiplyScalar(Math.cos(roll)).addScaledVector(u, -Math.sin(roll)).multiplyScalar(size);
    return this.card(p, a.toArray(), b.toArray(), cell, { centre, ...opts });
  }

  build() {
    if (!this.index.length) return null;
    return {
      count: this.pos.length / 3,
      position: new Float32Array(this.pos), normal: new Float32Array(this.nor), uv: new Float32Array(this.uv),
      color: new Float32Array(this.col), sway: new Float32Array(this.sway), index: this.index
    };
  }
}

/** Raw arrays of a builder's mesh; merged instances are packed again later. */
function woodData(mb) {
  if (!mb.index.length) return null;
  return {
    count: mb.vertexCount, position: mb.pos, normal: mb.nor, uv: mb.uv,
    color: mb.col, surf: mb.surf, glow: mb.glw, index: mb.index
  };
}

// ---------------------------------------------------------------- tree shapes
function pine(rng, far) {
  const cards = new Cards(), wood = new MeshBuilder();
  const H = rng.range(5.6, 7.0);
  const lx = rng.range(-0.8, 0.8), lz = rng.range(-0.8, 0.8);
  wood.paint(L.pineBark, tone(0xffffff, 0.95), 1);
  wood.tube([[0, -0.4, 0], [lx * 0.25, H * 0.36, lz * 0.25], [lx * 0.72, H * 0.72, lz * 0.72], [lx, H, lz]], [0.36, 0.27, 0.22, 0.19], far ? 5 : 8);
  const centre = [lx, H + 0.2, lz];
  const R = rng.range(3.3, 4.3);
  const ends = [];
  const branches = far ? 3 : 6;
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + rng.range(-0.35, 0.35);
    const reach = R * rng.range(0.55, 0.88);
    const end = [lx + Math.cos(a) * reach, H + rng.range(1.0, 1.7), lz + Math.sin(a) * reach];
    wood.tube([[lx * 0.9, H - 0.6, lz * 0.9], [lx + Math.cos(a) * reach * 0.42, H + rng.range(0.5, 0.9), lz + Math.sin(a) * reach * 0.42], end], [0.14, 0.09, 0.04], far ? 3 : 5);
    ends.push(end);
  }
  const clumps = far ? 9 : 27;
  for (let i = 0; i < clumps; i++) {
    let p = ends[i];
    if (!p) {
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng()) * R;
      p = [lx + Math.cos(a) * r, H + 1.05 + (1 - (r / R) ** 2) * 1.15 + rng.range(-0.35, 0.35), lz + Math.sin(a) * r];
    }
    const size = (far ? 1.75 : 1.08) * rng.range(0.85, 1.2);
    const cell = rng.chance(0.5) ? 'pineA' : 'pineB';
    const yaw = rng.range(0, Math.PI * 2), c = Math.cos(yaw) * size, s = Math.sin(yaw) * size;
    const shade = 0.82 + 0.3 * Math.min(1, (p[1] - H - 0.8) / 1.6);
    const tint = [shade, shade, shade];
    cards.card([p[0], p[1] + 0.2, p[2]], [c, rng.range(-0.3, 0.3), s], [-s, rng.range(-0.3, 0.3), c], cell, { centre, up: 0.55, tint, sway: 0.6 });
    cards.card(p, [c, 0, s], [0, size * 0.62, 0], cell, { centre, up: 0.3, tint, sway: 0.6 });
    if (!far) cards.card(p, [-s, 0, c], [0, size * 0.55, 0], cell, { centre, up: 0.3, tint, sway: 0.6 });
  }
  return { leaf: cards.build(), wood: woodData(wood) };
}

function olive(rng, far) {
  const cards = new Cards(), wood = new MeshBuilder();
  const H = rng.range(1.2, 1.8);
  const fork = [rng.range(-0.3, 0.3), H, rng.range(-0.3, 0.3)];
  wood.paint(L.bark, tone(0xd9d2c4, 0.95), 1);
  wood.tube([[0, -0.4, 0], [rng.range(-0.18, 0.18), H * 0.5, rng.range(-0.18, 0.18)], fork], [0.38, 0.25, 0.22], far ? 5 : 8);
  const centre = [fork[0], H + 1.45, fork[2]];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const end = [fork[0] + Math.cos(a) * 1.25, H + rng.range(1.2, 1.9), fork[2] + Math.sin(a) * 1.25];
    wood.tube([fork, [fork[0] + Math.cos(a) * 0.45, H + rng.range(0.55, 0.9), fork[2] + Math.sin(a) * 0.45], end], [0.16, 0.09, 0.035], far ? 3 : 5);
  }
  const n = far ? 20 : 54;
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, Math.PI * 2), e = Math.asin(rng.range(-0.72, 1)), rr = rng.range(0.55, 1);
    const p = [centre[0] + Math.cos(e) * Math.cos(a) * 2.25 * rr, centre[1] + Math.sin(e) * 1.45 * rr, centre[2] + Math.cos(e) * Math.sin(a) * 2.25 * rr];
    const shade = 0.84 + 0.24 * rr;
    cards.leaf(p, centre, (far ? 1.05 : 0.68) * rng.range(0.85, 1.2), rng.chance(0.5) ? 'oliveA' : 'oliveB', rng, { up: 0.4, tint: [shade, shade, shade], sway: 0.55 });
  }
  return { leaf: cards.build(), wood: woodData(wood) };
}

function cypress(rng, far) {
  const cards = new Cards(), wood = new MeshBuilder();
  const H = rng.range(8, 11), R = rng.range(0.85, 1.15);
  wood.paint(L.bark, tone(0xb4a494, 0.9), 1);
  wood.tube([[0, -0.4, 0], [0, H * 0.34, 0]], [0.26, 0.12], 5);
  const radius = (t) => R * Math.sin(Math.PI * Math.min(0.96, 0.13 + t * 0.85)) ** 0.7 * (1 - 0.22 * t);
  const levels = far ? 4 : 11;
  const h = (H / levels) * (far ? 0.95 : 1.15);
  for (let i = 0; i < levels; i++) {
    const t = (i + 0.5) / levels;
    const y = 0.45 + t * (H - 0.9), r = radius(t);
    const shade = 0.82 + 0.26 * t;
    const tint = [shade, shade, shade];
    const around = far ? 3 : 4;
    for (let k = 0; k < around; k++) {
      const a = (k / around) * Math.PI * 2 + i * 0.8 + rng.range(-0.25, 0.25);
      const ox = Math.cos(a), oz = Math.sin(a);
      cards.card([ox * r * 0.5, y + rng.range(-0.15, 0.15), oz * r * 0.5], [-oz * r, 0, ox * r], [ox * 0.14, h, oz * 0.14], rng.chance(0.5) ? 'cypressA' : 'cypressB', { normal: [ox, 0.4, oz], tint, sway: t * 0.45 });
    }
    if (!far) {
      const a = i * 1.9;
      cards.card([0, y, 0], [Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08], [0, h, 0], 'cypressA', { centre: [0, y - 1.5, 0], tint, sway: t * 0.45 });
    }
  }
  for (const a of [0, Math.PI / 2]) cards.card([0, H - 0.25, 0], [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], [0, 0.8, 0], 'cypressA', { centre: [0, H - 2, 0], tint: [1.05, 1.05, 1.05], sway: 0.55 });
  return { leaf: cards.build(), wood: woodData(wood) };
}

function palm(rng, far) {
  const cards = new Cards(), wood = new MeshBuilder();
  const H = rng.range(5.6, 8), bend = rng.range(0.25, 1.3);
  wood.paint(L.palmBark, tone(0xa8957e, 1.0), 1);
  wood.tube([[0, -0.4, 0], [bend * 0.12, H * 0.3, 0], [bend * 0.48, H * 0.66, 0], [bend, H, 0]], [0.29, 0.2, 0.18, 0.17], far ? 5 : 9);
  wood.paint(L.palmBark, tone(0x9a9058, 1.0), 1);
  wood.lathe(bend, 0, [[0.17, H - 0.15], [0.33, H + 0.2], [0.24, H + 0.55], [0.06, H + 0.8]], far ? 6 : 10);
  if (!far) {
    wood.flat(0x6b4a22, 0.8);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7;
      wood.lathe(bend + Math.cos(a) * 0.3, Math.sin(a) * 0.3, [[0.01, H - 0.2], [0.12, H - 0.08], [0.1, H + 0.06], [0.01, H + 0.12]], 7);
    }
  }
  const [u0, v0, u1, v1] = cellRect('palm');
  const half = (v1 - v0) / 2;
  const fronds = far ? 10 : 17;
  const segments = far ? 3 : 7;
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.399963 + rng.range(-0.2, 0.2);
    const rank = i / fronds; // young fronds stand, old ones hang
    const elev = 1.25 - rank * 1.5 + rng.range(-0.12, 0.12);
    const length = rng.range(2.7, 3.5) * (rank < 0.15 ? 0.75 : 1);
    const k = rng.int(0, 1);
    const va = v0 + k * half + 0.002, vb = v0 + (k + 1) * half - 0.002;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const normal = dir.clone().multiplyScalar(0.45).addScaledVector(UP, 0.85).normalize();
    const dry = rank > 0.86 ? [1.35, 1.0, 0.6] : [1, 1, 1];
    let previous = null;
    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const mid = new THREE.Vector3(bend, H + 0.45, 0)
        .addScaledVector(dir, length * t * Math.cos(elev))
        .addScaledVector(UP, length * (t * Math.sin(elev) - 0.72 * t * t));
      const width = 0.72 * Math.sin(Math.PI * Math.min(0.97, 0.1 + t * 0.9)) ** 0.7 + 0.03;
      const left = mid.clone().addScaledVector(side, width).addScaledVector(UP, -width * 0.42);
      const right = mid.clone().addScaledVector(side, -width).addScaledVector(UP, -width * 0.42);
      const u = u0 + t * (u1 - u0);
      const row = [
        cards.vertex(left, normal, u, vb, dry, t * 0.9),
        cards.vertex(mid, normal, u, (va + vb) / 2, dry, t * 0.8),
        cards.vertex(right, normal, u, va, dry, t * 0.9)
      ];
      if (previous) {
        for (let j = 0; j < 2; j++) cards.index.push(previous[j], row[j], row[j + 1], previous[j], row[j + 1], previous[j + 1]);
      }
      previous = row;
    }
  }
  return { leaf: cards.build(), wood: woodData(wood) };
}

// ---------------------------------------------------------------- shrubs, grass, pots
const SHRUB_CELLS = { oleander: ['oleander'], bougain: ['bougain'], broad: ['broadA', 'broadB'], herb: ['herb'], broom: ['broom'], ivy: ['ivy'] };

function shrub(species) {
  return (rng, far) => {
    const cards = new Cards();
    const cell = rng.pick(SHRUB_CELLS[species]);
    const low = species === 'ivy';
    if (!low) {
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3 + rng.range(-0.3, 0.3), w = rng.range(0.56, 0.7), h = rng.range(0.48, 0.6);
        cards.card([rng.range(-0.1, 0.1), h - 0.08, rng.range(-0.1, 0.1)], [Math.cos(a) * w, 0, Math.sin(a) * w], [0, h, 0], cell, { centre: [0, 0.2, 0], up: 0.5, sway: [0, 0.35] });
      }
    }
    const n = far ? 3 : low ? 9 : 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = low ? Math.sqrt(rng()) * 0.75 : rng.range(0.22, 0.52);
      const p = [Math.cos(a) * r, low ? rng.range(0.06, 0.24) : rng.range(0.34, 0.86), Math.sin(a) * r];
      cards.leaf(p, [0, low ? -0.8 : 0.2, 0], rng.range(0.32, 0.46) * (far ? 1.5 : 1), cell, rng, { up: 0.45, sway: 0.35 });
    }
    return { leaf: cards.build(), wood: null };
  };
}

function agave(rng) {
  const wood = new MeshBuilder();
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399963, elev = 1.35 - (i / 18) * 1.15;
    const length = rng.range(0.55, 0.85);
    const dx = Math.cos(a), dz = Math.sin(a);
    wood.flat(tone(0x6f9378, rng.range(0.75, 1.1)), 0.7);
    const at = (t, w, s) => [
      dx * length * t * Math.cos(elev) - dz * w * s,
      length * t * Math.sin(elev) + 0.14 * t * t,
      dz * length * t * Math.cos(elev) + dx * w * s
    ];
    const shape = [[0, 0.06], [0.35, 0.085], [0.72, 0.05], [1, 0.004]];
    for (let k = 0; k < shape.length - 1; k++) {
      const [t0, w0] = shape[k], [t1, w1] = shape[k + 1];
      wood.quad(at(t0, w0, -1), at(t1, w1, -1), at(t1, w1, 1), at(t0, w0, 1));
      wood.quad(at(t0, w0, 1), at(t1, w1, 1), at(t1, w1, -1), at(t0, w0, -1));
    }
  }
  return { leaf: null, wood: woodData(wood) };
}

function tuft(cell, width, height) {
  return (rng) => {
    const cards = new Cards();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + rng.range(-0.35, 0.35);
      const h = (height / 2) * rng.range(0.8, 1.2), w = (width / 2) * rng.range(0.85, 1.15);
      const ox = rng.range(-0.08, 0.08), oz = rng.range(-0.08, 0.08);
      cards.card([ox, h - 0.05, oz], [Math.cos(a) * w, 0, Math.sin(a) * w], [rng.range(-0.08, 0.08), h, rng.range(-0.08, 0.08)], cell, { normal: [Math.sin(a) * 0.25, 1, -Math.cos(a) * 0.25], sway: [0, 0.55] });
    }
    return { leaf: cards.build(), wood: null };
  };
}

function potted(cell, size) {
  return (rng) => {
    const cards = new Cards();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + rng.range(-0.2, 0.2);
      cards.card([0, size * 0.46, 0], [Math.cos(a) * size * 0.55, 0, Math.sin(a) * size * 0.55], [0, size * 0.55, 0], cell, { centre: [0, 0, 0], up: 0.4, sway: [0, 0.15] });
    }
    cards.leaf([rng.range(-0.1, 0.1), size * 0.75, rng.range(-0.1, 0.1)], [0, 0, 0], size * 0.36, cell, rng, { sway: 0.2 });
    return { leaf: cards.build(), wood: null };
  };
}

function climber(cell) {
  return (rng) => {
    const cards = new Cards();
    // scattered sprigs with gaps, so the wall shows through
    for (let i = 0; i < 4; i++) {
      const turn = rng.range(-1.3, 1.3), size = rng.range(0.24, 0.4);
      const c = Math.cos(turn) * size, s = Math.sin(turn) * size;
      const x = rng.range(-0.48, 0.48), y = rng.range(-0.48, 0.48);
      cards.card([x, y, 0.012 + i * 0.022], [c, s, 0], [-s, c, rng.range(0.02, 0.1)], cell, { normal: [x * 0.4, 0.55, 1], sway: 0.08 });
    }
    return { leaf: cards.build(), wood: null };
  };
}

function windowBox(cell, tint) {
  return (rng) => {
    const cards = new Cards();
    cards.card([0, 0.13, 0.03], [0.52, 0, 0], [0, 0.18, 0.04], cell, { normal: [0, 0.5, 1], tint, sway: [0, 0.08] });
    cards.card([rng.range(-0.1, 0.1), 0.08, 0.1], [0.42, rng.range(-0.05, 0.05), 0.03], [0, 0.13, 0.08], cell, { normal: [0, 0.6, 1], tint, sway: [0, 0.08] });
    return { leaf: cards.build(), wood: null };
  };
}

// ---------------------------------------------------------------- distant trees
function farTree(species) {
  return (rng) => {
    const cards = new Cards(), wood = new MeshBuilder();
    if (species === 'cypress') {
      for (const a of [0, Math.PI / 2]) cards.card([0, 4.4, 0], [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [0, 4.6, 0], 'cypressA', { centre: [0, 3, 0], up: 0.3, sway: 0.1 });
      return { leaf: cards.build(), wood: null };
    }
    const [y, w, h, cell] = species === 'pine' ? [6.6, 3.7, 1.7, 'pineA'] : [2.7, 2.4, 1.7, 'oliveB'];
    for (const a of [rng.range(0, 1), Math.PI / 2 + rng.range(0, 1)]) {
      cards.card([0, y, 0], [Math.cos(a) * w, 0, Math.sin(a) * w], [0, h, 0], cell, { centre: [0, y - 2, 0], up: 0.4, sway: 0.15 });
    }
    cards.card([0, y + 0.5, 0], [w * 0.95, 0, 0], [0, 0, -w * 0.95], cell, { normal: [0, 1, 0], sway: 0.15 });
    wood.paint(species === 'pine' ? L.pineBark : L.bark, tone(0xffffff, 0.8), 1);
    wood.tube([[0, -0.3, 0], [0, y - 0.6, 0]], [0.24, 0.16], 3);
    return { leaf: cards.build(), wood: woodData(wood) };
  };
}

const MAKERS = {
  pine: [pine, 4], olive: [olive, 3], cypress: [cypress, 3], palm: [palm, 3],
  oleander: [shrub('oleander'), 2], bougain: [shrub('bougain'), 2], broad: [shrub('broad'), 3], herb: [shrub('herb'), 2],
  broom: [shrub('broom'), 2], ivy: [shrub('ivy'), 2], agave: [agave, 2],
  grass: [tuft('grass', 0.78, 0.6), 4], dryGrass: [tuft('dryGrass', 0.72, 0.55), 4], herbTuft: [tuft('herb', 0.7, 0.45), 2],
  potGreen: [potted('herb', 0.55), 2], potFlower: [potted('oleander', 0.6), 2], potBougain: [potted('bougain', 0.62), 2],
  'wall-bougain': [climber('bougain'), 2], 'wall-ivy': [climber('ivy'), 2],
  windowRed: [windowBox('oleander', [1.35, 0.55, 0.5]), 2], windowPink: [windowBox('bougain', [1, 1, 1]), 2], windowGreen: [windowBox('herb', [1, 1.05, 0.9]), 2],
  farPine: [farTree('pine'), 3], farOlive: [farTree('olive'), 2], farCypress: [farTree('cypress'), 2]
};

// ---------------------------------------------------------------- material
export function createLeafMaterial(assets, atmosphere, night, { high = true } = {}) {
  const map = assets.get('foliage', 'color'), normalMap = assets.get('foliage', 'normal');
  map.wrapS = map.wrapT = normalMap.wrapS = normalMap.wrapT = THREE.ClampToEdgeWrapping;
  const material = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), alphaTest: 0.4, side: THREE.DoubleSide,
    roughness: 0.82, metalness: 0, vertexColors: true, alphaToCoverage: high
  });
  material.name = 'foliage';
  const atlas = { value: map.image.width };
  atmosphere.register(material, (shader) => {
    shader.uniforms.time = night.time;
    shader.uniforms.atlasSize = atlas;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          float phase = transformed.x * 0.23 + transformed.z * 0.19;
          float gust = 0.6 + 0.4 * sin(time * 0.37 + phase * 0.21);
          transformed.x += sway * gust * (sin(time * 1.5 + phase) * 0.09 + sin(time * 3.9 + phase * 2.7 + transformed.y * 1.7) * 0.025);
          transformed.z += sway * gust * cos(time * 1.2 + phase * 1.3) * 0.06;
        }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float atlasSize;')
      // crown normals are never flipped for back faces: the canopy shades as one volume
      .replace('#include <normal_fragment_begin>', `
        float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
        vec3 normal = normalize(vNormal);
        mat3 tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);
        vec3 nonPerturbedNormal = normal;`)
      // keep distant foliage from thinning out as mips average the alpha away
      .replace('#include <alphatest_fragment>', `
        {
          vec2 texel = vMapUv * atlasSize;
          vec2 dx = dFdx(texel), dy = dFdy(texel);
          diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))) * 0.24;
        }
        #include <alphatest_fragment>`)
      // sunlight passing through the leaves
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 sunDirection = directionalLights[0].direction;
          float backlit = pow(saturate(dot(normalize(vViewPosition), -sunDirection)), 4.0);
          float through = saturate(0.55 - dot(nonPerturbedNormal, sunDirection) * 0.6);
          reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * (backlit * 1.6 + through * 0.4) * vec3(1.05, 1.0, 0.6);
        }
        #endif`);
    addNightLights(shader, night);
  }, 'foliage');
  material.userData.translucency = true;
  material.userData.textureSources = [map.userData.source, normalMap.userData.source];
  return material;
}

// ---------------------------------------------------------------- merging
function mergeLeaves(list, ox, oz) {
  let nv = 0, ni = 0;
  for (const it of list) if (it.proto.leaf) { nv += it.proto.leaf.count; ni += it.proto.leaf.index.length; }
  if (!nv) return null;
  const position = new Float32Array(nv * 3), normal = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const color = new Float32Array(nv * 3), sway = new Float32Array(nv), index = new Uint32Array(ni);
  let v = 0, t = 0;
  for (const it of list) {
    const p = it.proto.leaf;
    if (!p) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot), k = it.scale;
    for (let i = 0; i < p.count; i++) {
      const x = p.position[i * 3] * k, y = p.position[i * 3 + 1] * k, z = p.position[i * 3 + 2] * k;
      const o = (v + i) * 3;
      position[o] = it.x - ox + x * c + z * s;
      position[o + 1] = it.y + y;
      position[o + 2] = it.z - oz - x * s + z * c;
      const nx = p.normal[i * 3], nz = p.normal[i * 3 + 2];
      normal[o] = nx * c + nz * s;
      normal[o + 1] = p.normal[i * 3 + 1];
      normal[o + 2] = -nx * s + nz * c;
      for (let j = 0; j < 3; j++) color[o + j] = p.color[i * 3 + j] * it.tint[j];
      sway[v + i] = p.sway[i];
    }
    uv.set(p.uv, v * 2);
    for (let i = 0; i < p.index.length; i++) index[t + i] = p.index[i] + v;
    v += p.count;
    t += p.index.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('sway', new THREE.BufferAttribute(sway, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}

function mergeWood(list, ox, oz) {
  let nv = 0, ni = 0;
  for (const it of list) if (it.proto.wood) { nv += it.proto.wood.count; ni += it.proto.wood.index.length; }
  if (!nv) return null;
  const position = new Float32Array(nv * 3), normal = new Int8Array(nv * 4), uv = new Float32Array(nv * 2);
  const color = new Float32Array(nv * 3), surf = new Uint16Array(nv * 4), glow = new Uint16Array(nv * 4), index = new Uint32Array(ni);
  const half = THREE.DataUtils.toHalfFloat;
  let v = 0, t = 0;
  for (const it of list) {
    const p = it.proto.wood;
    if (!p) continue;
    const c = Math.cos(it.rot), s = Math.sin(it.rot), k = it.scale;
    for (let i = 0; i < p.count; i++) {
      const x = p.position[i * 3] * k, y = p.position[i * 3 + 1] * k, z = p.position[i * 3 + 2] * k;
      const o = (v + i) * 3;
      position[o] = it.x - ox + x * c + z * s;
      position[o + 1] = it.y + y;
      position[o + 2] = it.z - oz - x * s + z * c;
      const nx = p.normal[i * 3], nz = p.normal[i * 3 + 2];
      const n = (v + i) * 4;
      normal[n] = Math.round((nx * c + nz * s) * 127);
      normal[n + 1] = Math.round(p.normal[i * 3 + 1] * 127);
      normal[n + 2] = Math.round((-nx * s + nz * c) * 127);
      uv[(v + i) * 2] = p.uv[i * 2] * k;
      uv[(v + i) * 2 + 1] = p.uv[i * 2 + 1] * k;
    }
    color.set(p.color, v * 3);
    for (let i = 0; i < p.count * 4; i++) {
      surf[v * 4 + i] = half(p.surf[i]);
      glow[v * 4 + i] = half(p.glow[i]);
    }
    for (let i = 0; i < p.index.length; i++) index[t + i] = p.index[i] + v;
    v += p.count;
    t += p.index.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('surf', new THREE.Float16BufferAttribute(surf, 4));
  g.setAttribute('glow', new THREE.Float16BufferAttribute(glow, 4));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}

/**
 * Builds every plant. `records` = { trees, shrubs, grass, plants, farTrees }.
 */
export function buildVegetation(records, materials, { low = false } = {}) {
  const protos = new Map();
  const proto = (species, variant, far) => {
    const key = `${species}/${variant}/${far ? 1 : 0}`;
    let p = protos.get(key);
    if (!p) {
      const [make] = MAKERS[species];
      protos.set(key, (p = make(createRng(`${species}-${variant}`), far)));
    }
    return p;
  };
  const tintRng = createRng('leaf-tint');
  const instance = (record, species, far) => {
    const count = MAKERS[species][1];
    const variant = Math.abs(Math.round(record.x * 7.3 + record.z * 3.1)) % count;
    return { proto: proto(species, variant, far), x: record.x, y: record.y, z: record.z, rot: record.rot, scale: record.scale, tint: record.tint };
  };
  const tinted = (list) => list.map((r) => {
    const value = tintRng.range(0.8, 1.14), hue = tintRng.range(-0.07, 0.07);
    return { ...r, tint: [value * (1 + hue), value, value * (1 - hue * 1.5)] };
  });

  const group = new THREE.Group();
  group.name = 'vegetation';
  const reach = low ? 0.65 : 1;

  /** Chunked LOD layer. */
  const layer = (name, list, { size, far = null, distance = 0, cast = true, receive = true, species = (r) => r.species }) => {
    const chunks = new Map();
    for (const r of list) {
      const key = `${Math.floor(r.x / size)},${Math.floor(r.z / size)}`;
      if (!chunks.has(key)) chunks.set(key, []);
      chunks.get(key).push(r);
    }
    for (const [key, items] of chunks) {
      const [i, j] = key.split(',').map(Number);
      const ox = (i + 0.5) * size, oz = (j + 0.5) * size;
      const level = (isFar) => {
        const holder = new THREE.Group();
        const instances = items.map((r) => instance(r, species(r), isFar));
        for (const [geometry, material] of [[mergeLeaves(instances, ox, oz), materials.leaf], [mergeWood(instances, ox, oz), materials.wood]]) {
          if (!geometry) continue;
          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = cast;
          mesh.receiveShadow = receive;
          mesh.matrixAutoUpdate = false;
          mesh.name = `${name}_${key}`;
          holder.add(mesh);
        }
        return holder;
      };
      if (far === null) {
        const holder = level(false);
        holder.position.set(ox, 0, oz);
        group.add(holder);
        continue;
      }
      const lod = new THREE.LOD();
      lod.position.set(ox, 0, oz);
      lod.addLevel(level(false), 0);
      lod.addLevel(far ? level(true) : new THREE.Group(), distance * reach, 0.04);
      group.add(lod);
    }
  };

  const thin = (list, keep) => (low ? list.filter((_, i) => (i * 37) % 100 < keep) : list);
  layer('trees', tinted(records.trees), { size: 96, far: true, distance: 155 });
  layer('shrubs', tinted(thin(records.shrubs, 70)), { size: 96, far: true, distance: 100, cast: !low });
  layer('grass', tinted(thin(records.grass, 60)), { size: 64, far: false, distance: 95, cast: false });
  layer('plants', tinted(records.plants), { size: 96, far: false, distance: 150, cast: !low });
  layer('fartrees', tinted(records.farTrees.map((r) => ({ ...r, species: `far${r.species[0].toUpperCase()}${r.species.slice(1)}` }))), { size: 384, cast: false, receive: false });
  return group;
}
