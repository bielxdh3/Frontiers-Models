// Meshes for the set pieces: church and bell tower, lighthouse, start gantry,
// stone arch bridge, cliff overlook, side streets and jetties.
import { createRng } from '../core/rng.js';
import { VERGE } from '../world/world.js';
import { L } from './arch.js';
import { KIND } from './builder.js';
import { reveals, tone, wall } from './houses.js';

const GLASS = [0.13, 0.17, 0.215];
const WARM = 0xffc27a;

/** Semicircular head on a rectangular opening [u0,u1] x [v0, spring + r]. */
function archHead(mb, u0, u1, spring, depth, segments = 10) {
  const r = (u1 - u0) / 2, um = (u0 + u1) / 2, vt = spring + r;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI;
    pts.push([um + Math.cos(a) * r, spring + Math.sin(a) * r]);
  }
  for (let i = 0; i < segments; i++) {
    const p = pts[i], q = pts[i + 1];
    const corner = i < segments / 2 ? u1 : u0;
    mb.tri([p[0], p[1], 0], [corner, vt, 0], [q[0], q[1], 0]);
  }
  mb.tri([u1, vt, 0], [um, vt, 0], pts[segments / 2].concat(0));
  mb.tri([um, vt, 0], [u0, vt, 0], pts[segments / 2].concat(0));
  for (let i = 0; i < segments; i++) {
    const p = pts[i], q = pts[i + 1];
    mb.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], -depth], [p[0], p[1], -depth]);
  }
  return pts;
}

function arched(mb, { u0, u1, v0, spring }, depth, wallPaint, fill) {
  wallPaint();
  reveals(mb, { u0, u1, v0, v1: spring }, depth);
  const pts = archHead(mb, u0, u1, spring, depth);
  fill();
  mb.quad([u0, v0, -depth], [u1, v0, -depth], [u1, spring, -depth], [u0, spring, -depth]);
  for (let i = 0; i < pts.length - 1; i++) mb.tri([(u0 + u1) / 2, spring, -depth], [pts[i][0], pts[i][1], -depth], [pts[i + 1][0], pts[i + 1][1], -depth]);
}

/** Face matrices for a box of width w and depth d, as used by houses.js. */
function faces(mb, w, d, fn) {
  const list = [[1, 0, -w / 2, d / 2, w], [0, -1, w / 2, d / 2, d], [-1, 0, w / 2, -d / 2, w], [0, 1, -w / 2, -d / 2, d]];
  list.forEach(([ux, uz, ox, oz, W], i) => {
    const m = mb.matrix.clone().set(ux, 0, -uz, ox, 0, 1, 0, 0, uz, 0, ux, oz, 0, 0, 0, 1);
    mb.push(m);
    fn(i, W);
    mb.pop();
  });
}

