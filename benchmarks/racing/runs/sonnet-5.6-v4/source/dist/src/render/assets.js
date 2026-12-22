// File-backed assets: scanned PBR textures (decoded off the main thread) and
// the two sky HDRIs, rotated so the sun and moon sit where the track needs them.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export const PBR_SETS = [
  'asphalt_04', 'asphalt_02', 'sand_01', 'coast_sand_01', 'gravelly_sand', 'sparse_grass', 'forrest_ground_01',
  'aerial_grass_rock', 'pavement_02', 'rock_face_03', 'cliff_side', 'seaside_rock', 'cobblestone_floor_04',
  'concrete_floor_worn_001', 'concrete_wall_003', 'stone_wall', 'rustic_stone_wall_02', 'weathered_brown_planks',
  'old_planks_02', 'white_plaster_02', 'painted_plaster_wall', 'plastered_wall_04', 'red_plaster_weathered',
  'clay_roof_tiles_02', 'ceramic_roof_01', 'pine_bark', 'bark_brown_02', 'palm_tree_bark'
];

const ACG = { metal: 'Metal041A', rubber: 'Rubber004', paint: 'PaintedMetal004', fabric: 'Fabric082A' };

// Source sun position in both HDRIs (from tools analysis): u = 0.6.
export const SKIES = {
  golden: {
    url: 'assets/hdri/qwantani_sunset_puresky.hdr', sunU: 0.6, azimuth: 163, elevation: 6, lightElevation: 12, cap: 10,
    // golden hour colour grade of the scan: [horizon, rose band, zenith, around the sun]
    tint: [[1.16, 0.83, 0.6], [1.08, 0.88, 0.86], [0.66, 0.8, 1.1], [1.1, 0.88, 0.68]]
  },
  night: { url: 'assets/hdri/kloppenheim_02_puresky.hdr', sunU: 0.6, azimuth: 141, elevation: 17, lightElevation: 24, cap: 3.5 }
};

/** Tint a half-float equirect by elevation and distance from the sun. */
function gradeSky(data, width, height, { tint: [low, mid, high, sun], azimuth }) {
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils;
  const sunU = azimuth / 360 + 0.5;
  const glow = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const away = Math.abs(((((x + 0.5) / width - sunU) % 1) + 1.5) % 1 - 0.5) * 360;
    glow[x] = Math.exp(-((away / 55) ** 2));
  }
  const smooth = THREE.MathUtils.smoothstep;
  for (let y = 0; y < height; y++) {
    const elevation = (0.5 - (y + 0.5) / height) * 180; // row 0 is the zenith
    const up = smooth(elevation, 2, 13), top = smooth(elevation, 11, 42);
    const near = 1 - smooth(elevation, 4, 30);
    const base = [0, 1, 2].map((c) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(low[c], mid[c], up), high[c], top));
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4, k = glow[x] * near;
      for (let c = 0; c < 3; c++) data[i + c] = toHalfFloat(fromHalfFloat(data[i + c]) * base[c] * (1 + (sun[c] - 1) * k));
    }
  }
}

export class Assets {
  constructor(renderer, { low = false } = {}) {
    this.renderer = renderer;
    this.low = low;
    this.textures = new Map();
    this.skies = {};
    this.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }

