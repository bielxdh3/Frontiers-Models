// Mediterranean houses from the placement records: plinths, recessed windows
// with frames and shutters, framed doors, shopfronts with signs and awnings,
// balconies, tiled roofs with eaves, chimneys and flower boxes.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { L } from './arch.js';
import { KIND, rgb } from './builder.js';

const SHOPS = ['PADARIA', 'MERCEARIA', 'GELADOS', 'TABERNA', 'FARMACIA', 'PEIXARIA', 'CAFE CENTRAL', 'LIVRARIA'];
const SHOP_PAINT = [0x1f4e79, 0x2e6b4f, 0x8a3324, 0x5b3a29, 0x23666b, 0x33373f, 0x7a1f2b, 0x3d4a7a];
const LIT = [0xffb35c, 0xffc47a, 0xffd59a, 0xffe6bf];
const GLASS = [0.13, 0.17, 0.215];
const IRON = 0x2a2c2f;
const TAN = 0.44; // roof pitch

export const tone = (color, k) => rgb(color).map((v) => v * k);

/** Maps face-local (u right, v up, n out) into house space. */
function face(ux, uz, ox, oz) {
  return new THREE.Matrix4().set(ux, 0, -uz, ox, 0, 1, 0, 0, uz, 0, ux, oz, 0, 0, 0, 1);
}

/** Wall from y0 to y1 across width W with rectangular holes. */
export function wall(mb, W, y0, y1, openings) {
  const us = [0, W], vs = [y0, y1];
  for (const o of openings) {
    us.push(o.u0, o.u1);
    vs.push(clamp(o.v0, y0, y1), clamp(o.v1, y0, y1));
  }
  const sorted = (a) => a.sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 1e-3);
  const U = sorted(us), V = sorted(vs);
  for (let j = 0; j < V.length - 1; j++) {
    const vm = (V[j] + V[j + 1]) / 2;
    let from = null;
    for (let i = 0; i < U.length; i++) {
      const um = i < U.length - 1 ? (U[i] + U[i + 1]) / 2 : null;
      const solid = um !== null && !openings.some((o) => um > o.u0 && um < o.u1 && vm > o.v0 && vm < o.v1);
      if (solid && from === null) from = U[i];
      if (!solid && from !== null) {
        mb.quad([from, V[j], 0], [U[i], V[j], 0], [U[i], V[j + 1], 0], [from, V[j + 1], 0]);
        from = null;
      }
    }
  }
}

/** The four inward faces of a recess of depth D. */
export function reveals(mb, { u0, u1, v0, v1 }, D) {
  mb.quad([u0, v0, 0], [u0, v0, -D], [u0, v1, -D], [u0, v1, 0]);
  mb.quad([u1, v0, -D], [u1, v0, 0], [u1, v1, 0], [u1, v1, -D]);
  mb.quad([u0, v1, 0], [u0, v1, -D], [u1, v1, -D], [u1, v1, 0]);
  mb.quad([u0, v0, -D], [u0, v0, 0], [u1, v0, 0], [u1, v0, -D]);
}

const flatQuad = (mb, u0, v0, u1, v1, n) => mb.quad([u0, v0, n], [u1, v0, n], [u1, v1, n], [u0, v1, n]);