export function buildChurch(mb, c) {
  const floor = c.floor - c.y + 0.95;
  const stone = () => mb.paint(L.stone, tone(0xffffff, 0.98), 1);
  const plaster = () => mb.paint(L.whitePlaster, tone(0xefe2c4, 0.82), 1).glow(WARM, 0.32);
  const trim = () => mb.paint(L.concrete, 0xe4d8c0, 0.9).glow(WARM, 0.25);
  const glass = (lit) => {
    mb.paint(-1, GLASS, 0.07, 0.68, KIND.GLASS);
    if (lit) mb.glow(0xffc47a, 1.6);
  };
  mb.at(c.x, c.y, c.z, c.rot);
  mb.ground(c.floor);
  const w = 12, d = 20, E = floor + 8.6;
  // podium and front steps
  stone();
  mb.box(-w / 2 - 0.2, 0, -d / 2 - 0.2, w / 2 + 0.2, floor, d / 2 + 0.25, 'y');
  const steps = Math.ceil((floor - (c.floor - c.y)) / 0.17);
  for (let i = 0; i < steps; i++) {
    mb.paint(L.concrete, 0xbfb6a4, 0.95);
    mb.box(-3.4, 0, d / 2 + 0.25 + i * 0.33, 3.4, floor - (i + 1) * 0.17, d / 2 + 0.25 + (i + 1) * 0.33, 'yz');
  }

  faces(mb, w, d, (side, W) => {
    const openings = [];
    if (side === 0) openings.push({ u0: W / 2 - 1.25, u1: W / 2 + 1.25, v0: floor, v1: floor + 4.35 });
    else if (side !== 2) for (let k = 0; k < 4; k++) openings.push({ u0: W * (k + 0.5) / 4 - 0.65, u1: W * (k + 0.5) / 4 + 0.65, v0: floor + 2.6, v1: floor + 6.25 });
    plaster();
    wall(mb, W, floor, E, openings);
    if (side === 0) {
      arched(mb, { u0: W / 2 - 1.25, u1: W / 2 + 1.25, v0: floor, spring: floor + 3.1 }, 0.45, stone, () => mb.paint(L.planksV, tone(0x5a3620, 1.25), 0.75));
      // portal surround, iron straps, rose window and pediment
      trim();
      mb.box(W / 2 - 1.75, floor, 0, W / 2 - 1.25, floor + 3.1, 0.22, 'z');
      mb.box(W / 2 + 1.25, floor, 0, W / 2 + 1.75, floor + 3.1, 0.22, 'z');
      const arc = [];
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; arc.push([W / 2 + Math.cos(a) * 1.5, floor + 3.1 + Math.sin(a) * 1.5, 0.08]); }
      mb.tube(arc, arc.map(() => 0.2), 6);
      mb.flat(0x2a2c2f, 0.5, 0.6);
      mb.box(W / 2 - 0.02, floor, -0.44, W / 2 + 0.02, floor + 3.1, -0.4, 'z');
      for (const v of [0.7, 2.1]) mb.box(W / 2 - 1.15, floor + v, -0.44, W / 2 + 1.15, floor + v + 0.06, -0.41, 'z');
      const cv = floor + 6.45;
      glass(true);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, e = ((i + 1) / 16) * Math.PI * 2;
        mb.tri([W / 2, cv, 0.03], [W / 2 + Math.cos(a) * 1.05, cv + Math.sin(a) * 1.05, 0.03], [W / 2 + Math.cos(e) * 1.05, cv + Math.sin(e) * 1.05, 0.03]);
      }
      trim();
      const ring = [];
      for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2; ring.push([W / 2 + Math.cos(a) * 1.15, cv + Math.sin(a) * 1.15, 0.07]); }
      mb.tube(ring, ring.map(() => 0.16), 6);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mb.tube([[W / 2, cv, 0.06], [W / 2 + Math.cos(a) * 1.05, cv + Math.sin(a) * 1.05, 0.06]], [0.045, 0.045], 4);
      }
      for (const x of [0.02, W / 2 - 3.6, W / 2 + 3.05, W - 0.57]) mb.box(x, floor, 0, x + 0.55, E - 0.1, 0.18, 'z');
    } else if (side !== 2) {
      for (let k = 0; k < 4; k++) {
        const um = W * (k + 0.5) / 4;
        arched(mb, { u0: um - 0.65, u1: um + 0.65, v0: floor + 2.6, spring: floor + 5.6 }, 0.28, plaster, () => glass(k % 2 === 0));
        trim();
        mb.box(um - 0.8, floor + 2.44, 0, um + 0.8, floor + 2.6, 0.16, 'z');
        mb.box(um - W / 8 - 0.02, floor, 0, um - W / 8 + 0.34, E - 0.1, 0.16, 'z');
      }
    }
    trim();
    mb.box(-0.2, E, -0.1, W + 0.2, E + 0.34, 0.3, 'z');
  });

  // nave roof with the ridge running back from the facade
  const rise = 3.1, top = E + 0.34 + rise, eave = E + 0.3;
  mb.paint(L.clayTiles, [0.95, 0.92, 0.9], 0.95);
  const hw = w / 2 + 0.45, hd = d / 2 + 0.3;
  mb.quad([hw, eave, hd], [hw, eave, -hd], [0, top, -hd], [0, top, hd]);
  mb.quad([-hw, eave, -hd], [-hw, eave, hd], [0, top, hd], [0, top, -hd]);
  mb.paint(L.clayTiles, [0.75, 0.7, 0.66], 0.95);
  mb.tube([[0, top + 0.03, -hd], [0, top + 0.03, hd]], [0.15, 0.15], 6, { capEnd: true });
  plaster();
  mb.tri([-w / 2, E + 0.34, d / 2 + 0.02], [w / 2, E + 0.34, d / 2 + 0.02], [0, top - 0.06, d / 2 + 0.02]);
  mb.tri([w / 2, E + 0.34, -d / 2], [-w / 2, E + 0.34, -d / 2], [0, top - 0.06, -d / 2]);
  trim();
  for (const sx of [-1, 1]) mb.tube([[sx * (w / 2 + 0.2), E + 0.4, d / 2 + 0.12], [0, top + 0.02, d / 2 + 0.12]], [0.17, 0.17], 6);
  mb.flat(0x3b3e44, 0.45, 0.8);
  mb.box(-0.07, top, d / 2 - 0.02, 0.07, top + 1.35, d / 2 + 0.12);
  mb.box(-0.42, top + 0.82, d / 2 - 0.02, 0.42, top + 0.95, d / 2 + 0.12);

  buildBellTower(mb, -9, floor, 7);
  mb.ground(null);
  mb.pop();
}

