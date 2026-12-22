// Turns the downloaded source maps in assets-src/ into the web assets in public/assets/.
// Every derived map (normals, procedural moons, craters, ring profile, star binary)
// is generated here from the public sources listed in ASSET-LICENSES.md.
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(process.cwd(), 'assets-src');
const OUT = join(process.cwd(), 'public', 'assets');
const TEX = join(OUT, 'tex');
mkdirSync(TEX, { recursive: true });
sharp.cache(false);

const only = process.argv[2];
const want = (name) => !only || only === name;

// ---------------------------------------------------------------- image helpers
async function loadRGB(file, w, h) {
  const { data } = await sharp(join(SRC, file), { limitInputPixels: false })
    .removeAlpha()
    .toColourspace('srgb')
    .resize(w, h, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}

async function loadGray(file, w, h) {
  const { data, info } = await sharp(join(SRC, file), { limitInputPixels: false })
    .greyscale()
    .resize(w, h, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels === 1) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = data[i * info.channels];
  return out;
}

async function saveRGB(name, data, w, h, quality = 90, chroma = '4:2:0') {
  await sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width: w, height: h, channels: 3 }, limitInputPixels: false })
    .jpeg({ quality, chromaSubsampling: chroma, mozjpeg: true })
    .toFile(join(TEX, name));
  console.log('wrote', name);
}

async function saveGray(name, data, w, h, quality = 90) {
  await sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), { raw: { width: w, height: h, channels: 1 }, limitInputPixels: false })
    .toColourspace('b-w')
    .jpeg({ quality, mozjpeg: true })
    .toFile(join(TEX, name));
  console.log('wrote', name);
}

