// Street furniture, beach things, roadside signs and the thin stuff strung
// between poles and buildings. Each prop is drawn at the origin with +z as its
// front, then placed by the record from the placement pass.
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { VERGE } from '../world/world.js';
import { L } from './arch.js';
import { KIND, rgb } from './builder.js';
import { tone } from './houses.js';

const IRON = 0x2b2e31;
const WARM_GLASS = 0xf3dfb4;
const LAMP_LIGHT = 0xffa64a;

const iron = (mb) => mb.flat(IRON, 0.45, 0.7);
// plank layers are normalised: the vertex colour is the wood itself
const wood = (mb, k = 1) => mb.paint(L.planksH, tone(0xa57a55, k), 0.85);
const lampGlass = (mb, k = 5) => mb.paint(-1, WARM_GLASS, 0.25, 0.1, KIND.LAMP).glow(LAMP_LIGHT, k);

/** A two-sided quad (cloth, thin boards). */
function sheet(mb, a, b, c, d) {
  mb.quad(a, b, c, d);
  mb.quad(a, d, c, b);
}

/** Torus: flat (in XZ) or upright (in XY). */
function hoop(mb, x, y, z, R, r, { flat = true, seg = 14, sides = 5 } = {}) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    pts.push(flat ? [x + Math.cos(a) * R, y, z + Math.sin(a) * R] : [x + Math.cos(a) * R, y + Math.sin(a) * R, z]);
  }
  mb.tube(pts, [r], sides);
}

function disc(mb, x, y, z, r, dir, seg = 8) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z], q = [x + Math.cos(b) * r, y + Math.sin(b) * r, z];
    if (dir > 0) mb.tri([x, y, z], p, q); else mb.tri([x, y, z], q, p);
  }
}

function discX(mb, x, y, z, r, dir, seg = 10) {
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2;
    const p = [x, y + Math.sin(a) * r, z - Math.cos(a) * r], q = [x, y + Math.sin(b) * r, z - Math.cos(b) * r];
    if (dir > 0) mb.tri([x, y, z], p, q); else mb.tri([x, y, z], q, p);
  }
}

function frustum(mb, y0, y1, r0, r1) {
  const a = [[-r0, y0, r0], [r0, y0, r0], [r0, y0, -r0], [-r0, y0, -r0]];
  const b = [[-r1, y1, r1], [r1, y1, r1], [r1, y1, -r1], [-r1, y1, -r1]];
  for (let i = 0; i < 4; i++) mb.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]);
}

/** Painted stroke in the XY plane from a to b. */
function stroke(mb, [ax, ay], [bx, by], w, z) {
  const len = Math.hypot(bx - ax, by - ay) || 1e-4;
  const ux = ((bx - ax) / len) * w / 2, uy = ((by - ay) / len) * w / 2;
  mb.quad([ax + uy, ay - ux, z], [bx + uy, by - ux, z], [bx - uy, by + ux, z], [ax - uy, ay + ux, z]);
}

function tyre(mb, x, y, z, R) {
  mb.lathe(x, z, [[R * 0.55, y], [R * 0.92, y + 0.015], [R, y + 0.06], [R, y + 0.16], [R * 0.92, y + 0.205], [R * 0.55, y + 0.22]], 11);
  mb.lathe(x, z, [[R * 0.55, y + 0.22], [R * 0.5, y + 0.11], [R * 0.55, y]], 11);
}

function chair(mb) {
  wood(mb, 1.1);
  mb.box(-0.2, 0.43, -0.2, 0.2, 0.47, 0.2);
  mb.box(-0.2, 0.62, -0.22, 0.2, 0.72, -0.19);
  mb.box(-0.2, 0.78, -0.22, 0.2, 0.88, -0.19);
  iron(mb);
  for (const x of [-0.19, 0.16]) {
    mb.box(x, 0, 0.15, x + 0.03, 0.43, 0.18);
    mb.box(x, 0, -0.22, x + 0.03, 0.9, -0.19);
  }
}