function buildBellTower(mb, x, floor, z) {
  const size = 5.6;
  const plaster = (k = 0.45) => mb.paint(L.whitePlaster, tone(0xf0e6cc, 0.82), 1).glow(WARM, k);
  const trim = () => mb.paint(L.concrete, 0xe4d8c0, 0.9).glow(WARM, 0.35);
  mb.at(x, 0, z, 0);
  mb.paint(L.stone, tone(0xffffff, 0.98), 1).glow(WARM, 0.55);
  mb.box(-size / 2 - 0.2, 0, -size / 2 - 0.2, size / 2 + 0.2, floor + 2.4, size / 2 + 0.2, 'y');
  const shaftTop = floor + 14.5, belfryTop = shaftTop + 4.6;
  faces(mb, size, size, (side, W) => {
    plaster(0.42);
    wall(mb, W, floor + 2.4, shaftTop, [{ u0: W / 2 - 0.35, u1: W / 2 + 0.35, v0: floor + 7, v1: floor + 8.4 }]);
    mb.paint(-1, GLASS, 0.07, 0.68, KIND.GLASS).glow(0xffc47a, 1.2);
    mb.quad([W / 2 - 0.35, floor + 7, -0.15], [W / 2 + 0.35, floor + 7, -0.15], [W / 2 + 0.35, floor + 8.4, -0.15], [W / 2 - 0.35, floor + 8.4, -0.15]);
    plaster(0.42);
    reveals(mb, { u0: W / 2 - 0.35, u1: W / 2 + 0.35, v0: floor + 7, v1: floor + 8.4 }, 0.15);
    if (side === 0) {
      // clock face
      const cv = shaftTop - 2.1;
      mb.flat(0xf6f0dc, 0.4).glow(0xfff0c8, 1.4);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2, e = ((i + 1) / 20) * Math.PI * 2;
        mb.tri([W / 2, cv, 0.05], [W / 2 + Math.cos(a) * 0.95, cv + Math.sin(a) * 0.95, 0.05], [W / 2 + Math.cos(e) * 0.95, cv + Math.sin(e) * 0.95, 0.05]);
      }
      mb.flat(0x232428, 0.5);
      mb.tube([[W / 2, cv, 0.08], [W / 2, cv + 0.68, 0.08]], [0.035, 0.02], 4);
      mb.tube([[W / 2, cv, 0.09], [W / 2 + 0.45, cv - 0.18, 0.09]], [0.045, 0.03], 4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        mb.box(W / 2 + Math.cos(a) * 0.82 - 0.03, cv + Math.sin(a) * 0.82 - 0.03, 0.05, W / 2 + Math.cos(a) * 0.82 + 0.03, cv + Math.sin(a) * 0.82 + 0.03, 0.075, 'z');
      }
    }
    trim();
    mb.box(-0.15, shaftTop, -0.1, W + 0.15, shaftTop + 0.4, 0.28, 'z');
    plaster(0.9);
    const u0 = W / 2 - 1.05, u1 = W / 2 + 1.05;
    wall(mb, W, shaftTop + 0.4, belfryTop, [{ u0, u1, v0: shaftTop + 0.9, v1: shaftTop + 3.95 }]);
    arched(mb, { u0, u1, v0: shaftTop + 0.9, spring: shaftTop + 2.9 }, 0.5, () => plaster(0.9), () => mb.flat(0x1a130d, 1).glow(0xff9a40, 0.6));
    trim();
    mb.box(-0.2, belfryTop, -0.1, W + 0.2, belfryTop + 0.45, 0.38, 'z');
  });
  // the bell, visible through the arches
  mb.flat(0x6d5426, 0.38, 0.85);
  mb.lathe(0, 0, [[0.62, shaftTop + 1.35], [0.5, shaftTop + 1.55], [0.4, shaftTop + 2.15], [0.28, shaftTop + 2.4], [0, shaftTop + 2.48]], 12);
  // pyramidal tiled roof and cross
  const r = size / 2 + 0.35, base = belfryTop + 0.42, apex = base + 3.6;
  mb.paint(L.clayTiles, [0.92, 0.85, 0.82], 0.95);
  mb.tri([-r, base, r], [r, base, r], [0, apex, 0]);
  mb.tri([r, base, r], [r, base, -r], [0, apex, 0]);
  mb.tri([r, base, -r], [-r, base, -r], [0, apex, 0]);
  mb.tri([-r, base, -r], [-r, base, r], [0, apex, 0]);
  mb.flat(0x3b3e44, 0.45, 0.8);
  mb.box(-0.06, apex - 0.1, -0.06, 0.06, apex + 1.3, 0.06);
  mb.box(-0.4, apex + 0.75, -0.05, 0.4, apex + 0.87, 0.05);
  mb.pop();
}