function windowAt(mb, o, style, rng) {
  const { u0, u1, v0, v1 } = o;
  const { detail } = style;
  const D = detail ? 0.16 : 0;
  if (D) {
    mb.paint(style.wallLayer, style.wallColor, 1);
    reveals(mb, o, D);
  }
  // glass: reflective by day with a room behind it, lamp-lit for some at night
  mb.paint(-1, tone(GLASS, rng.range(0.8, 1.2)), 0.07, 0.68, KIND.WINDOW);
  if (rng() < (o.shop ? 0.85 : 0.42)) mb.glow(rng.pick(LIT), o.shop ? rng.range(2.0, 3.0) : rng.range(0.9, 2.6));
  // the room's floor in world metres, under the sill
  const ground = mb.groundY;
  mb.ground(mb.point([u0, v0, 0])[1] - (o.shop ? 0.52 : 0.9));
  flatQuad(mb, u0, v0, u1, v1, D ? -D : 0.012);
  mb.groundY = ground;
  const z = D ? -D + 0.035 : 0.02;
  mb.flat(o.shop ? style.shopPaint : style.frame, 0.7);
  const fw = o.shop ? 0.08 : 0.065;
  flatQuad(mb, u0, v0, u0 + fw, v1, z);
  flatQuad(mb, u1 - fw, v0, u1, v1, z);
  flatQuad(mb, u0 + fw, v1 - fw, u1 - fw, v1, z);
  flatQuad(mb, u0 + fw, v0, u1 - fw, v0 + fw, z);
  if (detail) {
    const um = (u0 + u1) / 2;
    if (o.shop) {
      for (let u = u0 + 0.75; u < u1 - 0.4; u += 0.75) flatQuad(mb, u, v0, u + 0.04, v1, z - 0.004);
      flatQuad(mb, u0, v1 - 0.42, u1, v1 - 0.37, z - 0.008);
    } else {
      flatQuad(mb, um - 0.022, v0, um + 0.022, v1, z - 0.004);
      flatQuad(mb, u0, v0 + (v1 - v0) * 0.62, u1, v0 + (v1 - v0) * 0.62 + 0.035, z - 0.008);
    }
    // stone sill and lintel
    mb.paint(L.concrete, style.trim, 0.9);
    mb.box(u0 - 0.08, v0 - 0.09, 0, u1 + 0.08, v0, 0.095, 'z');
    if (detail > 1) mb.box(u0 - 0.1, v1, 0, u1 + 0.1, v1 + 0.13, 0.04, 'z');
  }
  if (!o.shutters) return;
  const pw = (u1 - u0) / 2 + 0.015;
  const open = o.shutters === 'open';
  const leaves = open ? [[u0 - pw - 0.02, u0 - 0.02], [u1 + 0.02, u1 + pw + 0.02]] : [[u0, (u0 + u1) / 2 - 0.008], [(u0 + u1) / 2 + 0.008, u1]];
  const n0 = open ? 0.018 : -0.07, n1 = open ? 0.06 : -0.03;
  for (const [a, b] of leaves) {
    mb.flat(style.shutter, 0.72);
    if (detail) mb.box(a, v0, n0, b, v1, n1, 'z');
    else flatQuad(mb, a, v0, b, v1, n1);
    if (detail > 1) {
      mb.flat(tone(style.shutter, 0.62), 0.75);
      for (let v = v0 + 0.12; v < v1 - 0.1; v += 0.15) flatQuad(mb, a + 0.05, v, b - 0.05, v + 0.045, n1 + 0.004);
    }
  }
}

function doorAt(mb, o, style, rng) {
  const { u0, u1, v0, v1 } = o;
  mb.paint(style.wallLayer, style.wallColor, 1);
  reveals(mb, o, 0.2);
  mb.paint(L.planksV, tone(style.door, 1.35), 0.75);
  flatQuad(mb, u0, v0, u1, v1, -0.17);
  if (style.detail) {
    mb.flat(tone(style.door, 1.1), 0.6);
    const um = (u0 + u1) / 2;
    for (const [a, b] of [[u0 + 0.1, um - 0.05], [um + 0.05, u1 - 0.1]]) {
      mb.box(a, v0 + 0.18, -0.17, b, v0 + 0.95, -0.14, 'z');
      mb.box(a, v0 + 1.1, -0.17, b, v1 - 0.32, -0.14, 'z');
    }
    mb.flat(0xc7a45a, 0.35, 0.9);
    mb.box(um + 0.08, v0 + 1.0, -0.14, um + 0.13, v0 + 1.06, -0.09);
    // stone surround and doorstep
    mb.paint(L.concrete, style.trim, 0.9);
    mb.box(u0 - 0.15, v0, 0, u0, v1 + 0.15, 0.055, 'z');
    mb.box(u1, v0, 0, u1 + 0.15, v1 + 0.15, 0.055, 'z');
    mb.box(u0, v1, 0, u1, v1 + 0.15, 0.055, 'z');
    mb.paint(L.concrete, 0xb9b2a4, 0.95);
    mb.box(u0 - 0.18, v0 - 0.2, -0.05, u1 + 0.18, v0, 0.34, 'z');
  }
}