// ---------------------------------------------------------------- noise on the sphere
function hash3(x, y, z, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  let r = 0;
  const a = hash3(ix, iy, iz, seed), b = hash3(ix + 1, iy, iz, seed);
  const c = hash3(ix, iy + 1, iz, seed), d = hash3(ix + 1, iy + 1, iz, seed);
  const e = hash3(ix, iy, iz + 1, seed), f = hash3(ix + 1, iy, iz + 1, seed);
  const g = hash3(ix, iy + 1, iz + 1, seed), h = hash3(ix + 1, iy + 1, iz + 1, seed);
  const x1 = a + (b - a) * ux, x2 = c + (d - c) * ux, x3 = e + (f - e) * ux, x4 = g + (h - g) * ux;
  const y1 = x1 + (x2 - x1) * uy, y2 = x3 + (x4 - x3) * uy;
  r = y1 + (y2 - y1) * uz;
  return r * 2 - 1;
}
function fbm(x, y, z, seed, oct, gain = 0.5, lac = 2.03) {
  let a = 1, f = 1, s = 0, n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * vnoise(x * f, y * f, z * f, seed + o * 17);
    n += a;
    a *= gain;
    f *= lac;
  }
  return s / n;
}
// Cellular noise: returns [f1, f2] distances to the nearest feature points.
function worley(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let f1 = 9, f2 = 9;
  for (let dz = -1; dz <= 1; dz++)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const cx = ix + dx, cy = iy + dy, cz = iz + dz;
        const px = cx + hash3(cx, cy, cz, seed);
        const py = cy + hash3(cx, cy, cz, seed + 1);
        const pz = cz + hash3(cx, cy, cz, seed + 2);
        const d = Math.hypot(px - x, py - y, pz - z);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
  return [f1, f2];
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// Precomputed per-row / per-column trigonometry for an equirectangular grid.
function grid(w, h) {
  const cosLon = new Float32Array(w), sinLon = new Float32Array(w), cosLat = new Float32Array(h), sinLat = new Float32Array(h);
  for (let i = 0; i < w; i++) {
    const lon = ((i + 0.5) / w) * 2 * Math.PI - Math.PI;
    cosLon[i] = Math.cos(lon);
    sinLon[i] = Math.sin(lon);
  }
  for (let j = 0; j < h; j++) {
    const lat = Math.PI / 2 - ((j + 0.5) / h) * Math.PI;
    cosLat[j] = Math.cos(lat);
    sinLat[j] = Math.sin(lat);
  }
  return { cosLon, sinLon, cosLat, sinLat };
}
function forEachTexel(w, h, fn) {
  const g = grid(w, h);
  for (let j = 0; j < h; j++) {
    const cl = g.cosLat[j], sl = g.sinLat[j];
    for (let i = 0; i < w; i++) {
      fn(j * w + i, cl * g.cosLon[i], cl * g.sinLon[i], sl, i, j);
    }
  }
}

// ---------------------------------------------------------------- craters
// Adds crater relief (metres) to `height` and ejecta brightness to `bright`.
function stampCraters(w, h, height, bright, opts) {
  const { radius, count, minR, maxR, slope = 2.0, depth = 1, rays = 0, seed = 1 } = opts;
  const rand = rng(seed * 7919 + 13);
  const craters = [];
  for (let k = 0; k < count; k++) {
    // power law N(>r) ~ r^-slope
    const u = rand();
    const r = Math.pow(Math.pow(minR, -slope) * (1 - u) + Math.pow(maxR, -slope) * u, -1 / slope);
    const z = rand() * 2 - 1;
    const phi = rand() * 2 * Math.PI;
    const s = Math.sqrt(1 - z * z);
    craters.push({ x: s * Math.cos(phi), y: s * Math.sin(phi), z, r, young: rand() < 0.04 && r > minR * 2.5, age: rand() });
  }
  craters.sort((a, b) => b.r - a.r);
  const g = grid(w, h);
  for (const c of craters) {
    const ang = c.r / radius; // angular radius
    const reach = c.young && rays > 0 ? ang * 9 : ang * 2.4;
    const lat = Math.asin(c.z), lon = Math.atan2(c.y, c.x);
    const j0 = Math.max(0, Math.floor(((Math.PI / 2 - (lat + reach)) / Math.PI) * h));
    const j1 = Math.min(h - 1, Math.ceil(((Math.PI / 2 - (lat - reach)) / Math.PI) * h));
    const D = 2 * c.r;
    // simple craters are deep bowls, large complex ones shallow with central peaks
    const complex = smooth(15000, 60000, D);
    const floorDepth = depth * lerp(0.16 * D, 0.045 * D, complex) * lerp(1.0, 0.45, c.age);
    const rim = floorDepth * 0.25;
    // local tangent frame for ray pattern
    let tx = -c.y, ty = c.x, tz = 0;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl; ty /= tl;
    const bx = c.y * tz - c.z * ty, by = c.z * tx - c.x * tz, bz = c.x * ty - c.y * tx;
    const rayCount = 8 + Math.floor(rand() * 9);
    const phase = rand() * 6.28;
    for (let j = j0; j <= j1; j++) {
      const cl = g.cosLat[j], sl = g.sinLat[j];
      const span = cl < 1e-3 ? Math.PI : Math.min(Math.PI, reach / cl);
      const i0 = Math.floor(((lon - span + Math.PI) / (2 * Math.PI)) * w);
      const i1 = Math.ceil(((lon + span + Math.PI) / (2 * Math.PI)) * w);
      for (let ii = i0; ii <= i1; ii++) {
        const i = ((ii % w) + w) % w;
        const px = cl * g.cosLon[i], py = cl * g.sinLon[i], pz = sl;
        const dot = Math.min(1, px * c.x + py * c.y + pz * c.z);
        const d = Math.acos(dot);
        if (d > reach) continue;
        const idx = j * w + i;
        const x = d / ang;
        if (height && x < 2.4) {
          const wob = 1 + 0.08 * vnoise(px * 60, py * 60, pz * 60, seed);
          const xx = x * wob;
          let dh = 0;
          if (xx < 1) {
            const bowl = lerp(xx * xx - 1, -1 + smooth(0.55, 1.0, xx), complex);
            dh = floorDepth * bowl;
            if (complex > 0.3) dh += floorDepth * 0.45 * complex * Math.exp(-(xx * xx) / 0.03);
            dh += rim * smooth(0.75, 1.0, xx);
          } else {
            dh = rim * Math.pow(xx, -3) * (1 - smooth(1.6, 2.4, xx));
          }
          height[idx] += dh;
        }
        if (bright && c.young) {
          const ex = px - c.x, ey = py - c.y, ez = pz - c.z;
          const a = Math.atan2(ex * bx + ey * by + ez * bz, ex * tx + ey * ty + ez * tz);
          let v = 0;
          if (x < 1.15) v = 0.5;
          else {
            const streak = Math.pow(Math.max(0, vnoise(Math.cos(a) * rayCount * 0.7 + phase, Math.sin(a) * rayCount * 0.7, x * 0.35, seed + 5)), 2.2);
            v = rays * streak * 1.8 * Math.pow(x, -0.9) + 0.35 * Math.exp(-(x - 1) * 1.4);
          }
          bright[idx] = Math.max(bright[idx], v * (1 - 0.6 * c.age));
        }
      }
    }
  }
}

// Tangent-space normal map from a height field in metres.
function normalsFromHeight(w, h, height, radius, exag) {
  const out = new Uint8Array(w * h * 3);
  const dlat = Math.PI / h, dlon = (2 * Math.PI) / w;
  for (let j = 0; j < h; j++) {
    const lat = Math.PI / 2 - (j + 0.5) * dlat;
    const cl = Math.max(0.02, Math.cos(lat));
    const step = Math.max(1, Math.min(8, Math.round(1 / cl)));
    const jn = Math.max(0, j - 1), js = Math.min(h - 1, j + 1);
    for (let i = 0; i < w; i++) {
      const ie = (i + step) % w, iw = (i - step + w) % w;
      const se = (exag * (height[j * w + ie] - height[j * w + iw])) / (2 * step * radius * cl * dlon);
      const sn = (exag * (height[jn * w + i] - height[js * w + i])) / ((js - jn) * radius * dlat);
      let nx = -se, ny = -sn, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const k = (j * w + i) * 3;
      out[k] = Math.round((nx / l) * 127.5 + 127.5);
      out[k + 1] = Math.round((ny / l) * 127.5 + 127.5);
      out[k + 2] = Math.round((nz / l) * 127.5 + 127.5);
    }
  }
  return out;
}

function addNoiseHeight(w, h, height, amp, freq, oct, seed) {
  forEachTexel(w, h, (idx, x, y, z) => {
    height[idx] += amp * fbm(x * freq, y * freq, z * freq, seed, oct);
  });
}

// Luminance detail of an albedo used as a small height perturbation.
function heightFromAlbedo(w, h, rgb, height, amp) {
  for (let i = 0; i < w * h; i++) {
    const l = (rgb[i * 3] * 0.3 + rgb[i * 3 + 1] * 0.59 + rgb[i * 3 + 2] * 0.11) / 255;
    height[i] += amp * l;
  }
}

// ---------------------------------------------------------------- bodies
async function buildEarth() {
  const W = 8192, H = 4096;
  const day = await loadRGB('earth_day.jpg', W, H);
  await saveRGB('earth_day.jpg', day, W, H, 88);
  // city lights keep their full resolution; only their brightness is used
  const night = await loadGray('earth_night.jpg', W, H);
  await saveGray('earth_night.jpg', night, W, H, 90);
  const clouds = await loadGray('earth_clouds.jpg', 4096, 2048);
  await saveGray('earth_clouds.jpg', clouds, 4096, 2048, 90);
  const spec = await loadGray('earth_specular.tif', 2048, 1024);
  await saveGray('earth_water.jpg', spec, 2048, 1024, 92);
  const nrm = await loadRGB('earth_normal.tif', 4096, 2048);
  await saveRGB('earth_normal.jpg', nrm, 4096, 2048, 94, '4:4:4');
}

async function buildMoon() {
  const W = 4096, H = 2048;
  const color = await loadRGB('moon_color.tif', W, H);
  const { data, info } = await sharp(join(SRC, 'moon_ldem.tif'), { limitInputPixels: false })
    .resize(W, H, { fit: 'fill' })
    .raw({ depth: 'ushort' })
    .toBuffer({ resolveWithObject: true });
  const u16 = new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const height = new Float32Array(W * H);
  // LDEM uint16 stores half-metre steps relative to a 10 km offset
  for (let i = 0; i < W * H; i++) height[i] = (u16[i * info.channels] - 20000) * 0.5;
  const bright = new Float32Array(W * H);
  const extra = new Float32Array(W * H);
  stampCraters(W, H, extra, bright, { radius: 1737400, count: 26000, minR: 1500, maxR: 14000, depth: 0.55, seed: 4 });
  for (let i = 0; i < W * H; i++) height[i] += extra[i];
  // Slight contrast boost: dark maria against bright highlands
  for (let i = 0; i < W * H * 3; i++) color[i] = clamp255((color[i] - 100) * 1.12 + 102);
  await saveRGB('moon.jpg', color, W, H, 90);
  await saveRGB('moon_normal.jpg', normalsFromHeight(W, H, height, 1737400, 1.6), W, H, 94, '4:4:4');
}

async function buildMars() {
  const W = 4096, H = 2048;
  const color = await loadRGB('mars.jpg', W, H);
  // MOLA MEGDR: 16 px/deg, big-endian int16 metres, longitudes 0..360
  const raw = readFileSync(join(SRC, 'mars_mola.img'));
  const sw = 5760, sh = 2880;
  const src = new Float32Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) src[i] = raw.readInt16BE(i * 2);
  const height = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    const v = ((j + 0.5) / H) * sh - 0.5;
    const j0 = Math.max(0, Math.floor(v)), j1 = Math.min(sh - 1, j0 + 1), fy = Math.max(0, v - j0);
    for (let i = 0; i < W; i++) {
      // map lon -180..180 onto the 0..360 source
      const lon = ((i + 0.5) / W) * 360 - 180;
      const u = (((lon + 360) % 360) / 360) * sw - 0.5;
      const i0 = ((Math.floor(u) % sw) + sw) % sw, i1 = (i0 + 1) % sw, fx = u - Math.floor(u);
      const a = src[j0 * sw + i0] + (src[j0 * sw + i1] - src[j0 * sw + i0]) * fx;
      const b = src[j1 * sw + i0] + (src[j1 * sw + i1] - src[j1 * sw + i0]) * fx;
      height[j * W + i] = a + (b - a) * fy;
    }
  }
  const h8 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) h8[i] = clamp255(Math.round(((height[i] + 8200) / 29400) * 255));
  const small = await sharp(Buffer.from(h8.buffer), { raw: { width: W, height: H, channels: 1 } }).resize(2048, 1024).raw().toBuffer();
  await saveGray('mars_height.jpg', new Uint8Array(small.buffer, small.byteOffset, 2048 * 1024), 2048, 1024, 95);
  const detail = new Float32Array(W * H);
  stampCraters(W, H, detail, null, { radius: 3389500, count: 9000, minR: 2500, maxR: 20000, depth: 0.4, seed: 9 });
  addNoiseHeight(W, H, detail, 260, 420, 3, 31);
  for (let i = 0; i < W * H; i++) detail[i] += height[i];
  await saveRGB('mars.jpg', color, W, H, 90);
  await saveRGB('mars_normal.jpg', normalsFromHeight(W, H, detail, 3389500, 3.2), W, H, 94, '4:4:4');
}