export function buildLighthouse(mb, lh) {
  mb.at(lh.x, lh.y, lh.z, 0);
  const floor = lh.floor - lh.y;
  mb.paint(L.rustic, tone(0xffffff, 0.95), 1);
  mb.cylinder(0, 0, 0, 3.5, 3.3, floor + 1.2, 10);
  const base = floor + 1.2, height = 17;
  const radius = (t) => 2.55 - 0.85 * t;
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5;
    mb.paint(L.paintedPlaster, i % 2 ? tone(0xb23127, 0.9) : tone(0xf3efe4, 0.85), 0.9).glow(0xfff0d0, 0.16);
    mb.cylinder(0, base + a * height, 0, radius(a), radius(b), height / 5, 20, { capTop: false });
  }
  // door and stair windows facing the shore
  mb.flat(0x3a2b1e, 0.8);
  mb.box(-0.55, floor, 2.5, 0.55, floor + 2.4, 2.66);
  mb.paint(-1, GLASS, 0.07, 0.68, KIND.GLASS).glow(0xffc47a, 2);
  for (const t of [0.3, 0.55, 0.78]) mb.box(-0.22, base + t * height, radius(t) - 0.08, 0.22, base + t * height + 0.75, radius(t) + 0.03, 'z');
  const deck = base + height;
  mb.paint(L.concrete, 0xd9d3c4, 0.9);
  mb.cylinder(0, deck, 0, 2.55, 2.6, 0.35, 20, { capBottom: true });
  mb.flat(0x2a2c2f, 0.45, 0.7);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    mb.box(Math.cos(a) * 2.42 - 0.03, deck + 0.35, Math.sin(a) * 2.42 - 0.03, Math.cos(a) * 2.42 + 0.03, deck + 1.4, Math.sin(a) * 2.42 + 0.03);
  }
  const ring = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([Math.cos(a) * 2.42, deck + 1.42, Math.sin(a) * 2.42]); }
  mb.tube(ring, ring.map(() => 0.05), 5);
  // lantern room
  mb.paint(-1, [0.3, 0.36, 0.4], 0.05, 0.6, KIND.GLASS).glow(0xffe2a8, 2.6);
  mb.cylinder(0, deck + 0.35, 0, 1.35, 1.35, 2.2, 16, { capTop: false });
  mb.flat(0x2a2c2f, 0.45, 0.7);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mb.box(Math.cos(a) * 1.36 - 0.05, deck + 0.35, Math.sin(a) * 1.36 - 0.05, Math.cos(a) * 1.36 + 0.05, deck + 2.55, Math.sin(a) * 1.36 + 0.05);
  }
  mb.flat(0xa2261e, 0.4, 0.4);
  mb.lathe(0, 0, [[1.6, deck + 2.55], [1.45, deck + 2.95], [1.05, deck + 3.4], [0.45, deck + 3.7], [0.12, deck + 3.8], [0.12, deck + 4.4], [0, deck + 4.5]], 16);
  mb.pop();
  return { x: lh.x, y: lh.y + deck + 1.45, z: lh.z };
}

