// Compresses the cached CC0 sources into KTX2 (Basis) textures under public/assets/tex.
//   colour maps    -> ETC1S (or UASTC for hero surfaces)
//   normal / ARM   -> UASTC (ETC1S couples RGB, which would corrupt unrelated channels)
//   terrain layers -> two packed RGBA maps per layer (albedo+height, normal.xy+roughness+AO)
//   HDRIs          -> UASTC HDR (BC6H on desktop), cropped to the visible sky
// Images are flipped on encode so UVs follow the usual three.js convention (v up) and GL normals stay valid.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';
import { PBR, TERRAIN_LAYERS, HDRI } from './assets.manifest.mjs';

const CACHE = '.asset-cache', OUT = 'public/assets/tex';
const HERO = new Set(['asphalt', 'asphaltCrack', 'asphaltMacro', 'cliffA', 'cliffB', 'stoneCream', 'roofTile']);

function buildTasks() {
  const t = [];
  for (const [name, d] of Object.entries(PBR)) {
    const small = Math.min(1024, d.res);
    t.push({ kind: 'color', src: `pbr/${name}_Diffuse.jpg`, out: `${name}_c.ktx2`, res: d.res, uastc: HERO.has(name), key: name });
    t.push({ kind: 'normal', src: `pbr/${name}_nor_gl.jpg`, out: `${name}_n.ktx2`, res: d.res });
    t.push({ kind: 'arm', src: `pbr/${name}_arm.jpg`, out: `${name}_a.ktx2`, res: HERO.has(name) && /asphalt$/.test(name) ? 2048 : small });
  }
  for (const name of ['stoneCream', 'roofTile']) t.push({ kind: 'color', src: `pbr/${name}_Diffuse.jpg`, out: `${name}_k.ktx2`, res: 1024 }); // same codec as the other layers of the building array
  for (const d of TERRAIN_LAYERS) {
    t.push({ kind: 'terrainC', name: d.name, out: `terrain/${d.name}_ch.ktx2`, res: 1024, key: 'terrain_' + d.name });
    t.push({ kind: 'terrainN', name: d.name, out: `terrain/${d.name}_nra.ktx2`, res: 1024 });
  }
  for (const name of Object.keys(HDRI)) t.push({ kind: 'hdr', src: `hdri/${name}_8k.hdr`, out: `../sky/${name}.ktx2` });
  for (const f of ['.asset-cache/src']) if (fs.existsSync(f)) for (const n of fs.readdirSync(f)) {
    const m = /^(.*)_(c|n)\.png$/.exec(n); // authored maps (foliage cards, tyre tread) baked by the other tools
    if (m) t.push({ kind: m[2] === 'c' ? 'cutout' : 'normal', abs: path.join(f, n), out: `${m[1]}_${m[2]}.ktx2` });
  }
  return t;
}