async function buildMercury() {
  const W = 4096, H = 2048;
  const color = await loadRGB('mercury.jpg', W, H);
  const height = new Float32Array(W * H);
  const bright = new Float32Array(W * H);
  stampCraters(W, H, height, bright, { radius: 2439700, count: 22000, minR: 2500, maxR: 140000, slope: 1.9, depth: 0.8, rays: 0.6, seed: 2 });
  addNoiseHeight(W, H, height, 500, 90, 4, 12);
  heightFromAlbedo(W, H, color, height, 700);
  for (let i = 0; i < W * H; i++) {
    const b = 1 + bright[i] * 0.35;
    color[i * 3] = clamp255(color[i * 3] * b);
    color[i * 3 + 1] = clamp255(color[i * 3 + 1] * b);
    color[i * 3 + 2] = clamp255(color[i * 3 + 2] * b);
  }
  await saveRGB('mercury.jpg', color, W, H, 90);
  await saveRGB('mercury_normal.jpg', normalsFromHeight(W, H, height, 2439700, 1.3), W, H, 93, '4:4:4');
}

async function buildGiants() {
  const venus = await loadRGB('venus_atmosphere.jpg', 2048, 1024);
  await saveRGB('venus.jpg', venus, 2048, 1024, 92);
  await saveRGB('jupiter.jpg', await loadRGB('jupiter.jpg', 4096, 2048), 4096, 2048, 92);
  await saveRGB('saturn.jpg', await loadRGB('saturn.jpg', 4096, 2048), 4096, 2048, 92);
  await saveRGB('uranus.jpg', await loadRGB('uranus.jpg', 1024, 512), 1024, 512, 92);
  await saveRGB('neptune.jpg', await loadRGB('neptune.jpg', 1024, 512), 1024, 512, 92);
}

async function buildIo() {
  const W = 2048, H = 1024;
  const c = await loadRGB('io.jpg', W, H);
  const height = new Float32Array(W * H);
  forEachTexel(W, H, (idx, x, y, z) => {
    const k = idx * 3;
    let r = c[k], g = c[k + 1], b = c[k + 2];
    // Pull the enhanced-colour mosaic toward natural sulphur yellows
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    r = lerp(l, r, 0.72); g = lerp(l, g, 0.72); b = lerp(l, b, 0.72);
    r = lerp(r, l * 1.12, 0.25); g = lerp(g, l * 1.03, 0.3); b = lerp(b, l * 0.62, 0.3);
    const n = fbm(x * 90, y * 90, z * 90, 77, 4);
    const m = 1 + 0.12 * n;
    c[k] = clamp255(r * m * 1.02);
    c[k + 1] = clamp255(g * m);
    c[k + 2] = clamp255(b * m * 0.95);
  });
  addNoiseHeight(W, H, height, 900, 26, 5, 41);
  stampCraters(W, H, height, null, { radius: 1821600, count: 300, minR: 9000, maxR: 40000, depth: 0.25, seed: 8 });
  await saveRGB('io.jpg', c, W, H, 92);
  await saveRGB('io_normal.jpg', normalsFromHeight(W, H, height, 1821600, 1.4), W, H, 92, '4:4:4');
}

// Separable box blur, wrapping in longitude and clamping at the poles.
function boxBlur(W, H, src, R) {
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    let s = 0;
    for (let i = -R; i <= R; i++) s += src[j * W + ((i + W) % W)];
    for (let i = 0; i < W; i++) {
      tmp[j * W + i] = s / (2 * R + 1);
      s += src[j * W + ((i + R + 1) % W)] - src[j * W + ((i - R + W) % W)];
    }
  }
  for (let i = 0; i < W; i++) {
    let s = 0;
    for (let j = -R; j <= R; j++) s += tmp[Math.min(H - 1, Math.max(0, j)) * W + i];
    for (let j = 0; j < H; j++) {
      out[j * W + i] = s / (2 * R + 1);
      s += tmp[Math.min(H - 1, j + R + 1) * W + i] - tmp[Math.max(0, j - R) * W + i];
    }
  }
  return out;
}