/** Paved square in front of the church, draped over the ground. */
export function buildPlaza(mb, world, plaza) {
  const { terrain } = world;
  mb.at(plaza.x, 0, plaza.z, plaza.rot);
  const w = plaza.w, d = plaza.d;
  const y = (lx, lz) => {
    const [x, , z] = mb.point([lx, 0, lz]);
    return terrain.height(x, z) + 0.06;
  };
  for (let lz = -d / 2; lz < d / 2 - 1e-6; lz++) {
    for (let lx = -w / 2; lx < w / 2 - 1e-6; lx++) {
      const x1 = Math.min(w / 2, lx + 1), z1 = Math.min(d / 2, lz + 1);
      const border = lx < -w / 2 + 1 || x1 > w / 2 - 1 || lz < -d / 2 + 1 || z1 > d / 2 - 1;
      mb.paint(border ? L.concrete : L.cobble, border ? 0xc9bea8 : tone(0xffffff, 1.08), 0.95);
      mb.quad([lx, y(lx, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, lz), lz], [lx, y(lx, lz), lz]);
    }
  }
  mb.pop();
}

export function buildGantry(mb, g) {
  const rot = Math.atan2(-g.fx, -g.fz); // local +z faces the grid
  mb.at(g.x, g.y, g.z, rot);
  const reach = g.reach, top = 7.15, low = 5.9;
  const steel = () => mb.flat(0x2d323b, 0.42, 0.75);
  for (const [i, side] of [-1, 1].entries()) {
    const base = g.posts[i].y - g.y;
    mb.paint(L.concrete, 0x8f897e, 0.95);
    mb.box(side * reach - 0.45, base, -0.55, side * reach + 0.45, base + 0.55, 0.55, 'y');
    steel();
    for (const [dx, dz] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) mb.tube([[side * reach + dx, base + 0.5, dz], [side * reach + dx, top, dz]], [0.055, 0.055], 6);
    for (let y = base + 0.6, k = 0; y < low; y += 0.7, k++) {
      const a = k % 2 ? 0.2 : -0.2;
      for (const dz of [-0.3, 0.3]) mb.tube([[side * reach + a, y, dz], [side * reach - a, Math.min(low, y + 0.7), dz]], [0.028, 0.028], 4);
      mb.tube([[side * reach - 0.2, y, a * 1.5], [side * reach - 0.2, y + 0.7, -a * 1.5]], [0.025, 0.025], 4);
      mb.tube([[side * reach + 0.2, y, a * 1.5], [side * reach + 0.2, y + 0.7, -a * 1.5]], [0.025, 0.025], 4);
    }
  }
  steel();
  for (const y of [low, top]) for (const z of [-0.34, 0.34]) mb.tube([[-reach - 0.2, y, z], [reach + 0.2, y, z]], [0.07, 0.07], 6);
  for (let x = -reach, k = 0; x < reach - 0.1; x += 0.9, k++) {
    const next = Math.min(reach, x + 0.9);
    for (const z of [-0.34, 0.34]) mb.tube([[x, k % 2 ? low : top, z], [next, k % 2 ? top : low, z]], [0.028, 0.028], 4);
    mb.tube([[x, top, -0.34], [next, top, 0.34]], [0.024, 0.024], 4);
  }
  // name boards on both faces with chequered ends
  const half = g.halfW - 0.3;
  for (const dir of [1, -1]) {
    mb.at(0, 0, dir * 0.43, dir > 0 ? 0 : Math.PI);
    mb.flat(0x10151f, 0.55);
    mb.box(-half, low + 0.02, -0.03, half, top - 0.02, 0.02);
    mb.flat(0xf6f1e3, 0.5).glow(0xfff0d0, 1.5);
    mb.text('COSTA DOURADA', 0, (low + top) / 2 + 0.06, 0.028, 0.62, { maxWidth: half * 2 - 2.4, weight: 0.17 });
    mb.flat(0xe8a02a, 0.5).glow(0xffb040, 1.2);
    mb.box(-half + 1.1, low + 0.12, 0.02, half - 1.1, low + 0.17, 0.035, 'z');
    for (const sx of [-1, 1]) {
      for (let cx = 0; cx < 4; cx++) {
        for (let cy = 0; cy < 4; cy++) {
          mb.flat((cx + cy) % 2 ? 0x14161a : 0xf2f0ea, 0.6);
          const x = sx * (half - 0.15 - cx * 0.22), y = low + 0.14 + cy * 0.26;
          mb.box(x - 0.11, y, 0.02, x + 0.11, y + 0.26, 0.03, 'z');
        }
      }
    }
    mb.pop();
  }
  // start-light housings hanging below the beam (lenses are separate meshes)
  steel();
  const lenses = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.78;
    mb.box(x - 0.29, low - 0.74, -0.16, x + 0.29, low - 0.1, 0.2);
    mb.box(x - 0.03, low - 0.1, -0.03, x + 0.03, low, 0.03);
    lenses.push(mb.point([x, low - 0.42, 0.205]));
  }
  // floodlight strips washing the grid at night
  mb.flat(0xdfe4ea, 0.3).glow(0xfff2dc, 5);
  for (const x of [-half + 0.6, -half / 2, half / 2, half - 0.6]) mb.box(x - 0.35, low - 0.06, 0.12, x + 0.35, low - 0.01, 0.34, 'Y');
  mb.pop();
  return { lenses, rot };
}

