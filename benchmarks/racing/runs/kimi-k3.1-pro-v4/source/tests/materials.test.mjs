import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';
import { MaterialLibrary } from '../src/rendering/MaterialLibrary.js';

const root = new URL('../', import.meta.url);
const readManifest = async () => JSON.parse(await readFile(new URL('assets/textures/manifest.json', root), 'utf8'));

test('all primary PBR sets are local file-backed albedo/normal pairs at required resolution', async () => {
  const manifest = await readManifest();
  for (const set of Object.values(manifest)) {
    for (const key of ['diffuse', 'normal']) {
      assert.match(set[key], /^\.\/assets\/textures\//, `${set.id} ${key} is a local file`);
      const metadata = await sharp(fileURLToPath(new URL(set[key].slice(2), root))).metadata();
      assert.ok(metadata.width >= 1024 && metadata.height >= 1024, `${set.id} ${key} is at least 1024²`);
    }
    assert.equal(set.license, 'CC0');
    assert.ok(['Poly Haven', 'ambientCG'].includes(set.source));
  }
});

test('road asphalt is at least 2048 square and configured for 8x anisotropy', async () => {
  const manifest = await readManifest();
  const asphalt = manifest.asphalt;
  for (const key of ['diffuse', 'normal', 'roughness']) {
    const metadata = await sharp(fileURLToPath(new URL(asphalt[key].slice(2), root))).metadata();
    assert.ok(metadata.width >= 2048 && metadata.height >= 2048);
  }
  assert.ok(asphalt.anisotropy >= 8);
});

test('no primary PBR texture uses generated Canvas/DataTexture sources', async () => {
  const manifest = await readManifest();
  for (const set of Object.values(manifest)) assert.equal(set.generated, false);
});

test('material loading does not pass undefined AO maps to Three.js', async () => {
  const manifest = await readManifest(), warnings = [];
  const originalFetch = globalThis.fetch, originalLoad = THREE.TextureLoader.prototype.loadAsync, originalWarn = console.warn;
  globalThis.fetch = async () => ({ ok: true, json: async () => manifest });
  THREE.TextureLoader.prototype.loadAsync = async path => {
    const texture = new THREE.Texture({ width: 1024, height: 1024 }); texture.name = path; return texture;
  };
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const library = new MaterialLibrary();
    await library.load({ capabilities: { getMaxAnisotropy: () => 16 } });
    assert.equal(warnings.filter(line => line.includes("parameter 'aoMap' has value of undefined")).length, 0, warnings.join('\n'));
    const forest = library.materials.forestFloor;
    assert.equal(forest.userData.triplanar, true, 'steep ravine walls still use planar terrain UVs');
    const shader = { vertexShader: '#include <begin_vertex>', fragmentShader: '#include <map_fragment>' };
    forest.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /vTerrainWorld/);
    assert.match(shader.fragmentShader, /terrainX.*terrainY.*terrainZ/s);
  } finally {
    globalThis.fetch = originalFetch; THREE.TextureLoader.prototype.loadAsync = originalLoad; console.warn = originalWarn;
  }
});