// Colourise a grayscale mosaic between two tones, filling featureless gaps with synthetic terrain.
function colorize(W, H, gray, dark, light, opts = {}) {
  const { gamma = 1, detail = 0.1, seed = 3, gapThreshold = null } = opts;
  const out = new Uint8Array(W * H * 3);
  // Missing data is where the fine detail vanishes (blurry or blank source areas).
  const gap = new Float32Array(W * H);
  let base = null;
  if (gapThreshold !== null) {
    const g = Float32Array.from(gray);
    const lo = boxBlur(W, H, g, 2);
    const hp = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) hp[i] = (g[i] - lo[i]) ** 2;
    const energy = boxBlur(W, H, hp, 9);
    for (let i = 0; i < W * H; i++) gap[i] = 1 - smooth(gapThreshold * 0.75, gapThreshold * 1.15, Math.sqrt(energy[i]));
    const grown = boxBlur(W, H, gap, 16);
    for (let i = 0; i < W * H; i++) gap[i] = smooth(0.02, 0.3, grown[i]);
    const soft = boxBlur(W, H, boxBlur(W, H, gap, 6), 6);
    for (let i = 0; i < W * H; i++) gap[i] = soft[i];
    // large-scale tone from the valid data only, carried into the holes
    const weight = new Float32Array(W * H), weighted = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) {
      weight[i] = Math.max(0, 1 - gap[i] * 1.4);
      weighted[i] = gray[i] * weight[i];
    }
    const num = boxBlur(W, H, boxBlur(W, H, weighted, 40), 40), den = boxBlur(W, H, boxBlur(W, H, weight, 40), 40);
    let sum = 0, cnt = 0;
    for (let i = 0; i < W * H; i += 7) if (weight[i] > 0.99) { sum += gray[i]; cnt++; }
    const mean = sum / Math.max(1, cnt);
    base = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) base[i] = lerp(mean, num[i] / Math.max(1e-6, den[i]), smooth(0.0, 0.08, den[i]));
  }
  forEachTexel(W, H, (idx, x, y, z) => {
    let v = gray[idx];
    const g = Math.min(1, gap[idx] * 1.5);
    if (g > 0) {
      // cratered terrain: dark floors with bright rims at two scales over mottled ground
      let syn = base[idx] + 26 * fbm(x * 10, y * 10, z * 10, seed + 2, 5) + 20 * fbm(x * 90, y * 90, z * 90, seed + 3, 3);
      for (const [freq, amp] of [[16, 34], [38, 42]]) {
        const [f1] = worley(x * freq, y * freq, z * freq, seed + 40 + freq);
        const rimR = 0.2 + 0.1 * vnoise(x * freq * 0.7, y * freq * 0.7, z * freq * 0.7, seed + 41);
        syn += amp * Math.exp(-(((f1 - rimR) / 0.05) ** 2)) - amp * 0.45 * smooth(rimR, rimR * 0.4, f1);
      }
      v = lerp(v, syn, g);
    }
    const n = fbm(x * 140, y * 140, z * 140, seed, 4);
    let t = Math.pow(Math.max(0, Math.min(1, v / 255)), gamma);
    t = Math.max(0, Math.min(1, t + n * detail));
    out[idx * 3] = clamp255(lerp(dark[0], light[0], t));
    out[idx * 3 + 1] = clamp255(lerp(dark[1], light[1], t));
    out[idx * 3 + 2] = clamp255(lerp(dark[2], light[2], t));
  });
  return out;
}

async function buildEuropa() {
  const W = 2048, H = 1024;
  const g = await loadGray('europa.jpg', W, H);
  const c = colorize(W, H, g, [112, 66, 40], [226, 221, 208], { gamma: 1.5, detail: 0.05, seed: 11 });
  const height = new Float32Array(W * H);
  heightFromAlbedo(W, H, c, height, 420);
  // ridge networks
  forEachTexel(W, H, (idx, x, y, z) => {
    const w = fbm(x * 3, y * 3, z * 3, 55, 3) * 0.5;
    const r1 = Math.abs(fbm(x * 14 + w, y * 14 + w, z * 14 - w, 56, 3));
    const r2 = Math.abs(fbm(x * 33 - w, y * 33 + w, z * 33 + w, 57, 3));
    height[idx] += 160 * smooth(0.06, 0.0, r1) + 90 * smooth(0.05, 0.0, r2);
    const line = smooth(0.035, 0.0, r1) * smooth(0.0, 0.3, fbm(x * 5, y * 5, z * 5, 58, 3) + 0.15);
    c[idx * 3] = clamp255(lerp(c[idx * 3], 150, line * 0.5));
    c[idx * 3 + 1] = clamp255(lerp(c[idx * 3 + 1], 92, line * 0.5));
    c[idx * 3 + 2] = clamp255(lerp(c[idx * 3 + 2], 60, line * 0.5));
  });
  await saveRGB('europa.jpg', c, W, H, 92);
  await saveRGB('europa_normal.jpg', normalsFromHeight(W, H, height, 1560800, 2.2), W, H, 92, '4:4:4');
}

async function buildGanymede() {
  const W = 2048, H = 1024;
  const g = await loadGray('ganymede.jpg', W, H);
  const c = colorize(W, H, g, [52, 41, 32], [196, 187, 170], { gamma: 1.25, detail: 0.07, seed: 21 });
  const height = new Float32Array(W * H);
  const bright = new Float32Array(W * H);
  heightFromAlbedo(W, H, c, height, 700);
  stampCraters(W, H, height, bright, { radius: 2634100, count: 5000, minR: 4000, maxR: 90000, slope: 2.1, depth: 0.35, rays: 0.4, seed: 22 });
  // grooved terrain stripes on the bright areas
  forEachTexel(W, H, (idx, x, y, z) => {
    const l = c[idx * 3] / 255;
    const w = fbm(x * 4, y * 4, z * 4, 23, 3);
    const stripes = Math.sin((x * 1.7 + y * 2.3 + z * 1.1 + w * 1.4) * 180);
    height[idx] += stripes * 120 * smooth(0.45, 0.7, l);
    const b = 1 + bright[idx] * 0.5;
    for (let k = 0; k < 3; k++) c[idx * 3 + k] = clamp255(c[idx * 3 + k] * b);
  });
  await saveRGB('ganymede.jpg', c, W, H, 92);
  await saveRGB('ganymede_normal.jpg', normalsFromHeight(W, H, height, 2634100, 1.8), W, H, 92, '4:4:4');
}