export function buildBridge(mb, world, bridge) {
  const { track, terrain } = world;
  const at = (a) => track.at(track.wrapS(bridge.s0 + a));
  const point = (a, d, y) => {
    const f = at(a);
    return [f.x + f.rx * d, y, f.z + f.rz * d];
  };
  const road = (a) => at(a).y;
  const halfWidth = (a) => at(a).halfW + 1.45;
  const ground = (a, d) => terrain.height(...[point(a, d, 0)[0], point(a, d, 0)[2]]);
  const sideQuad = (side, a0, a1, lo0, lo1, hi0, hi1, extra = 0) => {
    const d0 = side * (halfWidth(a0) + extra), d1 = side * (halfWidth(a1) + extra);
    const uv = [[a0, lo0], [a1, lo1], [a1, hi1], [a0, hi0]];
    if (side > 0) mb.quadUV(point(a0, d0, lo0), point(a1, d1, lo1), point(a1, d1, hi1), point(a0, d0, hi0), uv);
    else mb.quadUV(point(a1, d1, lo1), point(a0, d0, lo0), point(a0, d0, hi0), point(a1, d1, hi1), [uv[1], uv[0], uv[3], uv[2]]);
  };
  const DECK = 0.95;
  const spring = (arch) => road((arch.from + arch.to) / 2) - 7.4;
  const intrados = (arch, a) => {
    const t = Math.max(0, Math.min(1, (a - arch.from) / (arch.to - arch.from)));
    const crown = road((arch.from + arch.to) / 2) - DECK - 0.55;
    return spring(arch) + (crown - spring(arch)) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
  };
  const steps = (from, to, size) => {
    const n = Math.max(1, Math.ceil((to - from) / size));
    return Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]);
  };

  // deck fascia and cornice for the whole length
  for (const [a0, a1] of steps(-0.5, bridge.length + 0.5, 2)) {
    for (const side of [-1, 1]) {
      mb.paint(L.stone, tone(0xffffff, 0.96), 1);
      sideQuad(side, a0, a1, road(a0) - DECK, road(a1) - DECK, road(a0) - 0.02, road(a1) - 0.02);
      mb.paint(L.concrete, 0xc9bea6, 0.95);
      sideQuad(side, a0, a1, road(a0) - DECK - 0.02, road(a1) - DECK - 0.02, road(a0) - DECK + 0.3, road(a1) - DECK + 0.3, 0.16);
    }
  }
  // arches: spandrel walls, voussoir ring and the vault underneath
  for (const arch of bridge.arches) {
    for (const [a0, a1] of steps(arch.from, arch.to, 1.1)) {
      const y0 = intrados(arch, a0), y1 = intrados(arch, a1);
      for (const side of [-1, 1]) {
        mb.paint(L.stone, tone(0xffffff, 0.9), 1);
        sideQuad(side, a0, a1, y0, y1, road(a0) - DECK, road(a1) - DECK);
        mb.paint(L.concrete, 0xcdbf9f, 0.95);
        sideQuad(side, a0, a1, y0, y1, Math.min(road(a0) - DECK, y0 + 0.6), Math.min(road(a1) - DECK, y1 + 0.6), 0.07);
      }
      mb.paint(L.rustic, tone(0xffffff, 0.8), 1);
      const w0 = halfWidth(a0) + 0.06, w1 = halfWidth(a1) + 0.06;
      mb.quadUV(point(a0, -w0, y0), point(a1, -w1, y1), point(a1, w1, y1), point(a0, w0, y0), [[-w0, a0], [-w1, a1], [w1, a1], [w0, a0]]);
    }
  }
  // piers and abutments down to the ravine floor
  const solid = [{ from: -0.5, to: bridge.abutment }, ...bridge.piers, { from: bridge.length - bridge.abutment, to: bridge.length + 0.5 }];
  solid.forEach((block, index) => {
    const pier = index > 0 && index < solid.length - 1;
    const extra = pier ? 0.32 : 0.1;
    let floor = Infinity;
    for (const a of [block.from, (block.from + block.to) / 2, block.to]) for (const d of [-8, 0, 8]) floor = Math.min(floor, ground(a, d));
    floor -= 0.6;
    for (const [a0, a1] of steps(block.from, block.to, 1.6)) {
      for (const side of [-1, 1]) {
        mb.paint(L.rustic, tone(0xffffff, 0.9), 1);
        const base = pier ? floor : Math.min(road(a0) - DECK, Math.min(ground(a0, side * halfWidth(a0)), ground(a1, side * halfWidth(a1))) - 0.4);
        sideQuad(side, a0, a1, base, base, road(a0) - DECK, road(a1) - DECK, extra);
      }
    }
    // faces looking into the arches
    for (const [a, forward] of [[block.from, false], [block.to, true]]) {
      if (a < 0 || a > bridge.length) continue;
      const w = halfWidth(a) + extra, y = road(a) - DECK;
      mb.paint(L.rustic, tone(0xffffff, 0.85), 1);
      const left = point(a, -w, floor), right = point(a, w, floor), leftTop = point(a, -w, y), rightTop = point(a, w, y);
      if (forward) mb.quad(right, left, leftTop, rightTop); else mb.quad(left, right, rightTop, leftTop);
    }
    if (pier) {
      // cutwater caps at springing height
      mb.paint(L.concrete, 0xc2b79f, 0.95);
      const mid = (block.from + block.to) / 2;
      const y = road(mid) - 7.4;
      for (const side of [-1, 1]) sideQuad(side, block.from - 0.25, block.to + 0.25, y - 0.25, y - 0.25, y + 0.15, y + 0.15, extra + 0.14);
    }
  });
}

