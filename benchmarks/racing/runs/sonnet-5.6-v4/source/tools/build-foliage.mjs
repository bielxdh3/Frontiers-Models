// Composes the foliage cluster atlas (colour + alpha, and matching normals)
// from single-leaf and grass-blade scans (ambientCG, CC0). Leaves are cut out
// by their opacity mask, then placed on twigs with their normals rotated too.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { createRng } from '../src/core/rng.js';
import { ATLAS_GRID, CELLS } from '../src/render/foliage-layout.js';

const ACG = 'assets/_acg';
const OUT = 'assets/foliage';
const CELL = 512;

async function raw(path, channels) {
  const image = sharp(path);
  const { data, info } = await (channels === 1 ? image.extractChannel(0) : image.removeAlpha()).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, c: info.channels };
}

/** Individual leaves / blades of one scan, each oriented stem -> tip. */
async function sprites(id, tip, minArea = 600) {
  const base = `${ACG}/${id}/${id}_1K-PNG_`;
  const [color, normal, alpha] = await Promise.all([raw(`${base}Color.png`, 3), raw(`${base}NormalGL.png`, 3), raw(`${base}Opacity.png`, 1)]);
  const { w, h } = alpha;
  const label = new Int32Array(w * h).fill(-1);
  const out = [];
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (label[start] >= 0 || alpha.data[start] < 90) continue;
    const pixels = [];
    stack.push(start);
    label[start] = out.length;
    while (stack.length) {
      const i = stack.pop();
      pixels.push(i);
      const x = i % w, y = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (label[j] < 0 && alpha.data[j] >= 90) { label[j] = out.length; stack.push(j); }
      }
    }
    if (pixels.length < minArea) continue;
    let cx = 0, cy = 0;
    for (const i of pixels) { cx += i % w; cy += (i / w) | 0; }
    cx /= pixels.length; cy /= pixels.length;
    let xx = 0, yy = 0, xy = 0;
    for (const i of pixels) {
      const x = (i % w) - cx, y = ((i / w) | 0) - cy;
      xx += x * x; yy += y * y; xy += x * y;
    }
    const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
    let ax = Math.cos(angle), ay = Math.sin(angle);
    if (ax * tip[0] + ay * tip[1] < 0) { ax = -ax; ay = -ay; }
    let tmin = Infinity, tmax = -Infinity, x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (const i of pixels) {
      const x = i % w, y = (i / w) | 0;
      const t = (x - cx) * ax + (y - cy) * ay;
      tmin = Math.min(tmin, t); tmax = Math.max(tmax, t);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    const pad = 2;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const sw = x1 - x0 + 1, sh = y1 - y0 + 1;
    const rgb = new Float32Array(sw * sh * 3), a = new Float32Array(sw * sh), n = new Float32Array(sw * sh * 2);
    const mine = label[pixels[0]];
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const src = (y + y0) * w + (x + x0), dst = y * sw + x;
        const own = label[src] === mine || label[src] < 0;
        a[dst] = own ? alpha.data[src] / 255 : 0;
        for (let k = 0; k < 3; k++) rgb[dst * 3 + k] = color.data[src * color.c + k] / 255;
        n[dst * 2] = normal.data[src * normal.c] / 127.5 - 1;
        n[dst * 2 + 1] = normal.data[src * normal.c + 1] / 127.5 - 1;
      }
    }
    out.push({ w: sw, h: sh, rgb, a, n, stem: [cx + ax * tmin - x0, cy + ay * tmin - y0], axis: Math.atan2(ay, ax), length: tmax - tmin, area: pixels.length });
  }
  out.sort((p, q) => q.area - p.area);
  console.log(`${id}: ${out.length} sprites`);
  return out;
}

class Cell {
  constructor() {
    this.rgb = new Float32Array(CELL * CELL * 3);
    this.a = new Float32Array(CELL * CELL);
    this.n = new Float32Array(CELL * CELL * 2);
  }