  async load(onProgress = () => {}, extra = []) {
    const items = [];
    for (const id of PBR_SETS) {
      for (const map of ['diff', 'nor', 'arm']) items.push({ key: `${id}/${map}`, url: `assets/textures/${id}_${map}.jpg`, srgb: map === 'diff', keep: id === 'asphalt_04' });
    }
    for (const [key, id] of Object.entries(ACG)) {
      for (const [map, suffix] of [['diff', 'Color'], ['nor', 'NormalGL'], ['rough', 'Roughness']]) {
        items.push({ key: `${key}/${map}`, url: `assets/_acg/${id}/${id}_1K-JPG_${suffix}.jpg`, srgb: map === 'diff' });
      }
    }
    items.push(...extra);
    const total = items.length + Object.keys(SKIES).length;
    let done = 0;
    const tick = (label) => onProgress(++done / total, label);
    const queue = items.slice();
    const worker = async () => {
      while (queue.length) {
        const item = queue.shift();
        this.textures.set(item.key, await this.#loadTexture(item));
        tick(item.key);
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    for (const [name, sky] of Object.entries(SKIES)) {
      this.skies[name] = await this.#loadSky(sky);
      tick(name);
    }
  }

  async #loadTexture({ url, srgb, keep }) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`asset ${url}: HTTP ${response.status}`);
    const blob = await response.blob();
    const options = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    let bitmap = await createImageBitmap(blob, options);
    // Low quality halves texture memory (asphalt keeps full resolution).
    if (this.low && !keep && bitmap.width > 512) {
      const small = await createImageBitmap(blob, { ...options, resizeWidth: bitmap.width / 2, resizeHeight: bitmap.height / 2, resizeQuality: 'high' });
      bitmap.close();
      bitmap = small;
    }
    const texture = new THREE.Texture(bitmap);
    texture.flipY = false;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = this.anisotropy;
    texture.name = url;
    texture.userData.source = url;
    texture.needsUpdate = true;
    return texture;
  }

  async #loadSky(sky) {
    const texture = await new HDRLoader().loadAsync(sky.url);
    const { width, height, data } = texture.image;
    // shift columns so the sun lands on the requested world azimuth
    const targetU = sky.azimuth / 360 + 0.5;
    const shift = Math.round((((targetU - sky.sunU) % 1) + 1) % 1 * width);
    const out = new data.constructor(data.length);
    for (let y = 0; y < height; y++) {
      const row = y * width * 4;
      out.set(data.subarray(row, row + (width - shift) * 4), row + shift * 4);
      out.set(data.subarray(row + (width - shift) * 4, row + width * 4), row);
    }
    // the sun/moon disc is capped: the CSM light supplies the direct light, so the
    // environment map must not add a second sun (half floats sort like integers)
    const cap = THREE.DataUtils.toHalfFloat(sky.cap);
    for (let i = 0; i < out.length; i++) if (out[i] > cap) out[i] = cap;
    if (sky.tint) gradeSky(out, width, height, sky);
    texture.image = { width, height, data: out };
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.userData.source = sky.url;
    texture.needsUpdate = true;
    const az = (sky.azimuth * Math.PI) / 180;
    const dir = (el) => new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    return { texture, sunDir: dir((sky.elevation * Math.PI) / 180), lightDir: dir((sky.lightElevation * Math.PI) / 180) };
  }

  get(id, map) {
    const texture = this.textures.get(`${id}/${map}`);
    if (!texture) throw new Error(`texture not loaded: ${id}/${map}`);
    return texture;
  }

  /** A clone sharing the image with its own repeat (tile size in metres for metre UVs). */
  tiled(id, map, tileU, tileV = tileU) {
    const t = this.get(id, map).clone();
    t.repeat.set(1 / tileU, 1 / tileV);
    t.userData.source = this.get(id, map).userData.source;
    t.needsUpdate = true;
    return t;
  }

  /** Texture array built from the decoded pixels of the listed files. */
  array(ids, map, size = 1024) {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = new Uint8Array(size * size * 4 * ids.length);
    ids.forEach((id, layer) => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(this.get(id, map).image, 0, 0, size, size);
      data.set(ctx.getImageData(0, 0, size, size).data, layer * size * size * 4);
    });
    const texture = new THREE.DataArrayTexture(data, size, size, ids.length);
    texture.colorSpace = map === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = this.anisotropy;
    texture.userData.sources = ids.map((id) => this.get(id, map).userData.source);
    texture.needsUpdate = true;
    return texture;
  }
}