const PROPS = {
  lantern(mb) {
    iron(mb);
    mb.box(-0.05, 0.14, -0.43, 0.05, 0.36, -0.41);
    mb.tube([[0, 0.3, -0.42], [0, 0.31, -0.16], [0, 0.22, 0]], [0.018, 0.018, 0.018], 5);
    mb.cylinder(0, 0.1, 0, 0.17, 0.035, 0.11, 8);
    mb.cylinder(0, -0.19, 0, 0.04, 0.09, 0.05, 8, { capBottom: true });
    lampGlass(mb, 5);
    mb.cylinder(0, -0.14, 0, 0.09, 0.125, 0.24, 8, { capTop: false });
    iron(mb);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      mb.tube([[Math.cos(a) * 0.095, -0.14, Math.sin(a) * 0.095], [Math.cos(a) * 0.13, 0.1, Math.sin(a) * 0.13]], [0.008], 3);
    }
  },

  pot(mb, p, rng) {
    const s = p.scale || 1;
    mb.flat(rng.pick([0xb5643c, 0xa9562f, 0xc07a4e]), 0.86);
    mb.lathe(0, 0, [[0.13 * s, 0], [0.17 * s, 0.05 * s], [0.22 * s, 0.3 * s], [0.25 * s, 0.34 * s], [0.25 * s, 0.39 * s], [0.21 * s, 0.39 * s], [0.19 * s, 0.34 * s]], 10);
    mb.flat(0x3a2a1c, 1);
    mb.cylinder(0, 0.3 * s, 0, 0.19 * s, 0.19 * s, 0.05 * s, 10);
  },

  bench(mb) {
    wood(mb, 0.95);
    for (let i = 0; i < 3; i++) mb.box(-0.8, 0.44, -0.2 + i * 0.15, 0.8, 0.48, -0.08 + i * 0.15);
    for (const y of [0.64, 0.8]) mb.box(-0.8, y, -0.27, 0.8, y + 0.12, -0.235);
    iron(mb);
    for (const x of [-0.72, 0.68]) {
      mb.box(x, 0, 0.14, x + 0.04, 0.44, 0.19);
      mb.box(x, 0, -0.24, x + 0.04, 0.95, -0.19);
      mb.box(x, 0.4, -0.24, x + 0.04, 0.44, 0.19);
      mb.box(x, 0.62, -0.19, x + 0.04, 0.66, 0.2);
      mb.box(x, 0.44, 0.15, x + 0.04, 0.64, 0.19);
    }
  },

  cafeSet(mb, p, rng) {
    iron(mb);
    mb.cylinder(0, 0, 0, 0.22, 0.03, 0.06, 8);
    mb.cylinder(0, 0.05, 0, 0.03, 0.03, 0.66, 6, { capTop: false });
    mb.flat(0xe8e2d4, 0.35, 0.2);
    mb.cylinder(0, 0.71, 0, 0.36, 0.36, 0.035, 14, { capBottom: true });
    mb.flat(0xf5f0e6, 0.3);
    mb.cylinder(0.1, 0.745, 0.05, 0.04, 0.045, 0.07, 8);
    mb.flat(rng.pick([0x9b3b2c, 0x2f5a7a, 0x3b6a49]), 0.3, 0.2);
    mb.cylinder(-0.12, 0.745, -0.06, 0.04, 0.015, 0.24, 8);
    for (const side of [-1, 1]) {
      mb.at(side * 0.62, 0, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      chair(mb);
      mb.pop();
    }
  },

  bicycle(mb, p, rng) {
    const paint = rng.pick([0x1f5e8a, 0xa8352a, 0x2d6b4a, 0x222222, 0xd9c8a0]);
    for (const x of [-0.52, 0.52]) {
      mb.flat(0x17181a, 0.85);
      hoop(mb, x, 0.34, 0, 0.32, 0.022, { flat: false, seg: 16 });
      mb.flat(0xb9bdc2, 0.3, 0.9);
      hoop(mb, x, 0.34, 0, 0.29, 0.008, { flat: false, seg: 16, sides: 3 });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 6;
        mb.tube([[x - Math.cos(a) * 0.29, 0.34 - Math.sin(a) * 0.29, 0], [x + Math.cos(a) * 0.29, 0.34 + Math.sin(a) * 0.29, 0]], [0.003], 3);
      }
    }
    mb.flat(paint, 0.35, 0.5);
    const bb = [-0.04, 0.3, 0], seat = [-0.2, 0.8, 0], head = [0.34, 0.76, 0], rear = [-0.52, 0.34, 0], front = [0.52, 0.34, 0];
    for (const [a, b] of [[bb, seat], [bb, head], [seat, head], [rear, bb], [rear, seat], [head, front], [head, [0.31, 0.92, 0]]]) mb.tube([a, b], [0.018], 5);
    iron(mb);
    mb.box(-0.3, 0.83, -0.05, -0.11, 0.87, 0.05);
    mb.tube([[0.31, 0.92, -0.22], [0.31, 0.92, 0.22]], [0.014], 5);
  },

  /** Arch over the mouth of an alley. */
  passage(mb, p, rng) {
    const half = p.width / 2, pier = 0.34, inner = half - pier;
    const spring = 2.25, rise = Math.min(inner, 0.85), top = spring + rise + 0.42;
    mb.paint(L.whitePlaster, tone(rng.pick([0xf2ead8, 0xead6a8, 0xd9a35a, 0xf4f0e6]), 0.8), 1);
    mb.ground(p.y);
    for (const s of [-1, 1]) mb.box(s > 0 ? inner : -half, -0.25, -0.2, s > 0 ? half : -inner, top, 0.2, 'y');
    const n = 12;
    const curve = (i) => {
      const a = (i / n) * Math.PI;
      return [-Math.cos(a) * inner, spring + Math.sin(a) * rise];
    };
    for (let i = 0; i < n; i++) {
      const [x0, y0] = curve(i), [x1, y1] = curve(i + 1);
      mb.quad([x0, y0, 0.2], [x1, y1, 0.2], [x1, top, 0.2], [x0, top, 0.2]);
      mb.quad([x1, y1, -0.2], [x0, y0, -0.2], [x0, top, -0.2], [x1, top, -0.2]);
      mb.quad([x0, y0, -0.2], [x1, y1, -0.2], [x1, y1, 0.2], [x0, y0, 0.2]);
    }
    mb.ground(null);
    mb.paint(L.concrete, 0xd7cdb8, 0.9);
    mb.box(-half - 0.06, top - 0.07, -0.27, half + 0.06, top + 0.01, 0.27);
    mb.paint(L.clayTiles, [0.95, 0.9, 0.86], 0.95);
    mb.quad([-half - 0.06, top, 0.3], [half + 0.06, top, 0.3], [half + 0.06, top + 0.17, 0], [-half - 0.06, top + 0.17, 0]);
    mb.quad([half + 0.06, top, -0.3], [-half - 0.06, top, -0.3], [-half - 0.06, top + 0.17, 0], [half + 0.06, top + 0.17, 0]);
  },

  barrel(mb) {
    mb.paint(L.planksV, tone(0x8a5a36, 1.1), 0.8);
    mb.lathe(0, 0, [[0.25, 0], [0.31, 0.18], [0.335, 0.45], [0.31, 0.72], [0.25, 0.9]], 12);
    mb.cylinder(0, 0.855, 0, 0.245, 0.245, 0.03, 12);
    mb.flat(0x3a3d40, 0.5, 0.7);
    for (const [y, r] of [[0.1, 0.29], [0.72, 0.322], [0.45, 0.343]]) hoop(mb, 0, y, 0, r, 0.012, { sides: 4 });
  },

  crates(mb, p, rng) {
    const crate = (x, y, z, s, ry) => {
      mb.at(x, y, z, ry);
      wood(mb, rng.range(0.95, 1.25));
      mb.box(-s / 2, 0, -s / 2, s / 2, s, s / 2, 'y');
      mb.paint(L.planksH, tone(0xa57a55, 0.55), 0.9);
      const e = 0.02;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.box((sx * s) / 2 - e, 0, (sz * s) / 2 - e, (sx * s) / 2 + e, s + 0.01, (sz * s) / 2 + e, 'y');
      for (const y0 of [0.01, s - 0.06]) {
        mb.box(-s / 2 - e, y0, s / 2 - 0.005, s / 2 + e, y0 + 0.05, s / 2 + e, 'z');
        mb.box(-s / 2 - e, y0, -s / 2 - e, s / 2 + e, y0 + 0.05, -s / 2 + 0.005, 'Z');
      }
      mb.pop();
    };
    crate(-0.3, 0, 0, 0.55, rng.range(-0.2, 0.2));
    crate(0.32, 0, 0.05, 0.5, rng.range(-0.3, 0.3));
    crate(-0.05, 0.55, 0, 0.45, rng.range(-0.5, 0.5));
  },

  woodpile(mb, p, rng) {
    const r = 0.095;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 6 - row; i++) {
        const x = (i - (5 - row) / 2) * r * 2.05, y = r + row * r * 1.75;
        const z0 = -0.4 + rng.range(-0.04, 0.04);
        mb.paint(L.bark, tone(0xffffff, rng.range(0.8, 1.1)), 1);
        mb.tube([[x, y, z0], [x, y, z0 + 0.8]], [r, r], 7);
        mb.flat(rng.pick([0xc49a6a, 0xb58a5c]), 0.9);
        disc(mb, x, y, z0, r, -1);
        disc(mb, x, y, z0 + 0.8, r, 1);
      }
    }
  },

  lampIron(mb) {
    iron(mb);
    mb.lathe(0, 0, [[0.16, 0], [0.15, 0.25], [0.09, 0.35], [0.065, 0.45]], 8);
    mb.cylinder(0, 0.45, 0, 0.062, 0.045, 3.1, 8, { capTop: false });
    mb.cylinder(0, 3.5, 0, 0.1, 0.06, 0.12, 8);
    lampGlass(mb, 6);
    mb.cylinder(0, 3.62, 0, 0.13, 0.2, 0.42, 6, { capTop: false });
    iron(mb);
    mb.cylinder(0, 4.04, 0, 0.27, 0.06, 0.17, 6, { capBottom: true });
    mb.cylinder(0, 4.2, 0, 0.03, 0.01, 0.14, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      mb.tube([[Math.cos(a) * 0.135, 3.62, -Math.sin(a) * 0.135], [Math.cos(a) * 0.205, 4.04, -Math.sin(a) * 0.205]], [0.009], 3);
    }
  },

  lampSea(mb) {
    mb.flat(0x2f4f4a, 0.4, 0.6);
    mb.lathe(0, 0, [[0.2, 0], [0.19, 0.3], [0.1, 0.45], [0.08, 0.6]], 10);
    mb.cylinder(0, 0.6, 0, 0.078, 0.05, 3.7, 10, { capTop: false });
    mb.tube([[-0.42, 4.1, 0], [-0.2, 4.25, 0], [0, 4.3, 0], [0.2, 4.25, 0], [0.42, 4.1, 0]], [0.025], 6);
    mb.cylinder(0, 4.3, 0, 0.03, 0.01, 0.3, 6);
    for (const x of [-0.42, 0.42]) {
      mb.flat(0x2f4f4a, 0.4, 0.6);
      mb.cylinder(x, 4.08, 0, 0.13, 0.03, 0.08, 10);
      lampGlass(mb, 5.5);
      mb.lathe(x, 0, [[0.03, 3.84], [0.12, 3.9], [0.14, 3.99], [0.11, 4.09]], 10);
    }
  },

  flagPole(mb) {
    mb.flat(0xe9e7e0, 0.35, 0.4);
    mb.tube([[0, -0.05, 0], [0, 4.4, 0]], [0.045, 0.03], 7);
    mb.flat(0xc9a24a, 0.3, 0.9);
    mb.lathe(0, 0, [[0.01, 4.38], [0.055, 4.43], [0.01, 4.5]], 8);
  },

  bin(mb) {
    mb.flat(0x2d4a3c, 0.5, 0.5);
    mb.cylinder(0, 0.04, 0, 0.19, 0.23, 0.72, 10, { capTop: false });
    hoop(mb, 0, 0.77, 0, 0.23, 0.025, {});
    mb.flat(0x0f1210, 0.9);
    mb.cylinder(0, 0.6, 0, 0.2, 0.2, 0.02, 10);
  },

  lifeRing(mb) {
    wood(mb);
    mb.box(-0.05, -0.05, -0.09, 0.05, 1.35, -0.03);
    for (let i = 0; i < 8; i++) {
      mb.flat(i % 2 ? 0xf1ede4 : 0xd2412f, 0.45);
      const pts = [];
      for (let k = 0; k <= 3; k++) {
        const a = ((i + k / 3) / 8) * Math.PI * 2;
        pts.push([Math.cos(a) * 0.26, 1.0 + Math.sin(a) * 0.26, 0.04]);
      }
      mb.tube(pts, [0.06], 7);
    }
  },

  tent(mb, p, rng) {
    const color = rng.pick([0xc23b2e, 0x1e5c9c, 0xf1efe8, 0xf0b429, 0x2b2f36]);
    mb.flat(0xc9ccd1, 0.35, 0.8);
    for (const x of [-1.75, 1.75]) for (const z of [-1.75, 1.75]) mb.tube([[x, -0.05, z], [x, 2.35, z]], [0.04], 6);
    const E = 1.9, y0 = 2.35, apex = 3.25;
    const corners = [[-E, y0, E], [E, y0, E], [E, y0, -E], [-E, y0, -E]];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      mb.flat(color, 0.75);
      mb.tri(a, b, [0, apex, 0]);
      mb.tri(b, a, [0, apex - 0.03, 0]);
      mb.flat(tone(color, 0.8), 0.75);
      sheet(mb, [a[0], y0 - 0.32, a[2]], [b[0], y0 - 0.32, b[2]], b, a);
    }
    mb.flat(0xe6e2d8, 0.8);
    sheet(mb, [-1.75, 0.05, -1.75], [1.75, 0.05, -1.75], [1.75, 2.05, -1.75], [-1.75, 2.05, -1.75]);
    wood(mb, 0.9);
    mb.box(-1.2, 0.8, -1.4, 1.2, 0.86, -0.8);
    iron(mb);
    for (const x of [-1.15, 1.1]) for (const z of [-1.35, -0.86]) mb.box(x, -0.05, z, x + 0.05, 0.8, z + 0.05);
    mb.flat(0x161719, 0.9);
    for (let k = 0; k < 3; k++) tyre(mb, 1.2, k * 0.22, 0.9, 0.34);
  },

  tyreStack(mb, p, rng) {
    for (let k = 0; k < 4; k++) {
      const jitter = rng.range(-0.025, 0.025);
      mb.flat(p.color !== undefined && k % 2 === 1 ? p.color : 0x17181b, 0.82);
      tyre(mb, jitter, k * 0.22, -jitter, 0.36);
    }
  },

  kiosk(mb, p, rng) {
    const roof = rng.pick([0xc23b2e, 0x2f7d62, 0x1f5c96]);
    mb.paint(L.planksV, tone(0xf2e6cc, 0.85), 0.7);
    mb.cylinder(0, -0.1, 0, 1.35, 1.35, 1.15, 6, { capTop: false });
    mb.paint(L.concrete, 0xd8cfbb, 0.8);
    mb.cylinder(0, 1.05, 0, 1.52, 1.52, 0.07, 6, { capBottom: true });
    mb.flat(0xd9d4c7, 0.5);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      mb.tube([[Math.cos(a) * 1.25, 1.1, -Math.sin(a) * 1.25], [Math.cos(a) * 1.25, 2.45, -Math.sin(a) * 1.25]], [0.045], 6);
    }
    mb.paint(-1, [0.13, 0.17, 0.215], 0.07, 0.6, KIND.GLASS).glow(0xffc47a, 1.8);
    mb.cylinder(0, 1.12, 0, 0.8, 0.8, 1.3, 6, { capTop: false });
    mb.flat(roof, 0.6);
    mb.lathe(0, 0, [[1.7, 2.42], [1.65, 2.55], [0.15, 3.2], [0, 3.25]], 6);
    mb.cylinder(0, 2.36, 0, 1.7, 1.7, 0.08, 6, { capTop: false, capBottom: true });
    mb.flat(0xf4efe2, 0.6);
    mb.cylinder(0, 3.2, 0, 0.05, 0.05, 0.35, 6);
    mb.flat(0x8a2f24, 0.6);
    mb.box(-0.62, 0.55, 1.15, 0.62, 0.9, 1.19, 'z');
    mb.flat(0xfff3d8, 0.5).glow(0xffd9a0, 0.8);
    mb.text('GELADOS', 0, 0.725, 1.195, 0.2, { maxWidth: 1.1 });
  },

  parasol(mb, p, rng) {
    const lean = rng.range(-0.08, 0.08);
    mb.flat(0xd8d4c8, 0.4, 0.5);
    mb.tube([[0, -0.3, 0], [lean, 2.34, lean * 0.5]], [0.028], 6);
    const n = 10, R = 1.35, rim = 1.9, apex = 2.36, cx = lean, cz = lean * 0.5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      const A = [cx + Math.cos(a) * R, rim, cz - Math.sin(a) * R], B = [cx + Math.cos(b) * R, rim, cz - Math.sin(b) * R];
      mb.flat(i % 2 ? p.color : 0xf4efe2, 0.8);
      mb.tri(A, B, [cx, apex, cz]);
      mb.tri(B, A, [cx, apex - 0.02, cz]);
      sheet(mb, [A[0], rim - 0.12, A[2]], [B[0], rim - 0.12, B[2]], B, A);
    }
    // a lounger in the shade
    wood(mb, 1.1);
    mb.box(0.55, 0.22, -0.85, 1.15, 0.28, 0.55);
    mb.flat(p.color, 0.85);
    mb.box(0.58, 0.28, -0.35, 1.12, 0.33, 0.55);
    mb.quad([0.58, 0.28, -0.35], [1.12, 0.28, -0.35], [1.12, 0.6, -0.8], [0.58, 0.6, -0.8]);
    mb.quad([1.12, 0.26, -0.37], [0.58, 0.26, -0.37], [0.58, 0.58, -0.82], [1.12, 0.58, -0.82]);
    iron(mb);
    for (const x of [0.58, 1.08]) for (const z of [-0.75, 0.45]) mb.box(x, -0.2, z, x + 0.04, 0.22, z + 0.04);
  },

  cabin(mb, p) {
    const w = 1.9, d = 1.8, h = 2.1;
    mb.paint(L.planksH, tone(0xa57a55, 0.8), 0.9);
    mb.box(-w / 2 - 0.08, -0.45, -d / 2 - 0.08, w / 2 + 0.08, 0.1, d / 2 + 0.25);
    const boards = (n, fn) => {
      for (let i = 0; i < n; i++) {
        mb.paint(L.planksV, tone(i % 2 ? p.color : 0xf1ece0, 0.9), 0.8);
        fn(i / n, (i + 1) / n);
      }
    };
    boards(8, (a, b) => {
      mb.box(-w / 2 + w * a, 0.1, d / 2 - 0.05, -w / 2 + w * b, h, d / 2, 'y');
      mb.box(-w / 2 + w * a, 0.1, -d / 2, -w / 2 + w * b, h, -d / 2 + 0.05, 'y');
    });
    boards(7, (a, b) => {
      mb.box(-w / 2, 0.1, -d / 2 + d * a, -w / 2 + 0.05, h, -d / 2 + d * b, 'y');
      mb.box(w / 2 - 0.05, 0.1, -d / 2 + d * a, w / 2, h, -d / 2 + d * b, 'y');
    });
    mb.paint(L.planksV, tone(0x2d4a63, 1), 0.7);
    mb.box(-0.36, 0.1, d / 2, 0.36, 1.85, d / 2 + 0.03, 'z');
    mb.paint(L.planksV, tone(0xf1ece0, 0.9), 0.8);
    mb.tri([-w / 2, h, d / 2 - 0.01], [w / 2, h, d / 2 - 0.01], [0, h + 0.6, d / 2 - 0.01]);
    mb.tri([w / 2, h, -d / 2 + 0.01], [-w / 2, h, -d / 2 + 0.01], [0, h + 0.6, -d / 2 + 0.01]);
    mb.flat(p.color, 0.7);
    mb.quad([w / 2 + 0.15, h - 0.04, d / 2 + 0.2], [w / 2 + 0.15, h - 0.04, -d / 2 - 0.12], [0, h + 0.66, -d / 2 - 0.12], [0, h + 0.66, d / 2 + 0.2]);
    mb.quad([-w / 2 - 0.15, h - 0.04, -d / 2 - 0.12], [-w / 2 - 0.15, h - 0.04, d / 2 + 0.2], [0, h + 0.66, d / 2 + 0.2], [0, h + 0.66, -d / 2 - 0.12]);
    mb.flat(0xe8e2d2, 0.8);
    mb.quad([0, h + 0.62, d / 2 + 0.2], [0, h + 0.62, -d / 2 - 0.12], [w / 2 + 0.15, h - 0.08, -d / 2 - 0.12], [w / 2 + 0.15, h - 0.08, d / 2 + 0.2]);
    mb.quad([0, h + 0.62, -d / 2 - 0.12], [0, h + 0.62, d / 2 + 0.2], [-w / 2 - 0.15, h - 0.08, d / 2 + 0.2], [-w / 2 - 0.15, h - 0.08, -d / 2 - 0.12]);
  },

  boat(mb, p) {
    const stations = [-2.1, -1.5, -0.6, 0.4, 1.3, 1.85, 2.1];
    const beam = [0.62, 0.74, 0.8, 0.76, 0.52, 0.22, 0.02];
    const keel = [0.1, 0.02, 0, 0.02, 0.1, 0.22, 0.44];
    const sheer = [0.62, 0.56, 0.54, 0.56, 0.62, 0.7, 0.76];
    const section = (i, s) => [[s * beam[i], sheer[i], stations[i]], [s * beam[i] * 0.82, keel[i] + 0.14, stations[i]], [0, keel[i], stations[i]]];
    const side = (s, a, b, c, d) => (s > 0 ? mb.quad(b, a, d, c) : mb.quad(a, b, c, d));
    const inset = (q, lift) => [q[0] * 0.92, q[1] + lift, q[2]];
    for (let i = 0; i < stations.length - 1; i++) {
      for (const s of [-1, 1]) {
        const a = section(i, s), b = section(i + 1, s);
        mb.flat(p.color, 0.4);
        side(s, a[1], b[1], b[0], a[0]);
        mb.flat(0xe9e4d8, 0.5);
        side(s, a[2], b[2], b[1], a[1]);
        mb.flat(0xcfc4ab, 0.75);
        side(-s, inset(a[1], 0.03), inset(b[1], 0.03), inset(b[0], 0), inset(a[0], 0));
        side(-s, inset(a[2], 0.07), inset(b[2], 0.07), inset(b[1], 0.03), inset(a[1], 0.03));
        wood(mb, 1.1);
        mb.tube([a[0], b[0]], [0.04], 5);
      }
    }
    // transom
    const r = section(0, 1), l = section(0, -1);
    mb.flat(p.color, 0.4);
    mb.tri(r[0], r[1], r[2]);
    mb.tri(r[0], r[2], l[1]);
    mb.tri(r[0], l[1], l[0]);
    mb.tri(r[0], r[2], r[1]);
    mb.tri(r[0], l[1], r[2]);
    mb.tri(r[0], l[0], l[1]);
    wood(mb, 1.1);
    for (const z of [-0.9, 0.5]) mb.box(-0.72, 0.36, z - 0.12, 0.72, 0.41, z + 0.12);
    if (p.afloat) {
      iron(mb);
      mb.box(-0.14, 0.45, -2.36, 0.14, 0.85, -2.1);
      mb.tube([[0, 0.5, -2.25], [0, -0.15, -2.3]], [0.04], 6);
    } else {
      wood(mb, 0.75);
      for (const z of [-1.1, 0.9]) mb.box(-0.55, -0.25, z, 0.55, 0.1, z + 0.18);
    }
  },

  lifeguard(mb) {
    wood(mb, 1.15);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.tube([[sx * 0.85, -0.25, sz * 0.85], [sx * 0.55, 1.9, sz * 0.55]], [0.055], 6);
    for (const sz of [-1, 1]) mb.tube([[-0.78, 0.35, sz * 0.78], [0.6, 1.6, sz * 0.6]], [0.03], 5);
    mb.box(-0.7, 1.9, -0.7, 0.7, 1.98, 0.7);
    for (let i = 1; i < 7; i++) {
      const y = i * 0.27, z = 1.0 - (y / 1.9) * 0.3;
      mb.box(-0.28, y, z - 0.03, 0.28, y + 0.04, z + 0.05);
    }
    for (const x of [-0.3, 0.3]) mb.tube([[x, -0.15, 1.04], [x, 1.95, 0.72]], [0.028], 5);
    mb.box(-0.3, 2.32, -0.35, 0.3, 2.37, 0.15);
    mb.box(-0.3, 2.37, -0.4, 0.3, 2.9, -0.34);
    for (const x of [-0.3, 0.25]) for (const z of [-0.33, 0.08]) mb.box(x, 1.98, z, x + 0.05, 2.32, z + 0.05);
    mb.flat(0xc93a2b, 0.7);
    for (const x of [-0.66, 0.62]) mb.box(x, 1.98, -0.66, x + 0.04, 3.14, -0.62);
    sheet(mb, [-0.85, 3.02, 0.4], [0.85, 3.02, 0.4], [0.85, 3.18, -0.85], [-0.85, 3.18, -0.85]);
    wood(mb);
    mb.tube([[0.66, 1.98, 0.62], [0.66, 3.75, 0.62]], [0.025], 5);
    mb.flat(0xf2c230, 0.7);
    sheet(mb, [0.66, 3.3, 0.62], [1.2, 3.34, 0.62], [1.2, 3.68, 0.62], [0.66, 3.72, 0.62]);
  },

  buoy(mb, p) {
    mb.flat(p.color, 0.4);
    mb.lathe(0, 0, [[0.05, -0.3], [0.3, -0.12], [0.36, 0.1], [0.3, 0.32], [0.12, 0.46], [0.02, 0.5]], 10);
    mb.flat(0xf4f1ea, 0.4);
    mb.lathe(0, 0, [[0.364, 0.06], [0.362, 0.16]], 10);
    iron(mb);
    mb.tube([[0, 0.48, 0], [0, 0.85, 0]], [0.02], 5);
    mb.box(-0.05, 0.85, -0.05, 0.05, 0.93, 0.05);
  },

  obelisk(mb) {
    mb.paint(L.stone, tone(0xffffff, 1.05), 1);
    mb.box(-0.36, -0.25, -0.36, 0.36, 0.45, 0.36, 'y');
    frustum(mb, 0.45, 2.75, 0.24, 0.17);
    mb.paint(L.concrete, 0xd9cfb8, 0.9);
    mb.box(-0.24, 2.75, -0.24, 0.24, 2.86, 0.24);
    lampGlass(mb, 5);
    mb.box(-0.12, 2.86, -0.12, 0.12, 3.18, 0.12, 'Yy');
    iron(mb);
    for (const x of [-0.13, 0.11]) for (const z of [-0.13, 0.11]) mb.box(x, 2.86, z, x + 0.02, 3.18, z + 0.02);
    mb.tri([-0.19, 3.18, 0.19], [0.19, 3.18, 0.19], [0, 3.45, 0]);
    mb.tri([0.19, 3.18, 0.19], [0.19, 3.18, -0.19], [0, 3.45, 0]);
    mb.tri([0.19, 3.18, -0.19], [-0.19, 3.18, -0.19], [0, 3.45, 0]);
    mb.tri([-0.19, 3.18, -0.19], [-0.19, 3.18, 0.19], [0, 3.45, 0]);
  },

  pole(mb) {
    mb.paint(L.bark, tone(0xffffff, 0.75), 1);
    mb.tube([[0, -0.3, 0], [0, 8.4, 0]], [0.15, 0.1], 7, { capEnd: true });
    mb.paint(L.planksH, tone(0x8a6a4a, 1), 0.9);
    mb.box(-0.75, 7.9, -0.05, 0.75, 8.0, 0.05);
    mb.flat(0xdde6e2, 0.2, 0.2);
    for (const x of [-0.66, -0.22, 0.22, 0.66]) mb.cylinder(x, 8.0, 0, 0.035, 0.025, 0.1, 6);
  },

  shrine(mb) {
    mb.paint(L.stone, tone(0xffffff, 1), 1);
    mb.box(-0.32, -0.25, -0.28, 0.32, 0.15, 0.28, 'y');
    mb.box(-0.22, 0.15, -0.2, 0.22, 1.15, 0.2, 'y');
    mb.paint(L.whitePlaster, tone(0xf1ead8, 0.85), 1);
    mb.box(-0.34, 1.15, -0.26, 0.34, 1.24, 0.26, 'y');
    mb.box(-0.34, 1.24, -0.26, 0.34, 1.78, -0.18, 'y');
    mb.box(-0.34, 1.24, -0.18, -0.26, 1.78, 0.24, 'y');
    mb.box(0.26, 1.24, -0.18, 0.34, 1.78, 0.24, 'y');
    mb.box(-0.34, 1.7, -0.18, 0.34, 1.78, 0.24);
    mb.flat(0x2a4c7a, 0.3);
    mb.box(-0.2, 1.3, -0.18, 0.2, 1.66, -0.17, 'z');
    lampGlass(mb, 4);
    mb.box(-0.035, 1.24, 0.02, 0.035, 1.37, 0.09);
    mb.paint(L.clayTiles, [0.95, 0.9, 0.86], 0.95);
    mb.quad([-0.42, 1.76, 0.36], [0.42, 1.76, 0.36], [0.42, 2.02, 0], [-0.42, 2.02, 0]);
    mb.quad([0.42, 1.76, -0.36], [-0.42, 1.76, -0.36], [-0.42, 2.02, 0], [0.42, 2.02, 0]);
    mb.paint(L.whitePlaster, tone(0xf1ead8, 0.85), 1);
    mb.tri([0.34, 1.78, 0.26], [0.34, 1.78, -0.26], [0.34, 1.98, 0]);
    mb.tri([-0.34, 1.78, -0.26], [-0.34, 1.78, 0.26], [-0.34, 1.98, 0]);
    iron(mb);
    mb.box(-0.018, 2.0, -0.018, 0.018, 2.28, 0.018);
    mb.box(-0.08, 2.15, -0.018, 0.08, 2.19, 0.018);
  },

  hayBale(mb) {
    mb.paint(L.palmBark, tone(0xd9b45a, 2.2), 1);
    mb.tube([[-0.55, 0.5, 0], [0.55, 0.5, 0]], [0.52], 12);
    mb.flat(0xc9a14e, 0.95);
    discX(mb, -0.55, 0.5, 0, 0.52, -1, 12);
    discX(mb, 0.55, 0.5, 0, 0.52, 1, 12);
  },

  picnic(mb) {
    wood(mb);
    for (let i = 0; i < 4; i++) mb.box(-0.85, 0.74, -0.4 + i * 0.2, 0.85, 0.78, -0.22 + i * 0.2);
    for (const z of [-0.68, 0.68]) mb.box(-0.85, 0.44, z - 0.13, 0.85, 0.48, z + 0.13);
    mb.paint(L.bark, tone(0xffffff, 0.8), 1);
    for (const x of [-0.62, 0.62]) {
      mb.tube([[x, -0.05, -0.75], [x, 0.76, -0.25]], [0.045], 5);
      mb.tube([[x, -0.05, 0.75], [x, 0.76, 0.25]], [0.045], 5);
      mb.box(x - 0.05, 0.38, -0.75, x + 0.05, 0.44, 0.75);
      mb.box(x - 0.05, 0.68, -0.38, x + 0.05, 0.74, 0.38);
    }
  },

  // roadside delineator: a white post with a dark collar and a reflector
  marker(mb) {
    mb.flat(0xe8e6de, 0.6);
    mb.box(-0.06, -0.12, -0.05, 0.06, 0.86, 0.05, 'y');
    mb.flat(0x1d1f24, 0.5);
    mb.box(-0.064, 0.64, -0.054, 0.064, 0.8, 0.054);
    mb.flat(0xd7301f, 0.35).glow(0xd7301f, 0.5);
    for (const z of [-0.058, 0.054]) mb.box(-0.032, 0.67, z, 0.032, 0.77, z + 0.004);
  },

  milestone(mb, p, rng) {
    mb.paint(L.concrete, 0xe7e1d2, 0.9);
    mb.box(-0.17, -0.15, -0.12, 0.17, 0.52, 0.12, 'y');
    mb.flat(0xb3382a, 0.7);
    mb.box(-0.17, 0.52, -0.12, 0.17, 0.64, 0.12, 'y');
    mb.flat(0x23252a, 0.8);
    mb.text(`KM ${1 + rng.int(0, 2)}`, 0, 0.32, 0.123, 0.12);
  },

  chevron(mb, p) {
    iron(mb);
    for (const x of [-0.35, 0.35]) mb.box(x - 0.03, -0.15, -0.06, x + 0.03, 1.0, -0.025);
    mb.flat(0xf2bd1d, 0.45).glow(0xf2bd1d, 0.35);
    mb.box(-0.5, 0.75, -0.025, 0.5, 1.55, 0);
    mb.flat(0x141416, 0.5);
    const t = p.turn > 0 ? 1 : -1;
    for (const off of [-0.22, 0.12]) {
      const tip = [t * (off + 0.2), 1.15];
      stroke(mb, [t * off, 1.45], tip, 0.11, 0.004);
      stroke(mb, [t * off, 0.85], tip, 0.11, 0.005);
    }
  },

  warnSign(mb, p) {
    iron(mb);
    mb.tube([[0, -0.15, -0.04], [0, 1.6, -0.04]], [0.035], 6);
    mb.flat(0x8d9096, 0.5, 0.6);
    mb.tri([0.5, 1.35, -0.004], [-0.5, 1.35, -0.004], [0, 2.22, -0.004]);
    mb.flat(0xc8322a, 0.5).glow(0xc8322a, 0.25);
    mb.tri([-0.5, 1.35, 0], [0.5, 1.35, 0], [0, 2.22, 0]);
    mb.flat(0xf4eedc, 0.5).glow(0xf4eedc, 0.25);
    mb.tri([-0.36, 1.43, 0.003], [0.36, 1.43, 0.003], [0, 2.06, 0.003]);
    mb.flat(0x141416, 0.5);
    const t = p.turn > 0 ? 1 : -1;
    stroke(mb, [-0.06 * t, 1.5], [-0.06 * t, 1.68], 0.07, 0.006);
    stroke(mb, [-0.06 * t, 1.68], [0.07 * t, 1.8], 0.07, 0.007);
    stroke(mb, [0.0, 1.82], [0.09 * t, 1.81], 0.05, 0.008);
    stroke(mb, [0.085 * t, 1.83], [0.08 * t, 1.72], 0.05, 0.009);
  },

  brakeBoard(mb, p) {
    iron(mb);
    mb.box(-0.03, -0.15, -0.06, 0.03, 1.0, -0.02);
    mb.flat(0xf2efe6, 0.45).glow(0xf2efe6, 0.2);
    mb.box(-0.4, 0.7, -0.02, 0.4, 1.45, 0.01);
    mb.flat(0xc8322a, 0.5);
    mb.box(-0.4, 0.7, 0.01, 0.4, 0.82, 0.014, 'z');
    mb.flat(0x15161a, 0.5);
    mb.text(p.label, 0, 1.15, 0.016, 0.36, { maxWidth: 0.7, weight: 0.2 });
  },

  placeSign(mb, p) {
    iron(mb);
    for (const x of [-1.0, 1.0]) mb.tube([[x, -0.2, -0.05], [x, 1.7, -0.05]], [0.045], 6);
    mb.flat(0xf3efe4, 0.5);
    mb.box(-1.35, 1.35, -0.04, 1.35, 2.15, 0);
    mb.flat(0x1c4a7a, 0.5);
    mb.box(-1.29, 1.41, 0, 1.29, 2.09, 0.006, 'z');
    mb.flat(0xf7f3e8, 0.5).glow(0xf7f3e8, 0.35);
    mb.text(p.label, 0, 1.75, 0.009, 0.3, { maxWidth: 2.3 });
  },

  planter(mb) {
    mb.paint(L.stone, tone(0xffffff, 1.05), 1);
    mb.box(-0.42, -0.1, -0.3, 0.42, 0.47, 0.3, 'yY');
    mb.paint(L.concrete, 0xd6ccb6, 0.9);
    mb.box(-0.47, 0.46, 0.24, 0.47, 0.56, 0.35);
    mb.box(-0.47, 0.46, -0.35, 0.47, 0.56, -0.24);
    mb.box(-0.47, 0.46, -0.24, -0.36, 0.56, 0.24);
    mb.box(0.36, 0.46, -0.24, 0.47, 0.56, 0.24);
    mb.flat(0x3b2b1d, 1);
    mb.quad([-0.38, 0.5, 0.26], [0.38, 0.5, 0.26], [0.38, 0.5, -0.26], [-0.38, 0.5, -0.26]);
  },

  fountain(mb) {
    mb.paint(L.stone, tone(0xffffff, 1.08), 1);
    mb.lathe(0, 0, [[1.62, -0.15], [1.68, 0.12], [1.66, 0.52], [1.78, 0.55], [1.76, 0.66], [1.52, 0.66], [1.48, 0.2], [0.2, 0.2]], 8);
    mb.paint(-1, [0.05, 0.15, 0.18], 0.04, 0.85, KIND.GLASS);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2;
      mb.tri([0, 0.52, 0], [Math.cos(a) * 1.5, 0.52, -Math.sin(a) * 1.5], [Math.cos(b) * 1.5, 0.52, -Math.sin(b) * 1.5]);
    }
    mb.paint(L.concrete, 0xded5c0, 0.9);
    mb.lathe(0, 0, [[0.42, 0.2], [0.3, 0.5], [0.18, 0.8], [0.16, 1.25], [0.28, 1.3], [0.7, 1.42], [0.72, 1.5], [0.62, 1.5], [0.1, 1.42]], 12);
    mb.lathe(0, 0, [[0.1, 1.42], [0.09, 1.75], [0.18, 1.82], [0.2, 1.9], [0.08, 1.98], [0.01, 2.1]], 10);
    mb.flat(0xd7ecf4, 0.08, 0.2);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, c = Math.cos(a), s = -Math.sin(a);
      mb.tube([[c * 0.68, 1.47, s * 0.68], [c * 0.9, 1.36, s * 0.9], [c * 1.02, 1.05, s * 1.02], [c * 1.1, 0.53, s * 1.1]], [0.018, 0.015, 0.012, 0.022], 5);
    }
  },

  telescope(mb) {
    iron(mb);
    mb.lathe(0, 0, [[0.2, 0], [0.17, 0.08], [0.05, 0.16], [0.04, 1.15], [0.08, 1.22]], 8);
    mb.flat(0x8a6a2e, 0.35, 0.85);
    mb.tube([[0, 1.3, -0.28], [0, 1.36, 0.05], [0, 1.42, 0.36]], [0.05, 0.065, 0.085], 10, { capEnd: true });
    iron(mb);
    mb.tube([[0, 1.275, -0.38], [0, 1.3, -0.28]], [0.03], 8);
  },

  infoSign(mb) {
    iron(mb);
    for (const x of [-0.42, 0.38]) mb.box(x, -0.05, -0.04, x + 0.04, 1.08, 0.0);
    mb.at(0, 1.15, 0);
    mb.push(new THREE.Matrix4().makeRotationX(-0.65));
    mb.flat(0x1e3a52, 0.5);
    mb.box(-0.56, -0.26, -0.03, 0.56, 0.26, 0);
    mb.flat(0xf2ead2, 0.6);
    mb.text('MIRADOURO', 0, 0.13, 0.004, 0.11, { maxWidth: 0.95 });
    for (let i = 0; i < 3; i++) mb.box(-0.45, -0.04 - i * 0.07, 0, 0.45 - i * 0.12, -0.015 - i * 0.07, 0.003, 'z');
    mb.pop();
    mb.pop();
  }
};