  /** Stamp a sprite with its stem at (x, y), pointing at `angle` (y down). */
  stamp(sprite, x, y, angle, length, { width = 1, tint = [1, 1, 1], recolor = null, tilt = 0, tiltY = 0 } = {}) {
    const s = length / sprite.length;
    const phi = angle - sprite.axis;
    const cos = Math.cos(phi), sin = Math.sin(phi);
    // sprite-space axis and perpendicular, to apply `width` across the leaf only
    const ux = Math.cos(sprite.axis), uy = Math.sin(sprite.axis);
    const map = (sx, sy) => {
      const dx = sx - sprite.stem[0], dy = sy - sprite.stem[1];
      const along = dx * ux + dy * uy, across = -dx * uy + dy * ux;
      const lx = along * ux - across * width * uy, ly = along * uy + across * width * ux;
      return [x + (lx * cos - ly * sin) * s, y + (lx * sin + ly * cos) * s];
    };
    const corners = [map(0, 0), map(sprite.w, 0), map(0, sprite.h), map(sprite.w, sprite.h)];
    const bx0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0]))));
    const by0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))));
    const bx1 = Math.min(CELL - 1, Math.ceil(Math.max(...corners.map((c) => c[0]))));
    const by1 = Math.min(CELL - 1, Math.ceil(Math.max(...corners.map((c) => c[1]))));
    for (let py = by0; py <= by1; py++) {
      for (let px = bx0; px <= bx1; px++) {
        // inverse transform back into the sprite
        const rx = (px - x) / s, ry = (py - y) / s;
        const lx = rx * cos + ry * sin, ly = -rx * sin + ry * cos;
        const along = lx * ux + ly * uy, across = (-lx * uy + ly * ux) / width;
        const sx = sprite.stem[0] + along * ux - across * uy;
        const sy = sprite.stem[1] + along * uy + across * ux;
        if (sx < 0 || sy < 0 || sx >= sprite.w - 1 || sy >= sprite.h - 1) continue;
        const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy;
        const i00 = iy * sprite.w + ix, i10 = i00 + 1, i01 = i00 + sprite.w, i11 = i01 + 1;
        const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        const alpha = sprite.a[i00] * w00 + sprite.a[i10] * w10 + sprite.a[i01] * w01 + sprite.a[i11] * w11;
        if (alpha < 0.02) continue;
        const sample = (arr, stride, k) => arr[i00 * stride + k] * w00 + arr[i10 * stride + k] * w10 + arr[i01 * stride + k] * w01 + arr[i11 * stride + k] * w11;
        const d = py * CELL + px;
        const keep = 1 - alpha;
        let r = sample(sprite.rgb, 3, 0), g = sample(sprite.rgb, 3, 1), b = sample(sprite.rgb, 3, 2);
        if (recolor) {
          const lum = (r * 0.3 + g * 0.55 + b * 0.15) * 1.9;
          r = recolor[0] * lum; g = recolor[1] * lum; b = recolor[2] * lum;
        }
        const color = [r * tint[0], g * tint[1], b * tint[2]];
        const outA = alpha + this.a[d] * keep;
        for (let k = 0; k < 3; k++) this.rgb[d * 3 + k] = (color[k] * alpha + this.rgb[d * 3 + k] * this.a[d] * keep) / outA;
        // rotate the tangent-space normal with the leaf (normal maps are y-up)
        const nx = sample(sprite.n, 2, 0), ny = sample(sprite.n, 2, 1);
        const c = Math.cos(-phi), sn = Math.sin(-phi);
        const rnx = nx * c - ny * sn + tilt, rny = nx * sn + ny * c + tiltY;
        this.n[d * 2] = rnx * alpha + this.n[d * 2] * keep;
        this.n[d * 2 + 1] = rny * alpha + this.n[d * 2 + 1] * keep;
        this.a[d] = outA;
      }
    }
  }

  /** A woody twig: tapered anti-aliased stroke along a quadratic curve. */
  twig(x0, y0, cx, cy, x1, y1, r0, r1, color) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, m = 1 - t;
      const x = m * m * x0 + 2 * m * t * cx + t * t * x1, y = m * m * y0 + 2 * m * t * cy + t * t * y1;
      const r = r0 + (r1 - r0) * t;
      for (let py = Math.floor(y - r - 1); py <= y + r + 1; py++) {
        for (let px = Math.floor(x - r - 1); px <= x + r + 1; px++) {
          if (px < 0 || py < 0 || px >= CELL || py >= CELL) continue;
          const d = Math.hypot(px - x, py - y);
          const alpha = Math.max(0, Math.min(1, r - d + 0.5));
          if (alpha <= 0) continue;
          const i2 = py * CELL + px, shade = 0.85 + 0.3 * ((px - x) / (r + 1));
          for (let k = 0; k < 3; k++) this.rgb[i2 * 3 + k] = color[k] * shade * alpha + this.rgb[i2 * 3 + k] * (1 - alpha);
          this.a[i2] = Math.max(this.a[i2], alpha);
          this.n[i2 * 2] = ((px - x) / (r + 1)) * 0.6 * alpha + this.n[i2 * 2] * (1 - alpha);
          this.n[i2 * 2 + 1] *= 1 - alpha;
        }
      }
    }
  }

  /** Bleed leaf colour into the transparent surround so mipmaps stay clean. */
  dilate() {
    const known = new Uint8Array(CELL * CELL);
    let mean = [0, 0, 0], count = 0;
    for (let i = 0; i < CELL * CELL; i++) {
      if (this.a[i] > 0.3) {
        known[i] = 1;
        for (let k = 0; k < 3; k++) mean[k] += this.rgb[i * 3 + k];
        count++;
      }
    }
    mean = mean.map((v) => v / Math.max(1, count));
    for (let pass = 0; pass < 24; pass++) {
      const next = [];
      for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
          const i = y * CELL + x;
          if (known[i]) continue;
          let r = 0, g = 0, b = 0, n = 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= CELL || yy >= CELL) continue;
            const j = yy * CELL + xx;
            if (!known[j]) continue;
            r += this.rgb[j * 3]; g += this.rgb[j * 3 + 1]; b += this.rgb[j * 3 + 2]; n++;
          }
          if (n) next.push([i, r / n, g / n, b / n]);
        }
      }
      if (!next.length) break;
      for (const [i, r, g, b] of next) { this.rgb.set([r, g, b], i * 3); known[i] = 1; }
    }
    for (let i = 0; i < CELL * CELL; i++) if (!known[i]) this.rgb.set(mean, i * 3);
  }
}