async function buildCallisto() {
  const W = 2048, H = 1024;
  const g = await loadGray('callisto.jpg', W, H);
  const c = colorize(W, H, g, [28, 23, 19], [188, 180, 166], { gamma: 1.9, detail: 0.06, seed: 31, gapThreshold: 8 });
  const height = new Float32Array(W * H);
  const bright = new Float32Array(W * H);
  stampCraters(W, H, height, bright, { radius: 2410300, count: 14000, minR: 4000, maxR: 120000, slope: 2.0, depth: 0.5, rays: 0.35, seed: 32 });
  const rand = rng(99);
  forEachTexel(W, H, (idx, x, y, z) => {
    const [f1] = worley(x * 55, y * 55, z * 55, 33);
    const spot = smooth(0.2, 0.05, f1) * smooth(0.2, 0.55, fbm(x * 8, y * 8, z * 8, 34, 2) + 0.35);
    const b = bright[idx] * 0.9 + spot * 0.8;
    c[idx * 3] = clamp255(c[idx * 3] + 150 * b);
    c[idx * 3 + 1] = clamp255(c[idx * 3 + 1] + 146 * b);
    c[idx * 3 + 2] = clamp255(c[idx * 3 + 2] + 136 * b);
    height[idx] += spot * 260;
  });
  void rand;
  await saveRGB('callisto.jpg', c, W, H, 92);
  await saveRGB('callisto_normal.jpg', normalsFromHeight(W, H, height, 2410300, 1.5), W, H, 92, '4:4:4');
}

async function buildTitan() {
  const W = 1024, H = 512;
  const c = new Uint8Array(W * H * 3);
  forEachTexel(W, H, (idx, x, y, z) => {
    const warp = fbm(x * 3, y * 3, z * 3, 61, 4);
    const band = fbm(z * 6 + warp * 0.6, x * 0.7, y * 0.7, 62, 3);
    const north = smooth(0.55, 0.85, z + warp * 0.1);
    let r = 196 + band * 14, g = 142 + band * 12, b = 62 + band * 7;
    r -= north * 40; g -= north * 34; b -= north * 12;
    c[idx * 3] = clamp255(r);
    c[idx * 3 + 1] = clamp255(g);
    c[idx * 3 + 2] = clamp255(b);
  });
  await saveRGB('titan.jpg', c, W, H, 92);
}

async function buildEnceladus() {
  const W = 4096, H = 2048;
  const c = await loadRGB('enceladus_hd.jpg', W, H);
  const height = new Float32Array(W * H);
  forEachTexel(W, H, (idx, x, y, z) => {
    const k = idx * 3;
    const r = c[k], g = c[k + 1], b = c[k + 2];
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    // very high albedo ice: desaturate and lift, keep bluish fractures
    c[k] = clamp255(lerp(l, r, 0.35) * 0.55 + 100);
    c[k + 1] = clamp255(lerp(l, g, 0.4) * 0.55 + 103);
    c[k + 2] = clamp255(lerp(l, b, 0.45) * 0.55 + 108);
    height[idx] = l * 3.2;
  });
  const extra = new Float32Array(W * H);
  stampCraters(W, H, extra, null, { radius: 252100, count: 2500, minR: 400, maxR: 9000, depth: 0.5, seed: 71 });
  forEachTexel(W, H, (idx, x, y, z) => {
    const north = smooth(-0.3, 0.3, z);
    height[idx] += extra[idx] * north + 30 * fbm(x * 120, y * 120, z * 120, 72, 3);
  });
  await saveRGB('enceladus.jpg', c, W, H, 90);
  await saveRGB('enceladus_normal.jpg', normalsFromHeight(W, H, height, 252100, 2.2), W, H, 92, '4:4:4');
}

async function buildTriton() {
  const W = 2048, H = 1024;
  const c = new Uint8Array(W * H * 3);
  const height = new Float32Array(W * H);
  const rand = rng(81);
  // dark wind streaks on the southern cap
  const streaks = [];
  for (let s = 0; s < 70; s++) streaks.push({ lat: -0.35 - rand() * 0.8, lon: rand() * 6.283 - 3.1416, len: 0.05 + rand() * 0.12, w: 0.004 + rand() * 0.008, a: 0.6 + rand() * 0.5 });
  forEachTexel(W, H, (idx, x, y, z) => {
    const lat = Math.asin(z), lon = Math.atan2(y, x);
    const warp = fbm(x * 4, y * 4, z * 4, 82, 4);
    const [f1, f2] = worley(x * 24 + warp, y * 24 + warp, z * 24 + warp, 83);
    const ridge = smooth(0.12, 0.0, f2 - f1);
    const cant = smooth(-0.15, 0.25, lat + warp * 0.25);
    // cantaloupe terrain north, pinkish nitrogen cap south
    let r = 150, g = 138, b = 130;
    const n = fbm(x * 40, y * 40, z * 40, 84, 4);
    r += n * 26; g += n * 24; b += n * 22;
    r += ridge * 34 * cant; g += ridge * 32 * cant; b += ridge * 30 * cant;
    r -= smooth(0.35, 0.6, f1) * 18 * cant; g -= smooth(0.35, 0.6, f1) * 16 * cant; b -= smooth(0.35, 0.6, f1) * 14 * cant;
    const big = fbm(x * 7 + warp, y * 7, z * 7 - warp, 87, 5);
    r += big * 34; g += big * 30; b += big * 27;
    const cap = smooth(0.05, -0.12, lat + warp * 0.35 + big * 0.25);
    const [c1, c2] = worley(x * 9 + warp * 2, y * 9 - warp, z * 9 + big, 88);
    const frost = smooth(0.0, 0.25, c2 - c1) * 26 - 18 + big * 40;
    const pink = [204 + n * 24 + frost, 178 + n * 24 + frost * 0.95, 168 + n * 22 + frost * 0.9];
    r = lerp(r, pink[0], cap); g = lerp(g, pink[1], cap); b = lerp(b, pink[2], cap);
    const band = Math.exp(-Math.pow((lat + 0.02 + warp * 0.3) / 0.07, 2));
    r = lerp(r, 160, band * 0.5); g = lerp(g, 176, band * 0.5); b = lerp(b, 178, band * 0.5);
    let dark = 0;
    for (const s of streaks) {
      let dl = lon - s.lon;
      if (dl > Math.PI) dl -= 2 * Math.PI;
      if (dl < -Math.PI) dl += 2 * Math.PI;
      if (dl < -0.02 || dl > s.len / Math.max(0.2, Math.cos(lat))) continue;
      const t = dl / (s.len / Math.max(0.2, Math.cos(lat)));
      const d = Math.abs(lat - s.lat - t * 0.04);
      if (d < s.w * (1 + t * 2)) dark = Math.max(dark, s.a * (1 - t) * (1 - d / (s.w * (1 + t * 2))));
    }
    r = lerp(r, 96, dark); g = lerp(g, 84, dark); b = lerp(b, 80, dark);
    c[idx * 3] = clamp255(r); c[idx * 3 + 1] = clamp255(g); c[idx * 3 + 2] = clamp255(b);
    height[idx] = (ridge * 500 - smooth(0.6, 0.1, f1) * 420) * cant + 260 * fbm(x * 70, y * 70, z * 70, 85, 3);
  });
  stampCraters(W, H, height, null, { radius: 1353400, count: 250, minR: 3000, maxR: 14000, depth: 0.3, seed: 86 });
  await saveRGB('triton.jpg', c, W, H, 92);
  await saveRGB('triton_normal.jpg', normalsFromHeight(W, H, height, 1353400, 2.0), W, H, 92, '4:4:4');
}