export function buildOverlook(mb, world, look) {
  const { terrain } = world;
  mb.at(look.x, look.top, look.z, look.rot);
  const w = look.width, d = look.depth;
  const floorAt = (lx, lz) => {
    const [x, , z] = mb.point([lx, 0, lz]);
    return terrain.height(x, z) - look.top;
  };
  mb.paint(L.cobble, tone(0xffffff, 1.05), 1);
  mb.quad([-w / 2, 0.015, d / 2], [w / 2, 0.015, d / 2], [w / 2, 0.015, -d / 2], [-w / 2, 0.015, -d / 2]);
  // retaining walls down to the slope
  let drop = -0.6;
  for (let x = -w / 2; x <= w / 2; x += 2) drop = Math.min(drop, floorAt(x, -d / 2) - 0.5);
  mb.paint(L.stone, tone(0xffffff, 0.95), 1);
  mb.box(-w / 2 - 0.05, drop, -d / 2 - 0.35, w / 2 + 0.05, 0.0, -d / 2, 'y');
  mb.box(-w / 2 - 0.35, drop, -d / 2, -w / 2, 0.0, d / 2, 'y');
  mb.box(w / 2, drop, -d / 2, w / 2 + 0.35, 0.0, d / 2, 'y');
  mb.paint(L.concrete, 0xcfc4ab, 0.95);
  mb.box(-w / 2 - 0.45, 0, -d / 2 - 0.45, w / 2 + 0.45, 0.1, -d / 2 + 0.05, 'y');
  // railing
  const post = (x, z) => {
    mb.flat(0x2f3338, 0.45, 0.7);
    mb.box(x - 0.035, 0.05, z - 0.035, x + 0.035, 1.08, z + 0.035, 'y');
  };
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 10) post(x, -d / 2 - 0.12);
  for (const x of [-w / 2 - 0.12, w / 2 + 0.12]) for (let z = -d / 2 + 1.4; z < d / 2; z += 1.4) post(x, z);
  for (const y of [0.6, 1.06]) {
    mb.flat(0x2f3338, 0.45, 0.7);
    mb.tube([[-w / 2 - 0.12, y, d / 2 - 0.3], [-w / 2 - 0.12, y, -d / 2 - 0.12], [w / 2 + 0.12, y, -d / 2 - 0.12], [w / 2 + 0.12, y, d / 2 - 0.3]], [0.032, 0.032, 0.032, 0.032], 6);
  }
  mb.pop();
}