const rng = createRng('foliage');
const vary = (base, amount) => base.map((c) => c * rng.range(1 - amount, 1 + amount));
const D = Math.PI / 180;

/** Twigs fanning from a point, leaves alternating along each. */
function leafyTwigs(cell, leaves, { twigs, from, spread, up = -90, reach, leaf, per, color, recolor, width = 1, wood = [0.3, 0.22, 0.14] }) {
  for (let t = 0; t < twigs; t++) {
    const a = (up + rng.range(-spread, spread)) * D;
    const len = rng.range(...reach);
    const x0 = from[0] + rng.range(-20, 20), y0 = from[1] + rng.range(-20, 10);
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
    const cx = (x0 + x1) / 2 + rng.range(-40, 40), cy = (y0 + y1) / 2 + rng.range(-30, 30);
    cell.twig(x0, y0, cx, cy, x1, y1, 5, 1.5, wood);
    for (let i = 0; i < per; i++) {
      const u = (i + 0.6) / per, m = 1 - u;
      const x = m * m * x0 + 2 * m * u * cx + u * u * x1, y = m * m * y0 + 2 * m * u * cy + u * u * y1;
      const side = i % 2 === 0 ? 1 : -1;
      const la = a + side * rng.range(30, 75) * D + rng.range(-12, 12) * D;
      const shade = 0.72 + 0.34 * ((t + i / per) / twigs);
      cell.stamp(rng.pick(leaves), x, y, la, rng.range(...leaf), {
        width, recolor: recolor && vary(recolor(), 0.12),
        tint: recolor ? [shade, shade, shade] : vary(color, 0.14).map((c) => c * shade),
        tilt: rng.range(-0.35, 0.35), tiltY: rng.range(-0.25, 0.35)
      });
    }
    cell.stamp(rng.pick(leaves), x1, y1, a + rng.range(-15, 15) * D, rng.range(...leaf), {
      width, recolor: recolor && recolor(), tint: recolor ? [1, 1, 1] : color
    });
  }
}