function balcony(mb, u0, u1, v, style) {
  const a = u0 - 0.4, b = u1 + 0.4, out = 0.47;
  mb.paint(L.concrete, style.trim, 0.9);
  mb.box(a, v - 0.13, 0, b, v, out, 'z');
  for (const x of [a + 0.12, b - 0.22]) {
    mb.box(x, v - 0.3, 0, x + 0.1, v - 0.13, out * 0.66, 'z');
    mb.box(x, v - 0.46, 0, x + 0.1, v - 0.3, out * 0.3, 'z');
  }
  mb.flat(IRON, 0.45, 0.7);
  mb.box(a, v + 0.98, out - 0.065, b, v + 1.035, out - 0.01);
  if (!style.detail) {
    // far level: a few posts, so the rail does not shimmer
    for (let x = a; x <= b - 0.03; x += 0.42) mb.box(x, v, out - 0.05, x + 0.03, v + 0.98, out - 0.02, 'yY');
    return;
  }
  mb.box(a, v + 0.98, 0, a + 0.05, v + 1.035, out - 0.06, 'z');
  mb.box(b - 0.05, v + 0.98, 0, b, v + 1.035, out - 0.06, 'z');
  for (let x = a + 0.015; x < b - 0.02; x += 0.135) mb.box(x, v, out - 0.05, x + 0.022, v + 0.98, out - 0.028, 'yY');
  for (let z = 0.13; z < out - 0.1; z += 0.135) {
    mb.box(a + 0.012, v, z, a + 0.034, v + 0.98, z + 0.022, 'yY');
    mb.box(b - 0.034, v, z, b - 0.012, v + 0.98, z + 0.022, 'yY');
  }
}

export function awning(mb, u0, u1, v, color, depth = 0.55, drop = 0.36) {
  const stripes = Math.max(3, Math.round((u1 - u0) / 0.3));
  for (let i = 0; i < stripes; i++) {
    const a = u0 + ((u1 - u0) * i) / stripes, b = u0 + ((u1 - u0) * (i + 1)) / stripes;
    mb.flat(i % 2 ? 0xede6d6 : color, 0.88);
    mb.quad([a, v - drop, depth], [b, v - drop, depth], [b, v, 0.012], [a, v, 0.012]);
    mb.quad([a, v - 0.006, 0.012], [b, v - 0.006, 0.012], [b, v - drop - 0.006, depth], [a, v - drop - 0.006, depth]);
    mb.quad([a, v - drop - 0.16, depth], [b, v - drop - 0.16, depth], [b, v - drop, depth], [a, v - drop, depth]);
  }
  mb.flat(IRON, 0.5, 0.6);
  for (const u of [u0, u1]) mb.tube([[u, v - drop - 0.5, 0.01], [u, v - drop - 0.03, depth - 0.04]], [0.014, 0.014], 4);
}