// ---- HDR helpers ------------------------------------------------------------------------------------
/** Decodes a Radiance file down to `degBelowHorizon` into RGBE bytes. */
function readRGBE(buf, degBelowHorizon) {
  let p = 0; const line = () => { let s = ''; while (buf[p] !== 10) s += String.fromCharCode(buf[p++]); p++; return s; };
  while (line() !== '');
  const m = /-Y (\d+) \+X (\d+)/.exec(line()); const H = +m[1], w = +m[2];
  const h = Math.floor((H * (90 + degBelowHorizon) / 180) / 16) * 16, px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) { let x = 0, o = y * w * 4 + c; while (x < w) { let n = buf[p++]; if (n > 128) { n -= 128; const v = buf[p++]; for (let i = 0; i < n; i++, o += 4) px[o] = v; } else for (let i = 0; i < n; i++, o += 4) px[o] = buf[p++]; x += n; } } }
  return { px, w, h };
}
/** Re-encodes a rectangle as a small Radiance file (literal runs only). */
function writeRGBE({ px, w }, x0, y0, tw, th) {
  const head = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${th} +X ${tw}\n`), row = 4 + 4 * (tw + Math.ceil(tw / 128)), out = Buffer.alloc(head.length + row * th);
  head.copy(out); let q = head.length;
  for (let y = 0; y < th; y++) { out[q++] = 2; out[q++] = 2; out[q++] = tw >> 8; out[q++] = tw & 255; for (let c = 0; c < 4; c++) for (let x = 0; x < tw; x += 128) { const n = Math.min(128, tw - x); out[q++] = n; for (let i = 0; i < n; i++) out[q++] = px[((y0 + y) * w + x0 + x + i) * 4 + c]; } }
  return out;
}
/** 2x2 box filter in linear light. */
function halveRGBE({ px, w, h }) {
  const W = w >> 1, H = h >> 1, o = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0; for (let k = 0; k < 4; k++) { const i = ((y * 2 + (k >> 1)) * w + x * 2 + (k & 1)) * 4, e = 2 ** (px[i + 3] - 136); r += px[i] * e; g += px[i + 1] * e; b += px[i + 2] * e; }
    r /= 4; g /= 4; b /= 4; const m = Math.max(r, g, b), i = (y * W + x) * 4; if (m > 1e-32) { const e = Math.ceil(Math.log2(m) + 1e-9), s = 256 / 2 ** e; o[i] = Math.min(255, r * s); o[i + 1] = Math.min(255, g * s); o[i + 2] = Math.min(255, b * s); o[i + 3] = e + 128; }
  }
  return { px: o, w: W, h: H };
}
/** Limits radiance, keeping the hue. */
function capRGBE(img, max) { const p = img.px; for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2]) * 2 ** (p[i + 3] - 136); if (m > max) { const k = max / m, e = Math.ceil(Math.log2(max) + 1e-9), q = 2 ** (p[i + 3] - 136) * k * 256 / 2 ** e; p[i] = Math.min(255, p[i] * q); p[i + 1] = Math.min(255, p[i + 1] * q); p[i + 2] = Math.min(255, p[i + 2] * q); p[i + 3] = e + 128; } } return img; }
export const SKY_TILES = 4;

async function run(task) {
  const out = path.join(OUT, task.out); fs.mkdirSync(path.dirname(out), { recursive: true });
  let data, info, opt;
  const raw = async (f, res) => sharp(f).resize(res, res, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  if (task.kind === 'hdr') { // 8K is too large for one WASM encode: four vertical strips, stitched block-wise by the loader; level 1 is separate
    let img = capRGBE(readRGBE(fs.readFileSync(path.join(CACHE, task.src)), 6), 20000), bytes = 0; // above the half-float range the encoder would rescale the whole strip
    for (let level = 0; level < 2; level++) {
      const tw = img.w / SKY_TILES;
      for (let i = 0; i < SKY_TILES; i++) {
        const r = await encodeToKTX2(new Uint8Array(writeRGBE(img, i * tw, 0, tw, img.h)), { isHDR: true, imageType: 'hdr', isUASTC: true, hdrQualityLevel: 1, generateMipmap: false, isYFlip: true, needSupercompression: true, isKTX2File: true, enableDebug: false, outputBufferSize: tw * img.h * 2 });
        fs.writeFileSync(out.replace('.ktx2', `_${level}_${i}.ktx2`), r); bytes += r.length;
      }
      if (!level) { fs.writeFileSync(out.replace('.ktx2', '.json'), JSON.stringify({ width: img.w, height: img.h, tiles: SKY_TILES, levels: 2, below: 6 })); img = halveRGBE(img); }
    }
    return { bytes };
  }
  if (task.kind === 'cutout') {
    ({ data, info } = await sharp(task.abs).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
    opt = { isUASTC: true, uastcLDRQualityLevel: 2, isPerceptual: true, isSetKTX2SRGBTransferFunc: true };
  } else if (task.kind === 'terrainC' || task.kind === 'terrainN') {
    const f = m => path.join(CACHE, 'terrain', `${task.name}_${m}.jpg`), n = task.res * task.res;
    data = Buffer.alloc(n * 4); info = { width: task.res, height: task.res };
    if (task.kind === 'terrainC') {
      const c = await raw(f('Diffuse'), task.res), h = await raw(f('Displacement'), task.res);
      let lo = 255, hi = 0; for (let i = 0; i < n; i += 7) { lo = Math.min(lo, h[i * 3]); hi = Math.max(hi, h[i * 3]); }
      for (let i = 0; i < n; i++) { data[i * 4] = c[i * 3]; data[i * 4 + 1] = c[i * 3 + 1]; data[i * 4 + 2] = c[i * 3 + 2]; data[i * 4 + 3] = Math.max(0, Math.min(255, (h[i * 3] - lo) / Math.max(1, hi - lo) * 255)); }
      opt = { isUASTC: true, uastcLDRQualityLevel: 1, isPerceptual: true, isSetKTX2SRGBTransferFunc: true };
    } else {
      const nn = await raw(f('nor_gl'), task.res), a = await raw(f('arm'), task.res);
      for (let i = 0; i < n; i++) { data[i * 4] = nn[i * 3]; data[i * 4 + 1] = nn[i * 3 + 1]; data[i * 4 + 2] = a[i * 3 + 1]; data[i * 4 + 3] = a[i * 3]; }
      opt = { isUASTC: true, uastcLDRQualityLevel: 1, isPerceptual: false, isSetKTX2SRGBTransferFunc: false };
    }
  } else {
    const img = sharp(task.abs || path.join(CACHE, task.src)); if (task.res) img.resize(task.res, task.res, { kernel: 'lanczos3' });
    ({ data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
    if (task.kind === 'color') opt = task.uastc ? { isUASTC: true, uastcLDRQualityLevel: 1 } : { isUASTC: false, qualityLevel: 255, compressionLevel: 2 };
    else opt = { isUASTC: true, uastcLDRQualityLevel: 1 };
    const srgb = task.kind === 'color'; opt.isPerceptual = srgb; opt.isSetKTX2SRGBTransferFunc = srgb;
  }
  const px = new Uint8Array(data);
  const r = await encodeToKTX2(px, { ...opt, generateMipmap: true, isYFlip: true, needSupercompression: true, isKTX2File: true, enableDebug: false, imageDecoder: async () => ({ data: px, width: info.width, height: info.height }) });
  fs.writeFileSync(out, r); return { bytes: r.length };
}

/** Linear mean of an albedo, used to tint scans without losing their detail. */
async function meanOf(task) {
  const file = task.kind === 'terrainC' ? path.join(CACHE, 'terrain', `${task.name}_Diffuse.jpg`) : path.join(CACHE, task.src);
  const d = await sharp(file).resize(256, 256, { kernel: 'mitchell' }).removeAlpha().raw().toBuffer(), s = [0, 0, 0];
  for (let i = 0; i < d.length; i++) { const c = d[i] / 255; s[i % 3] += c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
  return s.map(v => +(v / (d.length / 3)).toFixed(4));
}

if (isMainThread) {
  const only = process.argv[2] ? new RegExp(process.argv[2]) : null, force = process.argv.includes('--force');
  const metaFile = path.join(OUT, 'means.json'); fs.mkdirSync(OUT, { recursive: true });
  const means = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile)) : {};
  const all = buildTasks();
  for (const t of all) if (t.key && !means[t.key]) means[t.key] = await meanOf(t);
  fs.writeFileSync(metaFile, JSON.stringify(Object.fromEntries(Object.entries(means).sort()), null, 1));
  const done1 = t => fs.existsSync(path.join(OUT, t.kind === 'hdr' ? t.out.replace('.ktx2', `_1_${SKY_TILES - 1}.ktx2`) : t.out));
  const tasks = all.filter(t => (!only || only.test(t.out)) && (force || !done1(t)));
  const total = tasks.length; let bytes = 0, done = 0; const t0 = Date.now();
  const n = Math.min(total, Math.max(2, os.cpus().length - 4));
  await Promise.all(Array.from({ length: n }, () => new Promise((res, rej) => {
    const w = new Worker(new URL(import.meta.url), { workerData: 1, stdout: true });
    w.stdout.resume(); const next = () => { const t = tasks.shift(); if (!t) { w.terminate(); res(); return; } w.postMessage(t); };
    w.on('message', (m) => { if (m.error) { console.error('FAIL', m.task.out, m.error); process.exitCode = 1; next(); return; } bytes += m.bytes; done++; console.log(`${done}/${total} ${m.task.out} ${(m.bytes / 1e6).toFixed(2)}MB`); next(); });
    w.on('error', rej); next();
  })));
  console.log(`encoded ${total} textures, ${(bytes / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else {
  parentPort.on('message', async (task) => { try { parentPort.postMessage({ ...(await run(task)), task }); } catch (e) { parentPort.postMessage({ error: String(e?.stack || e), task }); } });
}
