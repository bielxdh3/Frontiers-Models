import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export interface PbrTextureSet {
  albedo: THREE.Texture;
  normal: THREE.Texture;
  rough?: THREE.Texture;
  ao?: THREE.Texture;
  sourcePath: string;
  width: number;
  height: number;
}

export interface FoliageAtlas {
  albedo: THREE.Texture; // RGBA with baked alpha cutout!
  normal?: THREE.Texture;
  rough?: THREE.Texture;
  sourcePath: string;
}

export interface AssetLibrary {
  textures: Record<
    | 'asphalt'
    | 'sand'
    | 'cliff'
    | 'rock'
    | 'plaster_cream'
    | 'plaster_weathered'
    | 'stone_wall'
    | 'roof_tile'
    | 'cobblestone'
    | 'terrain_grass'
    | 'forest_floor'
    | 'bark'
    | 'pine_bark'
    | 'wood'
    | 'rubber',
    PbrTextureSet
  >;
  foliage: Record<
    | 'needles_green'
    | 'branch_leaf'
    | 'olive_leaf'
    | 'shrub_leaf'
    | 'grass_tuft'
    | 'palm_frond'
    | 'maquis'
    | 'ivy_leaf'
    | 'plant_green',
    FoliageAtlas
  >;
  hdris: {
    golden_hour: THREE.DataTexture;
    night: THREE.DataTexture;
  };
  maxAnisotropy: number;
  auditEntries: Array<{ name: string; path: string; width: number; height: number; hasNormal: boolean; anisotropy: number }>;
}

const TEX_NAMES = [
  'asphalt', 'sand', 'cliff', 'rock', 'plaster_cream', 'plaster_weathered',
  'stone_wall', 'roof_tile', 'cobblestone', 'terrain_grass', 'forest_floor',
  'bark', 'pine_bark', 'wood', 'rubber',
] as const;

const FOL_NAMES = [
  'needles_green', 'branch_leaf', 'olive_leaf', 'shrub_leaf',
  'grass_tuft', 'palm_frond', 'maquis', 'ivy_leaf', 'plant_green',
] as const;

export async function loadAssets(
  renderer: THREE.WebGLRenderer,
  onProgress?: (pct: number, label: string) => void
): Promise<AssetLibrary> {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const texLoader = new THREE.TextureLoader();
  const rgbeLoader = new RGBELoader();

  const totalSteps = TEX_NAMES.length * 3 + FOL_NAMES.length + 2;
  let done = 0;
  const tick = (label: string) => {
    done++;
    onProgress?.(Math.min(100, Math.round((done / totalSteps) * 100)), label);
  };

  const loadTex = async (url: string, isSRGB: boolean, repeat = true, aniso = maxAnisotropy): Promise<THREE.Texture> => {
    const tex = await texLoader.loadAsync(url);
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(16, aniso);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  const loadOptional = async (url: string, isSRGB: boolean, repeat = true): Promise<THREE.Texture | undefined> => {
    try {
      return await loadTex(url, isSRGB, repeat);
    } catch {
      return undefined;
    }
  };

  const textures = {} as AssetLibrary['textures'];
  const auditEntries: AssetLibrary['auditEntries'] = [];

  // Load PBR texture sets in parallel batches
  await Promise.all(
    TEX_NAMES.map(async (name) => {
      const base = `./assets/textures/${name}`;
      const albedo = await loadTex(`${base}/albedo.jpg`, true, true, name === 'asphalt' ? 16 : 8);
      tick(`Texture: ${name} albedo`);
      const normal = await loadTex(`${base}/normal.jpg`, false, true, name === 'asphalt' ? 16 : 8);
      tick(`Texture: ${name} normal`);
      const rough = await loadOptional(`${base}/rough.jpg`, false, true);
      const ao = name === 'rubber' ? undefined : await loadOptional(`${base}/ao.jpg`, false, true);
      tick(`Texture: ${name} PBR maps`);
      const img = albedo.image as HTMLImageElement;
      textures[name] = {
        albedo, normal, rough, ao,
        sourcePath: `${base}/albedo.jpg`,
        width: img.naturalWidth || img.width || 0,
        height: img.naturalHeight || img.height || 0,
      };
      auditEntries.push({
        name,
        path: `${base}/albedo.jpg`,
        width: textures[name].width,
        height: textures[name].height,
        hasNormal: !!normal,
        anisotropy: albedo.anisotropy,
      });
    })
  );

  const foliage = {} as AssetLibrary['foliage'];
  await Promise.all(
    FOL_NAMES.map(async (name) => {
      const base = `./assets/foliage/${name}`;
      const albedo = await loadTex(`${base}/albedo.png`, true, false, 8);
      const normal = await loadOptional(`${base}/normal.png`, false, false);
      const rough = await loadOptional(`${base}/rough.png`, false, false);
      tick(`Foliage: ${name}`);
      const img = albedo.image as HTMLImageElement;
      foliage[name] = { albedo, normal, rough, sourcePath: `${base}/albedo.png` };
      auditEntries.push({
        name: `foliage_${name}`,
        path: `${base}/albedo.png`,
        width: img.naturalWidth || img.width || 0,
        height: img.naturalHeight || img.height || 0,
        hasNormal: !!normal,
        anisotropy: albedo.anisotropy,
      });
    })
  );

  const golden_hour = await rgbeLoader.loadAsync('./assets/hdri/golden_hour.hdr');
  golden_hour.mapping = THREE.EquirectangularReflectionMapping;
  tick('HDRI: Golden Hour');

  const night = await rgbeLoader.loadAsync('./assets/hdri/night.hdr');
  night.mapping = THREE.EquirectangularReflectionMapping;
  tick('HDRI: Night');

  return {
    textures,
    foliage,
    hdris: { golden_hour, night },
    maxAnisotropy: Math.min(16, maxAnisotropy),
    auditEntries,
  };
}