export function buildHouse(mb, b, anchors) {
  // the layout stream is consumed identically at every detail level, so lit
  // windows and shutters do not change when a chunk swaps LOD
  const rng = createRng(b.seed);
  const deco = createRng(b.seed + 7);
  const { w, d, floors, storey, detail } = b;
  const F0 = b.floor - b.y;
  const E = F0 + floors * storey;
  const P = F0 + 0.32;
  const plastered = !['stone', 'rustic', 'redPlaster'].includes(b.wall);
  const style = {
    detail,
    wallLayer: { plaster: rng.chance(0.6) ? L.whitePlaster : L.plaster, painted: L.paintedPlaster, redPlaster: L.redPlaster, stone: L.stone, rustic: L.rustic }[b.wall],
    wallColor: plastered ? tone(b.color, 0.8) : tone(0xffffff, rng.range(0.86, 1.04)),
    trim: tone(b.trim, 0.82), frame: rng.chance(0.55) ? 0xe9e4d8 : 0x6a4b34,
    shutter: b.shutter, door: b.door, shopPaint: SHOP_PAINT[(b.sign + 8) % 8]
  };
  const shutterStyle = () => (rng.chance(0.68) ? 'open' : rng.chance(0.4) ? 'closed' : null);

  mb.at(b.x, b.y, b.z, b.rot);
  mb.ground(b.floor);

  // ------------------------------------------------------------------ openings per face
  const faces = [
    { m: face(1, 0, -w / 2, d / 2), W: w, rot: b.rot, list: [], front: true },
    { m: face(0, -1, w / 2, d / 2), W: d, rot: b.rot + Math.PI / 2, list: [] },
    { m: face(-1, 0, w / 2, -d / 2), W: w, rot: b.rot + Math.PI, list: [] },
    { m: face(0, 1, -w / 2, -d / 2), W: d, rot: b.rot - Math.PI / 2, list: [] }
  ];
  const win = (f, centre, width, floor, { tall = false, shutters = null } = {}) => {
    const base = F0 + floor * storey;
    const v0 = base + (tall ? 0.04 : floor ? 0.86 : 0.95), v1 = base + (floor ? 2.3 : 2.28);
    f.list.push({ type: 'window', floor, u0: centre - width / 2, u1: centre + width / 2, v0, v1, shutters, tall });
  };
  const bays = Math.max(2, Math.round((w - 0.5) / 2.3));
  const bay = w / bays;
  const front = faces[0];
  const doorBay = b.type === 'shop' ? (rng.chance(0.5) ? 0 : bays - 1) : rng.int(0, bays - 1);
  const winWidth = Math.min(1.02, bay - 0.75);
  front.list.push({ type: 'door', u0: bay * (doorBay + 0.5) - 0.54, u1: bay * (doorBay + 0.5) + 0.54, v0: F0, v1: F0 + 2.3 });
  let shopFront = null;
  if (b.type === 'shop') {
    const from = doorBay === 0 ? bay + 0.12 : 0.35, to = doorBay === 0 ? w - 0.35 : w - bay - 0.12;
    shopFront = { type: 'window', floor: 0, shop: true, u0: from, u1: to, v0: F0 + 0.52, v1: F0 + 2.42 };
    front.list.push(shopFront);
  } else {
    for (let i = 0; i < bays; i++) if (i !== doorBay) win(front, bay * (i + 0.5), winWidth, 0, { shutters: shutterStyle() });
  }
  const balconyBay = b.balcony ? (bays > 2 ? 1 + rng.int(0, bays - 3) : rng.int(0, bays - 1)) : -1;
  for (let k = 1; k < floors; k++) {
    for (let i = 0; i < bays; i++) {
      const tall = i === balconyBay && k === 1;
      win(front, bay * (i + 0.5), tall ? Math.min(1.15, bay - 0.6) : winWidth, k, { tall, shutters: tall ? 'open' : shutterStyle() });
    }
  }
  for (let fi = 1; fi < 4; fi++) {
    const f = faces[fi];
    const n = Math.max(1, Math.round((f.W - 1) / 3.4));
    for (let k = 0; k < floors; k++) {
      for (let i = 0; i < n; i++) {
        const present = rng.chance(0.68), shutters = rng.chance(0.6) ? 'open' : null;
        if (present) win(f, (f.W / n) * (i + 0.5), 0.9, k, { shutters });
      }
    }
  }

  // ------------------------------------------------------------------ faces
  for (const f of faces) {
    mb.push(f.m);
    // base course, broken only where the door is
    mb.paint(b.wall === 'stone' ? L.rustic : L.stone, tone(0xffffff, 0.72), 1);
    const doors = f.list.filter((o) => o.type === 'door');
    wall(mb, f.W, 0, P, doors.map((o) => ({ u0: o.u0, u1: o.u1, v0: o.v0, v1: P })));
    mb.paint(style.wallLayer, style.wallColor, 1);
    wall(mb, f.W, P, E, f.list);
    for (const o of f.list) {
      if (o.type === 'door') doorAt(mb, o, style, rng);
      else windowAt(mb, o, style, rng);
    }
    // flower boxes and pots under some upper windows
    if (b.flowers && detail) {
      for (const o of f.list) {
        if (o.floor < 1 || o.tall || !deco.chance(f.front ? 0.45 : 0.2)) continue;
        mb.flat(deco.pick([0x9a4f2e, 0x6c4a34, 0x3c5a48]), 0.85);
        mb.box(o.u0 - 0.04, o.v0 - 0.3, 0.02, o.u1 + 0.04, o.v0 - 0.1, 0.21, 'z');
        const [x, y, z] = mb.point([(o.u0 + o.u1) / 2, o.v0 - 0.12, 0.12]);
        anchors?.push({ species: deco.pick(['windowRed', 'windowPink', 'windowGreen']), x, y, z, rot: f.rot, scale: (o.u1 - o.u0) * 0.95 });
      }
    }
    // string course between floors
    if (detail > 1 && plastered && (b.type === 'villa' || b.type === 'townhouse') && floors > 1) {
      mb.paint(L.concrete, style.trim, 0.9);
      mb.box(0, F0 + storey - 0.09, 0, f.W, F0 + storey + 0.03, 0.05, 'z');
    }
    if (f.front) {
      const balconyWindow = f.list.find((o) => o.tall);
      if (balconyWindow) balcony(mb, balconyWindow.u0, balconyWindow.u1, F0 + storey, style);
      if (shopFront) {
        mb.flat(style.shopPaint, 0.65);
        mb.box(shopFront.u0 - 0.1, F0 + 2.55, 0, shopFront.u1 + 0.1, F0 + 3.0, 0.07, 'z');
        mb.flat(0xf3ead3, 0.6).glow(0xffd9a0, 0.5);
        mb.text(SHOPS[b.sign % SHOPS.length], (shopFront.u0 + shopFront.u1) / 2, F0 + 2.775, 0.076, 0.27, { maxWidth: shopFront.u1 - shopFront.u0 - 0.15 });
        if (b.awningOn) awning(mb, shopFront.u0 - 0.05, shopFront.u1 + 0.05, F0 + 2.54, b.awning);
      } else if (b.awningOn) {
        const door = doors[0];
        awning(mb, door.u0 - 0.3, door.u1 + 0.3, F0 + 2.86, b.awning, 0.55, 0.3);
      }
      if (detail > 1) {
        mb.flat(0x8a8f92, 0.5, 0.6);
        mb.tube([[f.W - 0.12, E - 0.05, 0.075], [f.W - 0.12, 0.35, 0.075], [f.W - 0.12, 0.12, 0.2]], [0.045, 0.045, 0.045], 5);
      }
    }
    mb.pop();
  }
  mb.ground(null);
  roof(mb, b, E, style, rng);
  mb.pop();
}