// Fill areas never imaged (black in the source) with mottled terrain in the surrounding colours.
function fillBlack(W, H, c, seed) {
  const missing = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) missing[i] = c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] < 34 ? 1 : 0;
  const grown = boxBlur(W, H, missing, 18);
  const soft = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) soft[i] = Math.max(missing[i], smooth(0.02, 0.45, grown[i]));
  const weight = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) weight[i] = soft[i] > 0.01 ? 0 : 1;
  const den = boxBlur(W, H, boxBlur(W, H, weight, 90), 90);
  const fillColour = [0, 1, 2].map((k) => {
    const channel = new Float32Array(W * H);
    let sum = 0, cnt = 0;
    for (let i = 0; i < W * H; i++) {
      channel[i] = c[i * 3 + k] * weight[i];
      sum += channel[i];
      cnt += weight[i];
    }
    const mean = sum / Math.max(1, cnt);
    const num = boxBlur(W, H, boxBlur(W, H, channel, 90), 90);
    const out = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) out[i] = lerp(mean, num[i] / Math.max(1e-6, den[i]), smooth(0, 0.25, den[i]) * 0.7);
    return out;
  });
  forEachTexel(W, H, (idx, x, y, z) => {
    const t = soft[idx];
    if (t <= 0) return;
    const [f1] = worley(x * 18, y * 18, z * 18, seed + 7);
    const n = 1 + 0.45 * fbm(x * 6, y * 6, z * 6, seed, 6) + 0.2 * fbm(x * 70, y * 70, z * 70, seed + 1, 3) + 0.16 * smooth(0.25, 0.08, f1) - 0.08;
    for (let k = 0; k < 3; k++) c[idx * 3 + k] = clamp255(lerp(c[idx * 3 + k], fillColour[k][idx] * n, t));
  });
}

async function buildPluto() {
  const W = 4096, H = 2048;
  const c = await loadRGB('pluto_hd.jpg', W, H);
  fillBlack(W, H, c, 91);
  const height = new Float32Array(W * H);
  heightFromAlbedo(W, H, c, height, 600);
  const craters = new Float32Array(W * H);
  stampCraters(W, H, craters, null, { radius: 1188300, count: 4000, minR: 2000, maxR: 50000, depth: 0.45, seed: 92 });
  forEachTexel(W, H, (idx, x, y, z) => {
    // Sputnik Planitia is young smooth ice: no craters there
    const lat = Math.asin(z), lon = Math.atan2(y, x);
    let dl = lon - Math.PI;
    if (dl < -Math.PI) dl += 2 * Math.PI;
    const inPlain = Math.exp(-Math.pow(dl / 0.33, 4) - Math.pow((lat - 0.35) / 0.42, 4));
    height[idx] += craters[idx] * (1 - inPlain) + (1 - inPlain) * 350 * fbm(x * 45, y * 45, z * 45, 93, 4);
    const [f1, f2] = worley(x * 36, y * 36, z * 36, 94);
    height[idx] += inPlain * 160 * (smooth(0.05, 0.2, f2 - f1) - 1);
  });
  await saveRGB('pluto.jpg', c, W, H, 90);
  await saveRGB('pluto_normal.jpg', normalsFromHeight(W, H, height, 1188300, 1.6), W, H, 92, '4:4:4');
}

async function buildCharon() {
  const W = 2048, H = 1024;
  const g = await loadGray('charon_hd.jpg', W, H);
  const c = new Uint8Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const v = g[i];
    c[i * 3] = v < 8 ? 0 : clamp255(v * 0.86 + 26);
    c[i * 3 + 1] = v < 8 ? 0 : clamp255(v * 0.84 + 23);
    c[i * 3 + 2] = v < 8 ? 0 : clamp255(v * 0.83 + 23);
  }
  fillBlack(W, H, c, 101);
  forEachTexel(W, H, (idx, x, y, z) => {
    // Mordor Macula: reddish north polar stain
    const n = fbm(x * 7, y * 7, z * 7, 102, 4);
    const m = fbm(x * 23, y * 23, z * 23, 104, 4);
    const red = smooth(0.74, 0.96, z + n * 0.22 + m * 0.08) * (0.55 + 0.2 * m);
    const k = idx * 3;
    c[k] = clamp255(lerp(c[k], 128, red));
    c[k + 1] = clamp255(lerp(c[k + 1], 86, red));
    c[k + 2] = clamp255(lerp(c[k + 2], 70, red));
  });
  const height = new Float32Array(W * H);
  heightFromAlbedo(W, H, c, height, 800);
  stampCraters(W, H, height, null, { radius: 606000, count: 2000, minR: 2000, maxR: 40000, depth: 0.5, seed: 103 });
  await saveRGB('charon.jpg', c, W, H, 92);
  await saveRGB('charon_normal.jpg', normalsFromHeight(W, H, height, 606000, 1.4), W, H, 92, '4:4:4');
}