export function buildProp(mb, p) {
  const fn = PROPS[p.type];
  if (!fn) throw new Error(`no mesh for prop ${p.type}`);
  mb.at(p.x, p.y, p.z, p.rot || 0);
  fn(mb, p, createRng(`prop-${p.type}-${Math.round(p.x * 10)}-${Math.round(p.z * 10)}`));
  mb.ground(null);
  mb.pop();
}

export const PROP_TYPES = Object.keys(PROPS);

/** Garden and dry-stone walls, stepping with the ground under them. */
export function buildWall(mb, w, ground) {
  const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1];
  const length = Math.hypot(dx, dz);
  const n = Math.max(1, Math.ceil(length / 1.2));
  const rot = Math.atan2(-dz, dx);
  const rng = createRng(`wall-${w.a[0].toFixed(1)}-${w.a[1].toFixed(1)}`);
  const at = (t) => ground(w.a[0] + dx * t, w.a[1] + dz * t);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = w.a[0] + dx * t, z = w.a[1] + dz * t;
    const half = length / n / 2 + 0.015;
    const base = Math.min(at(i / n), at(t), at((i + 1) / n));
    const rise = Math.max(at(i / n), at(t), at((i + 1) / n)) - base;
    const h = w.h + rise + (w.dry ? rng.range(-0.07, 0.07) : 0);
    mb.at(x, base - 0.15, z, rot);
    mb.paint(w.dry ? L.rustic : L.stone, tone(0xffffff, rng.range(0.9, 1.06)), 1);
    mb.box(-half, 0, -0.15, half, h + 0.15, 0.15, 'y');
    if (!w.dry) {
      mb.paint(L.concrete, 0xd6ccb5, 0.9);
      mb.box(-half, h + 0.15, -0.19, half, h + 0.23, 0.19, 'y');
    } else if (rng.chance(0.7)) {
      mb.paint(L.rustic, tone(0xffffff, 1.08), 1);
      mb.box(-rng.range(0.12, half), h + 0.15, -0.12, rng.range(0.12, half), h + 0.25, 0.12, 'y');
    }
    mb.pop();
  }
}