// -------------------------------------------------------------------- roofs
function roof(mb, b, E, style, rng) {
  const { w, d, detail } = b;
  if (b.roof === 'flat') return flatRoof(mb, b, E, style, rng);
  const tile = b.roofTiles === 'clay' ? L.clayTiles : L.ceramicTiles;
  const k = rng.range(0.82, 1.05);
  const tint = [k, k * rng.range(0.93, 1.03), k * rng.range(0.9, 1.0)];
  const o = 0.4, g = 0.2;
  const ey = E - o * TAN;
  // hip and gable share the code with width/depth swapped when the ridge turns
  const turned = b.roof === 'gableZ' || (b.roof === 'hip' && d > w);
  const W = turned ? d : w, D = turned ? w : d;
  const rise = (D / 2) * TAN, top = E + rise;
  mb.at(0, 0, 0, turned ? Math.PI / 2 : 0);
  const hip = b.roof === 'hip';
  const hw = W / 2 + (hip ? o : g), hd = D / 2 + o;
  const ridge = hip ? (W - D) / 2 : hw;
  mb.paint(tile, tint, 0.95);
  mb.quad([-hw, ey, hd], [hw, ey, hd], [ridge, top, 0], [-ridge, top, 0]);
  mb.quad([hw, ey, -hd], [-hw, ey, -hd], [-ridge, top, 0], [ridge, top, 0]);
  if (hip) {
    mb.tri([hw, ey, hd], [hw, ey, -hd], [ridge, top, 0]);
    mb.tri([-hw, ey, -hd], [-hw, ey, hd], [-ridge, top, 0]);
  } else {
    mb.paint(style.wallLayer, style.wallColor, 1);
    mb.tri([W / 2, E, D / 2], [W / 2, E, -D / 2], [W / 2, top - 0.04, 0]);
    mb.tri([-W / 2, E, -D / 2], [-W / 2, E, D / 2], [-W / 2, top - 0.04, 0]);
    if (detail) {
      // little attic vent in each gable
      mb.flat(0x2b211a, 0.9);
      for (const sx of [-1, 1]) mb.box(sx * (W / 2 + 0.006) - 0.004, E + rise * 0.28, -0.22, sx * (W / 2 + 0.006) + 0.004, E + rise * 0.28 + 0.42, 0.22);
    }
  }
  // boxed eaves: soffit, fascia and rafter tails
  mb.paint(L.planksH, tone(0x8a6446, 1), 0.85);
  for (const s of [-1, 1]) {
    const z0 = s * (D / 2 - 0.02), z1 = s * hd;
    mb.box(-hw, ey - 0.075, Math.min(z0, z1), hw, ey - 0.015, Math.max(z0, z1), 'Y');
    if (hip) mb.box(s > 0 ? W / 2 - 0.02 : -hw, ey - 0.075, -D / 2, s > 0 ? hw : -W / 2 + 0.02, ey - 0.015, D / 2, 'Y');
  }
  if (detail > 1) {
    for (let x = -W / 2 + 0.2; x < W / 2 - 0.1; x += 0.62) mb.box(x, ey - 0.16, D / 2, x + 0.09, ey - 0.075, hd - 0.05, 'z');
  }
  if (detail) {
    mb.paint(tile, tone(tint, 0.78), 0.95);
    if (ridge > 0.05) mb.tube([[-ridge, top + 0.02, 0], [ridge, top + 0.02, 0]], [0.11, 0.11], 6, { capEnd: true });
    if (hip) {
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mb.tube([[sx * hw, ey + 0.02, sz * hd], [sx * ridge, top + 0.02, 0]], [0.085, 0.085], 5);
    } else if (detail > 1) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) mb.tube([[sx * (hw - 0.04), ey + 0.03, sz * hd], [sx * (hw - 0.04), top + 0.03, 0]], [0.075, 0.075], 5);
      }
    }
  }
  mb.pop();
  if (b.chimney) {
    const x = rng.range(-w / 2 + 0.7, w / 2 - 0.7), z = -d / 4;
    const peak = E + (Math.min(w, d) / 2) * TAN;
    mb.paint(style.wallLayer, style.wallColor, 1);
    mb.box(x - 0.32, E - 0.1, z - 0.26, x + 0.32, peak + 0.5, z + 0.26, 'y');
    mb.paint(L.concrete, 0xa8a296, 0.95);
    mb.box(x - 0.4, peak + 0.5, z - 0.34, x + 0.4, peak + 0.6, z + 0.34);
    mb.paint(L.clayTiles, tint, 0.95);
    for (const dx of [-0.16, 0.16]) mb.cylinder(x + dx, peak + 0.6, z, 0.11, 0.09, 0.3, 7);
  }
  if (detail && rng.chance(0.22)) {
    const x = rng.range(-w / 3, w / 3), y = E + (Math.min(w, d) / 2) * TAN * 0.5;
    mb.flat(0x5c6063, 0.5, 0.7);
    mb.box(x - 0.012, y, -0.012, x + 0.012, y + 1.5, 0.012);
    for (let k = 0; k < 4; k++) mb.box(x - 0.3 + k * 0.03, y + 1.1 + k * 0.12, -0.01, x + 0.3 - k * 0.03, y + 1.12 + k * 0.12, 0.01);
  }
}