async function buildAsteroid(name, radius, seed, base, opts = {}) {
  const W = 1024, H = 512;
  const c = new Uint8Array(W * H * 3);
  const height = new Float32Array(W * H);
  const bright = new Float32Array(W * H);
  forEachTexel(W, H, (idx, x, y, z) => {
    const n = fbm(x * 5, y * 5, z * 5, seed, 6);
    const m = fbm(x * 30, y * 30, z * 30, seed + 1, 4);
    for (let k = 0; k < 3; k++) c[idx * 3 + k] = clamp255(base[k] * (1 + 0.25 * n + 0.12 * m));
    height[idx] = radius * 0.03 * n + radius * 0.006 * m;
  });
  stampCraters(W, H, height, bright, { radius, count: opts.count || 2200, minR: radius * 0.012, maxR: radius * 0.35, slope: 1.8, depth: 0.7, rays: 0.3, seed });
  if (opts.basin) {
    // Vesta's Rheasilvia basin with its central peak, and equatorial troughs
    forEachTexel(W, H, (idx, x, y, z) => {
      const d = Math.acos(Math.max(-1, Math.min(1, -z)));
      const xr = d / 0.95;
      if (xr < 1.4) height[idx] += radius * (xr < 1 ? -0.075 * (1 - xr * xr) + 0.11 * Math.exp(-xr * xr / 0.05) + 0.02 * smooth(0.7, 1, xr) : 0.02 * Math.exp(-(xr - 1) * 8));
      const lat = Math.asin(z);
      const trough = smooth(0.05, 0.0, Math.abs(lat + 0.05 + 0.04 * fbm(x * 6, y * 6, z * 6, seed + 3, 3))) + smooth(0.035, 0.0, Math.abs(lat - 0.09 + 0.03 * fbm(x * 9, y * 9, z * 9, seed + 4, 3)));
      height[idx] -= radius * 0.012 * trough;
    });
  }
  if (opts.spots) {
    for (const [latD, lonD, size] of opts.spots) {
      const la = (latD * Math.PI) / 180, lo = (lonD * Math.PI) / 180;
      const sx = Math.cos(la) * Math.cos(lo), sy = Math.cos(la) * Math.sin(lo), sz = Math.sin(la);
      forEachTexel(W, H, (idx, x, y, z) => {
        const d = Math.acos(Math.max(-1, Math.min(1, x * sx + y * sy + z * sz)));
        const v = Math.exp(-Math.pow(d / size, 2));
        for (let k = 0; k < 3; k++) c[idx * 3 + k] = clamp255(c[idx * 3 + k] + v * 160);
      });
    }
  }
  for (let i = 0; i < W * H; i++) {
    const b = 1 + bright[i] * 0.35;
    for (let k = 0; k < 3; k++) c[i * 3 + k] = clamp255(c[i * 3 + k] * b);
  }
  await saveRGB(`${name}.jpg`, c, W, H, 92);
  await saveRGB(`${name}_normal.jpg`, normalsFromHeight(W, H, height, radius, 1.2), W, H, 92, '4:4:4');
  // displacement as a fraction of the radius, +/- 12 percent
  const h8 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) h8[i] = clamp255(Math.round(128 + (height[i] / radius / 0.12) * 127));
  await saveGray(`${name}_height.jpg`, h8, W, H, 95);
}

// A small comet nucleus: two lumpy lobes joined by a neck, very dark.
async function buildEncke() {
  const W = 1024, H = 512;
  const radius = 2400;
  const c = new Uint8Array(W * H * 3);
  const height = new Float32Array(W * H);
  const bright = new Float32Array(W * H);
  forEachTexel(W, H, (idx, x, y, z) => {
    const n = fbm(x * 2.2, y * 2.2, z * 2.2, 171, 5);
    const m = fbm(x * 14, y * 14, z * 14, 172, 5);
    // elongated along x with a pinched waist
    const lobes = 0.2 * (x * x - 0.45) - 0.16 * Math.exp(-(((x - 0.1) / 0.22) ** 2));
    height[idx] = radius * (lobes + 0.13 * n + 0.02 * m);
    const ice = smooth(0.32, 0.55, fbm(x * 7, y * 7, z * 7, 173, 4));
    const tone = 1 + 0.35 * n + 0.3 * m;
    c[idx * 3] = clamp255(62 * tone + 70 * ice);
    c[idx * 3 + 1] = clamp255(55 * tone + 74 * ice);
    c[idx * 3 + 2] = clamp255(48 * tone + 80 * ice);
  });
  stampCraters(W, H, height, bright, { radius, count: 700, minR: radius * 0.02, maxR: radius * 0.3, slope: 2.0, depth: 0.5, rays: 0, seed: 177 });
  await saveRGB('encke.jpg', c, W, H, 92);
  await saveRGB('encke_normal.jpg', normalsFromHeight(W, H, height, radius, 1.3), W, H, 92, '4:4:4');
  // displacement as a fraction of the radius, +/- 35 percent
  const h8 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) h8[i] = clamp255(Math.round(128 + (height[i] / radius / 0.35) * 127));
  await saveGray('encke_height.jpg', h8, W, H, 95);
}