function flowers(cell, petal, { count, at, radius, size, color }) {
  for (let f = 0; f < count; f++) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng()) * radius;
    const x = at[0] + Math.cos(a) * r, y = at[1] + Math.sin(a) * r * 0.85;
    const turn = rng.range(0, Math.PI * 2);
    const hue = vary(color, 0.1);
    for (let p = 0; p < 5; p++) {
      cell.stamp(petal, x, y, turn + (p / 5) * Math.PI * 2, rng.range(...size), { width: 1.5, recolor: hue, tilt: rng.range(-0.2, 0.2) });
    }
    cell.stamp(petal, x, y, turn, size[0] * 0.35, { width: 2, recolor: [0.95, 0.85, 0.35] });
  }
}

const needles = await sprites('PineNeedles001', [1, 0], 200);
const spray = await sprites('LeafSet019', [-1, 0], 1500);
const narrow = await sprites('LeafSet013', [-0.4, -1], 400);
const sprig = await sprites('LeafSet002', [0, -1], 400);
const oval = await sprites('LeafSet022', [0, -1], 1500);
const beech = await sprites('LeafSet024', [0, -1], 1500);
const ivy = await sprites('LeafSet017', [0, -1], 1500);
const bladeA = await sprites('Foliage001', [0.5, -1], 500);
const bladeB = await sprites('Foliage006', [0, -1], 400);
// only whole stalks: small fragments would be magnified into blurry blobs
const seeds = [...await sprites('Foliage002', [-0.4, -1], 300), ...await sprites('Foliage003', [-0.6, -1], 300)].filter((s) => s.length > 400);

const cells = {};
const make = (name, fn) => { const c = new Cell(); fn(c); cells[name] = c; };

for (const [name, spread, count] of [['pineA', 180, 300], ['pineB', 130, 260]]) {
  make(name, (c) => {
    c.twig(256, 470, 262, 360, 256, 250, 9, 4, [0.27, 0.19, 0.12]);
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const a = (-90 + rng.range(-spread, spread)) * D;
      const r = Math.sqrt(rng()) * 90;
      const x = 256 + Math.cos(rng.range(0, 6.28)) * r, y = 256 + Math.sin(rng.range(0, 6.28)) * r * 0.75;
      const tone = 0.5 + 0.55 * u;
      c.stamp(rng.pick(needles), x, y, a, rng.range(110, 185), {
        width: 2.1, recolor: vary([0.26 * tone, 0.4 * tone, 0.17 * tone], 0.16), tilt: rng.range(-0.3, 0.3), tiltY: rng.range(-0.3, 0.3)
      });
    }
  });
}

for (const [name, spread] of [['cypressA', 34], ['cypressB', 52]]) {
  make(name, (c) => {
    c.twig(256, 500, 250, 340, 258, 120, 8, 2, [0.24, 0.17, 0.11]);
    for (let i = 0; i < 46; i++) {
      const u = i / 46;
      const y = 470 - u * 330 + rng.range(-20, 20), x = 256 + rng.range(-34, 34) * (1 - u * 0.6);
      const a = (-90 + rng.range(-spread, spread)) * D;
      const tone = 0.55 + 0.45 * u;
      c.stamp(rng.pick(spray), x, y, a, rng.range(120, 190), { width: 1.15, tint: vary([0.62 * tone, 0.72 * tone, 0.55 * tone], 0.1), tilt: rng.range(-0.3, 0.3) });
    }
  });
}