function bulb(mb, x, y, z, r) {
  const p = [[x + r, y, z], [x, y, z - r], [x - r, y, z], [x, y, z + r]];
  for (let i = 0; i < 4; i++) {
    mb.tri(p[i], p[(i + 1) % 4], [x, y + r * 1.3, z]);
    mb.tri(p[(i + 1) % 4], p[i], [x, y - r * 1.3, z]);
  }
}

/** Telegraph wires and strings of festoon bulbs. */
export function buildString(mb, line) {
  const { a, b, sag } = line;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const n = Math.max(6, Math.ceil(length / 2.5));
  mb.flat(0x1d1e20, 0.6);
  mb.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), [line.wire ? 0.016 : 0.012], 4);
  if (line.wire) return;
  const bulbs = Math.floor(length / 0.65);
  for (let i = 1; i < bulbs; i++) {
    const [x, y, z] = at(i / bulbs);
    mb.paint(-1, 0xffe3b0, 0.3, 0, KIND.LAMP).glow(0xffb25c, 6);
    bulb(mb, x, y - 0.07, z, 0.045);
  }
}

export function buildReflector(mb, r) {
  mb.at(r.x, r.y, r.z, -r.heading);
  mb.flat(0x3a3d42, 0.6, 0.4);
  mb.box(-0.02, -0.06, -0.045, 0.02, 0.06, 0.045);
  mb.flat(r.color, 0.15, 0.4).glow(r.color, 1.6);
  mb.box(-0.024, -0.04, -0.03, 0.024, 0.04, 0.03, 'yY');
  mb.pop();
}