async function buildRing() {
  // Radial profile from 66,900 km to 141,000 km: rgb colour + optical depth
  const N = 4096;
  const inner = 66900, outer = 141000;
  const src = await sharp(join(SRC, 'saturn_ring.png'), { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const sw = src.info.width, sh = src.info.height;
  const rows = 8;
  const out = new Uint8Array(N * rows * 4);
  const rand = rng(555);
  const fine = new Float32Array(N);
  let acc = 0;
  for (let i = 0; i < N; i++) {
    acc = acc * 0.6 + (rand() - 0.5) * 0.8;
    fine[i] = acc;
  }
  const band = (r, a, b, soft = 120) => smooth(a - soft, a + soft, r) * (1 - smooth(b - soft, b + soft, r));
  for (let i = 0; i < N; i++) {
    const r = inner + ((i + 0.5) / N) * (outer - inner);
    const u = i / N;
    const ringlet = vnoise(r / 260, 0.5, 0.5, 7) * 0.5 + vnoise(r / 70, 1.5, 0.5, 8) * 0.35 + vnoise(r / 18, 2.5, 0.5, 9) * 0.25;
    let tau = 0, col = [0, 0, 0];
    const D = band(r, 67000, 74400) * 0.008;
    const C = band(r, 74658, 92000, 90);
    const B = band(r, 92000, 117580, 90);
    const cas = band(r, 117580, 122170, 60);
    const A = band(r, 122170, 136775, 40);
    const F = Math.exp(-Math.pow((r - 140180) / 90, 2));
    tau += D;
    const cTau = 0.09 + 0.05 * ringlet + (vnoise(r / 900, 3.5, 0, 10) > 0.35 ? 0.16 : 0);
    tau += C * Math.max(0.02, cTau);
    const bT = smooth(92000, 99000, r);
    const bTau = lerp(0.7, 2.4, bT) * (1 + ringlet * 0.75) * (r > 104000 && r < 110000 ? 1.25 : 1);
    tau += B * Math.max(0.2, bTau);
    let casTau = 0.09 + 0.07 * ringlet;
    if (r > 117680 && r < 117930) casTau = 0.012;
    if (r > 120050 && r < 120300) casTau = 0.3;
    tau += cas * Math.max(0.008, casTau);
    let aTau = lerp(0.75, 0.48, smooth(122170, 136775, r)) * (1 + ringlet * 0.35 + 0.1 * Math.sin(r / 41));
    if (r > 133410 && r < 133740) aTau = 0.008;
    if (r > 136485 && r < 136525) aTau = 0.02;
    tau += A * aTau;
    tau += F * 0.35;
    tau *= 1 + fine[i] * 0.18;
    // colour
    const cc = [128, 112, 96], cb = [212, 194, 162], ccas = [118, 104, 90], ca = [190, 176, 154], cf = [200, 190, 175];
    const mixIn = (t, k) => { for (let q = 0; q < 3; q++) col[q] = lerp(col[q], k[q], t); };
    col = [110, 98, 86];
    mixIn(C, cc);
    mixIn(B, cb);
    mixIn(cas, ccas);
    mixIn(A, ca);
    mixIn(Math.min(1, F * 2), cf);
    const shade = 1 + ringlet * 0.16 + fine[i] * 0.06 + (B > 0.5 ? smooth(99000, 108000, r) * 0.05 : 0);
    // take a little hue variation from the source strip
    const sx = Math.min(sw - 1, Math.floor(u * sw)), sy = Math.floor(sh / 2);
    const k = (sy * sw + sx) * 4;
    const sr = src.data[k], sg = src.data[k + 1], sb = src.data[k + 2];
    const hueMix = sr + sg + sb > 60 ? 0.3 : 0;
    for (let row = 0; row < rows; row++) {
      const o = (row * N + i) * 4;
      out[o] = clamp255(lerp(col[0], sr, hueMix) * shade);
      out[o + 1] = clamp255(lerp(col[1], sg, hueMix) * shade);
      out[o + 2] = clamp255(lerp(col[2], sb, hueMix) * shade);
      // store tau / 3 in alpha
      out[o + 3] = clamp255(Math.round((Math.max(0, tau) / 3) * 255));
    }
  }
  await sharp(Buffer.from(out.buffer), { raw: { width: N, height: rows, channels: 4 } }).png().toFile(join(TEX, 'ring.png'));
  console.log('wrote ring.png');
}

async function buildSky() {
  // only the diffuse glow is wanted: a median filter removes the map's own stars
  const half = await sharp(join(SRC, 'milkyway.jpg'), { limitInputPixels: false }).resize(2048, 1024).median(9).toBuffer();
  const glow = await sharp(half).resize(1024, 512).blur(1.4).removeAlpha().raw().toBuffer();
  await saveRGB('milkyway.jpg', new Uint8Array(glow.buffer, glow.byteOffset, glow.byteLength), 1024, 512, 92, '4:4:4');
  const csv = readFileSync(join(SRC, 'stars_hyg.csv'), 'utf8').split('\n');
  const head = csv[0].split(',').map((s) => s.replaceAll('"', ''));
  const iRa = head.indexOf('ra'), iDec = head.indexOf('dec'), iMag = head.indexOf('mag'), iCi = head.indexOf('ci'), iId = head.indexOf('id');
  const eps = (23.4392911 * Math.PI) / 180;
  const stars = [];
  for (let l = 1; l < csv.length; l++) {
    const f = csv[l].split(',');
    if (f.length < 20 || f[iId] === '0') continue;
    const mag = Number(f[iMag]);
    if (!(mag <= 7.2)) continue;
    const ra = (Number(f[iRa]) * 15 * Math.PI) / 180;
    const dec = (Number(f[iDec]) * Math.PI) / 180;
    const x = Math.cos(dec) * Math.cos(ra), y = Math.cos(dec) * Math.sin(ra), z = Math.sin(dec);
    // equatorial -> ecliptic
    const ye = Math.cos(eps) * y + Math.sin(eps) * z;
    const ze = -Math.sin(eps) * y + Math.cos(eps) * z;
    const ci = f[iCi] === '' ? 0.6 : Number(f[iCi]);
    stars.push([x, ye, ze, mag, Number.isFinite(ci) ? ci : 0.6]);
  }
  const buf = new Float32Array(stars.length * 5);
  stars.forEach((s, i) => buf.set(s, i * 5));
  writeFileSync(join(OUT, 'stars.bin'), Buffer.from(buf.buffer));
  console.log('wrote stars.bin', stars.length);
}

const jobs = {
  earth: buildEarth,
  moon: buildMoon,
  mars: buildMars,
  mercury: buildMercury,
  giants: buildGiants,
  io: buildIo,
  europa: buildEuropa,
  ganymede: buildGanymede,
  callisto: buildCallisto,
  titan: buildTitan,
  enceladus: buildEnceladus,
  triton: buildTriton,
  pluto: buildPluto,
  charon: buildCharon,
  vesta: () => buildAsteroid('vesta', 262700, 111, [128, 120, 110], { basin: true }),
  ceres: () => buildAsteroid('ceres', 469700, 121, [92, 88, 84], { spots: [[19.8, -120.7, 0.035], [-24, 6, 0.02]] }),
  pallas: () => buildAsteroid('pallas', 256000, 131, [104, 106, 108]),
  hygiea: () => buildAsteroid('hygiea', 217000, 141, [80, 72, 64]),
  encke: buildEncke,
  ring: buildRing,
  sky: buildSky,
};

for (const [name, job] of Object.entries(jobs)) {
  if (!want(name)) continue;
  const t = Date.now();
  await job();
  console.log(`-- ${name} ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
void copyFileSync;