function flatRoof(mb, b, E, style, rng) {
  const { w, d, detail } = b;
  mb.paint(L.concrete, 0x9d968a, 1);
  mb.quad([-w / 2, E + 0.02, d / 2], [w / 2, E + 0.02, d / 2], [w / 2, E + 0.02, -d / 2], [-w / 2, E + 0.02, -d / 2]);
  const t = 0.24, h = 0.72;
  const sides = [[-w / 2, -d / 2, w / 2, -d / 2 + t], [-w / 2, d / 2 - t, w / 2, d / 2], [-w / 2, -d / 2 + t, -w / 2 + t, d / 2 - t], [w / 2 - t, -d / 2 + t, w / 2, d / 2 - t]];
  for (const [x0, z0, x1, z1] of sides) {
    mb.paint(style.wallLayer, style.wallColor, 1);
    mb.box(x0, E, z0, x1, E + h, z1, 'y');
    mb.paint(L.concrete, style.trim, 0.9);
    mb.box(x0 - 0.05, E + h, z0 - 0.05, x1 + 0.05, E + h + 0.09, z1 + 0.05, 'y');
  }
  if (!detail) return;
  if (rng.chance(0.5)) {
    // roof terrace pergola
    mb.paint(L.planksH, tone(0xa8825e, 1), 0.85);
    const px = rng.range(-w / 5, w / 5);
    for (const [x, z] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) mb.box(px + x - 0.05, E, z - 0.05, px + x + 0.05, E + 2.2, z + 0.05, 'y');
    for (let z = -1.3; z <= 1.31; z += 0.42) mb.box(px - 1.55, E + 2.2, z - 0.04, px + 1.55, E + 2.29, z + 0.04);
  } else {
    mb.paint(style.wallLayer, style.wallColor, 1);
    mb.box(-w / 2 + t, E, -d / 2 + t, -w / 2 + t + 2.2, E + 2.1, -d / 2 + t + 1.9, 'y');
    mb.paint(L.concrete, style.trim, 0.9);
    mb.box(-w / 2 + t - 0.1, E + 2.1, -d / 2 + t - 0.1, -w / 2 + t + 2.3, E + 2.22, -d / 2 + t + 2.0);
  }
}