/** Advertising cloth tied to the road face of the seawall. */
export function buildBanner(mb, world, banner) {
  const { track, layout } = world;
  const point = (s) => {
    const f = track.at(track.wrapS(s));
    const dist = layout.barrier(s, banner.side);
    const d = banner.side * dist;
    return {
      x: f.x + f.rx * d, z: f.z + f.rz * d,
      y: world.roadHeight(track.wrapS(s), banner.side * Math.min(dist, f.halfW + VERGE)),
      nx: -f.rx * banner.side, nz: -f.rz * banner.side
    };
  };
  const a = point(banner.s - banner.length / 2), m = point(banner.s), b = point(banner.s + banner.length / 2);
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  const bulge = Math.max(0, (m.x - cx) * m.nx + (m.z - cz) * m.nz);
  const half = banner.length / 2;
  const c = rgb(banner.color);
  const dark = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 < 0.3;
  mb.at(cx + m.nx * (bulge - 0.002), (a.y + b.y) / 2, cz + m.nz * (bulge - 0.002), Math.atan2(m.nx, m.nz));
  mb.flat(banner.color, 0.7);
  mb.box(-half, 0.07, -0.01, half, 0.47, 0.004, 'y');
  mb.flat(dark ? 0xf4efe2 : 0x14263f, 0.6).glow(dark ? 0xf4efe2 : 0x14263f, 0.2);
  mb.text(banner.text, 0, 0.27, 0.0065, 0.23, { maxWidth: banner.length - 0.6 });
  for (const y of [0.09, 0.44]) mb.box(-half + 0.08, y, 0.004, half - 0.08, y + 0.012, 0.0058, 'z');
  mb.pop();
}