/** Cobbled side streets draped over the ground, with low walls and steps. */
export function buildStreet(mb, world, street) {
  const { terrain } = world;
  const rng = createRng(`street-${street.s.toFixed(0)}`);
  const half = street.width / 2;
  const at = (d, across) => {
    const x = street.x + street.dir[0] * (street.from + d) + street.along[0] * across;
    const z = street.z + street.dir[1] * (street.from + d) + street.along[1] * across;
    const beyond = street.from + d - (world.track.at(street.s).halfW + VERGE);
    const y = beyond <= 0 ? world.roadHeight(street.s, street.side * (street.from + d)) : terrain.height(x, z);
    return [x, y + 0.03, z];
  };
  const mirror = street.side < 0;
  const quadUp = (a, b, c, e, uv) => {
    if (mirror) mb.quadUV(a, b, c, e, uv); else mb.quadUV(b, a, e, c, [uv[1], uv[0], uv[3], uv[2]]);
  };
  for (let d = 0; d < street.length; d += 1) {
    for (let k = 0; k < 4; k++) {
      const a0 = -half + (k / 4) * street.width, a1 = -half + ((k + 1) / 4) * street.width;
      mb.paint(L.cobble, tone(0xffffff, 0.95), 1);
      quadUp(at(d, a0), at(d, a1), at(d + 1, a1), at(d + 1, a0), [[a0, d], [a1, d], [a1, d + 1], [a0, d + 1]]);
    }
    if (d > 3 && d % 3 === 0) {
      // a stone step riser across the street
      const l = at(d, -half + 0.2), r = at(d, half - 0.2);
      mb.paint(L.concrete, 0xb4aa96, 0.95);
      mb.tube([[l[0], l[1] + 0.02, l[2]], [r[0], r[1] + 0.02, r[2]]], [0.055, 0.055], 5);
    }
    if (d < 2) continue;
    for (const side of [-1, 1]) {
      if (rng.chance(0.06)) continue;
      const p = at(d, side * (half + 0.16)), q = at(d + 1, side * (half + 0.16));
      const rot = Math.atan2(q[0] - p[0], q[2] - p[2]);
      const h = 0.55 + rng.range(-0.04, 0.04);
      mb.paint(L.rustic, tone(0xffffff, 0.92), 1);
      mb.at((p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 0.3, (p[2] + q[2]) / 2, rot);
      mb.box(-0.15, 0, -Math.hypot(q[0] - p[0], q[2] - p[2]) / 2, 0.15, h + 0.3 + Math.abs(q[1] - p[1]) / 2, Math.hypot(q[0] - p[0], q[2] - p[2]) / 2, 'y');
      mb.pop();
    }
  }
}

export function buildJetty(mb, world, jetty) {
  const rot = Math.atan2(jetty.dir[0], jetty.dir[1]);
  const rng = createRng(`jetty-${jetty.x.toFixed(0)}`);
  mb.at(jetty.x, 0, jetty.z, rot);
  const half = jetty.width / 2;
  for (let z = 0; z < jetty.length; z += 0.3) {
    mb.paint(L.planksH, tone(0xa89581, rng.range(0.8, 1.15)), 0.9);
    mb.box(-half - rng.range(0, 0.08), jetty.y - 0.07, z, half + rng.range(0, 0.08), jetty.y, z + 0.27);
  }
  mb.paint(L.bark, tone(0xffffff, 0.8), 1);
  for (let z = 0.3; z < jetty.length; z += 3.4) {
    for (const side of [-1, 1]) {
      const [x, , wz] = mb.point([side * (half - 0.1), 0, z]);
      const bed = world.terrain.height(x, wz);
      mb.cylinder(side * (half - 0.1), bed - 0.3, z, 0.14, 0.12, jetty.y + 0.45 - bed + 0.3, 7);
    }
  }
  mb.pop();
}