const silver = () => (rng.chance(0.4) ? [0.56, 0.6, 0.45] : [0.34, 0.42, 0.24]);
make('oliveA', (c) => leafyTwigs(c, narrow, { twigs: 9, from: [256, 360], spread: 130, reach: [120, 215], leaf: [62, 96], per: 15, recolor: silver, width: 0.9, wood: [0.36, 0.3, 0.22] }));
make('oliveB', (c) => {
  leafyTwigs(c, narrow, { twigs: 7, from: [256, 330], spread: 180, reach: [110, 200], leaf: [55, 88], per: 13, recolor: silver, width: 0.85, wood: [0.36, 0.3, 0.22] });
  for (let i = 0; i < 22; i++) c.stamp(rng.pick(sprig), 256 + rng.range(-110, 110), 256 + rng.range(-100, 110), (-90 + rng.range(-80, 80)) * D, rng.range(70, 110), { recolor: vary(silver(), 0.1), tilt: rng.range(-0.3, 0.3) });
});
make('broadA', (c) => leafyTwigs(c, oval, { twigs: 9, from: [256, 420], spread: 75, reach: [150, 300], leaf: [80, 122], per: 10, color: [0.6, 0.72, 0.5], width: 0.85 }));
make('broadB', (c) => leafyTwigs(c, beech, { twigs: 11, from: [256, 300], spread: 180, reach: [90, 190], leaf: [62, 100], per: 9, color: [0.66, 0.74, 0.55] }));
make('ivy', (c) => {
  for (let i = 0; i < 180; i++) {
    const r = Math.sqrt(rng()) * 215, a = rng.range(0, Math.PI * 2);
    const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r;
    const tone = 0.55 + 0.5 * (i / 180);
    c.stamp(rng.pick(ivy), x, y - 20, (90 + rng.range(-60, 60)) * D, rng.range(46, 80), { tint: vary([0.55 * tone, 0.68 * tone, 0.42 * tone], 0.14), tilt: rng.range(-0.3, 0.3), tiltY: rng.range(-0.3, 0.2) });
  }
});
make('oleander', (c) => {
  leafyTwigs(c, narrow, { twigs: 10, from: [256, 420], spread: 70, reach: [160, 300], leaf: [70, 115], per: 9, recolor: () => [0.26, 0.4, 0.2] });
  for (const [x, y] of [[150, 190], [262, 120], [372, 196], [310, 270], [190, 290]]) flowers(c, oval[0], { count: 7, at: [x, y], radius: 38, size: [15, 23], color: [1.0, 0.45, 0.55] });
});
make('bougain', (c) => {
  leafyTwigs(c, beech, { twigs: 8, from: [256, 380], spread: 110, reach: [130, 240], leaf: [46, 66], per: 7, color: [0.5, 0.62, 0.38] });
  for (let i = 0; i < 260; i++) {
    const r = Math.sqrt(rng()) * 190, a = rng.range(0, Math.PI * 2);
    c.stamp(rng.pick(beech), 256 + Math.cos(a) * r, 240 + Math.sin(a) * r * 0.9, rng.range(0, 6.28), rng.range(24, 40), { width: 1.1, recolor: vary([0.86, 0.08, 0.42], 0.18), tilt: rng.range(-0.5, 0.5), tiltY: rng.range(-0.4, 0.4) });
  }
});
make('broom', (c) => {
  for (let i = 0; i < 60; i++) c.stamp(rng.pick(bladeB), 256 + rng.range(-40, 40), 470 + rng.range(-20, 20), (-90 + rng.range(-52, 52)) * D, rng.range(230, 420), { width: 0.55, recolor: vary([0.3, 0.45, 0.2], 0.15) });
  for (let i = 0; i < 240; i++) {
    const r = Math.sqrt(rng()) * 165, a = rng.range(0, Math.PI * 2);
    c.stamp(rng.pick(narrow), 256 + Math.cos(a) * r, 190 + Math.sin(a) * r * 0.75, rng.range(0, 6.28), rng.range(16, 28), { width: 2.2, recolor: vary([1.0, 0.82, 0.1], 0.12) });
  }
});
make('grass', (c) => {
  for (let i = 0; i < 74; i++) {
    const tone = 0.55 + 0.55 * (i / 74);
    c.stamp(rng.pick(i % 3 === 0 ? bladeA : bladeB), 256 + rng.range(-120, 120), 505 + rng.range(-4, 6), (-90 + rng.range(-30, 30)) * D, rng.range(190, 470), { width: 1.25, tint: vary([0.82 * tone, 0.9 * tone, 0.55 * tone], 0.14), tilt: rng.range(-0.3, 0.3) });
  }
});
make('dryGrass', (c) => {
  for (let i = 0; i < 70; i++) {
    const tone = 0.55 + 0.55 * (i / 70);
    c.stamp(rng.pick(bladeB), 256 + rng.range(-110, 110), 505 + rng.range(-4, 6), (-90 + rng.range(-34, 34)) * D, rng.range(170, 380), { width: 0.9, recolor: vary([0.78 * tone, 0.64 * tone, 0.36 * tone], 0.14) });
  }
  for (let i = 0; i < 26; i++) c.stamp(rng.pick(seeds), 256 + rng.range(-90, 90), 505, (-90 + rng.range(-28, 28)) * D, rng.range(330, 480), { width: 1.7, tint: vary([1.05, 0.95, 0.72], 0.08) });
});
make('palm', (c) => {
  // two pinnate fronds, one per half of the cell: a midrib with many thin
  // leaflets that sweep towards the tip
  const leaflets = [...bladeB, ...bladeA].filter((s) => s.length > 300);
  for (const cy of [128, 384]) {
    for (let i = 0; i < 46; i++) {
      const u = 0.04 + (i / 46) * 0.93;
      for (const side of [-1, 1]) {
        const x = 8 + 496 * u + rng.range(-4, 4) + (side > 0 ? 5 : 0);
        const sweep = (62 - 40 * u + rng.range(-6, 6)) * D;
        const full = 52 + 128 * Math.sin(Math.PI * Math.min(0.93, 0.1 + u * 0.86));
        const length = Math.min(full * rng.range(0.85, 1.12), 118 / Math.sin(sweep), 512 - x);
        const shade = 0.7 + 0.35 * rng();
        c.stamp(rng.pick(leaflets), x, cy, side * sweep, length, {
          width: 2.3, recolor: vary([0.3 * shade, 0.45 * shade, 0.15 * shade], 0.1), tilt: rng.range(-0.3, 0.3), tiltY: side * 0.3
        });
      }
    }
    c.twig(6, cy, 256, cy - 3, 500, cy, 6, 1.2, [0.42, 0.45, 0.2]);
  }
});
make('herb', (c) => {
  for (let i = 0; i < 70; i++) {
    const tone = 0.6 + 0.5 * (i / 70);
    c.stamp(rng.pick(sprig), 256 + rng.range(-150, 150), 500 - rng.range(0, 120), (-90 + rng.range(-38, 38)) * D, rng.range(90, 230), { tint: vary([0.55 * tone, 0.68 * tone, 0.45 * tone], 0.12), tilt: rng.range(-0.3, 0.3) });
  }
});

const size = CELL * ATLAS_GRID;
const color = Buffer.alloc(size * size * 4), normal = Buffer.alloc(size * size * 3);
CELLS.forEach((name, index) => {
  const cell = cells[name];
  cell.dilate();
  const ox = (index % ATLAS_GRID) * CELL, oy = Math.floor(index / ATLAS_GRID) * CELL;
  for (let y = 0; y < CELL; y++) {
    for (let x = 0; x < CELL; x++) {
      const i = y * CELL + x, o = (y + oy) * size + x + ox;
      // a transparent margin keeps neighbouring cells from bleeding into cards
      const edge = x < 3 || y < 3 || x > CELL - 4 || y > CELL - 4;
      for (let k = 0; k < 3; k++) color[o * 4 + k] = Math.round(Math.min(1, cell.rgb[i * 3 + k]) * 255);
      color[o * 4 + 3] = edge ? 0 : Math.round(Math.min(1, cell.a[i]) * 255);
      const a = cell.a[i] > 0 ? 1 : 0;
      const nx = a ? cell.n[i * 2] / Math.max(cell.a[i], 0.3) : 0, ny = a ? cell.n[i * 2 + 1] / Math.max(cell.a[i], 0.3) : 0;
      const nz = Math.sqrt(Math.max(0.2, 1 - nx * nx - ny * ny));
      const len = Math.hypot(nx, ny, nz);
      normal[o * 3] = Math.round((nx / len) * 127.5 + 127.5);
      normal[o * 3 + 1] = Math.round((ny / len) * 127.5 + 127.5);
      normal[o * 3 + 2] = Math.round((nz / len) * 127.5 + 127.5);
    }
  }
});

await mkdir(OUT, { recursive: true });
await sharp(color, { raw: { width: size, height: size, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${OUT}/atlas_color.png`);
await sharp(normal, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(`${OUT}/atlas_normal.jpg`);
console.log(`foliage atlas ${size}x${size} written to ${OUT}`);
