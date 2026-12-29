import * as THREE from 'three';
import type { Track } from '../track';
import type { Terrain } from '../terrain';
import type { AssetLibrary } from '../../core/assets';
import type { ObstacleRecord } from '../../types';
import { SeededRng } from '../../core/rng';

export interface Z4Result {
  group: THREE.Group;
  obstacles: ObstacleRecord[];
  propCount: number;
  treeSpecies: number;
  foliageUniforms: Array<Record<string, THREE.IUniform>>;
  nightLights: THREE.PointLight[];
  nightEmissives: THREE.MeshStandardMaterial[];
}

/**
 * Shared Foliage Material Factory with:
 * - Real scanned CC0 ambientCG alpha-cutout botanical leaf/needle/grass texture (alpha baked in RGBA!)
 * - Warm Golden Hour BACKLIGHT TRANSLUCENCY approximation (Ref 10!)
 * - Subtle vertex wind sway
 * - CustomDepthMaterial so shadows cast real crisp leaf cutouts!
 */
function createFoliageMaterial(
  tex: THREE.Texture,
  tintHex: string,
  windAmp: number,
  translucency: number,
  uniformBucket: Array<Record<string, THREE.IUniform>>,
  normalTex?: THREE.Texture
): { mat: THREE.MeshStandardMaterial; depthMat: THREE.MeshDepthMaterial } {
  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.36, 0.16, -0.92).normalize() },
    uBacklightColor: { value: new THREE.Color('#ffcf78') },
    uTranslucency: { value: translucency },
    uWindAmp: { value: windAmp },
  };
  uniformBucket.push(uniforms);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    normalMap: normalTex,
    color: new THREE.Color(tintHex),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nuniform float uWindAmp;\nvarying vec3 vFolWorldPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float sway = sin(uTime * 1.45 + (position.x + position.z) * 0.9) * uWindAmp * clamp(uv.y, 0.0, 1.0);
        transformed.x += sway;
        transformed.z += sway * 0.55;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvFolWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uSunDir;\nuniform vec3 uBacklightColor;\nuniform float uTranslucency;\nvarying vec3 vFolWorldPos;`)
      .replace('#include <opaque_fragment>', `
        // Warm Golden Hour backlight translucency glow through leaves/fronds (Ref 10!)
        vec3 viewDirW = normalize(cameraPosition - vFolWorldPos);
        float back = pow(clamp(dot(viewDirW, -normalize(uSunDir)), 0.0, 1.0), 2.8);
        outgoingLight += diffuseColor.rgb * uBacklightColor * back * uTranslucency;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `costa-aurelia-foliage-${windAmp.toFixed(2)}-${translucency.toFixed(2)}`;

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
  });
  return { mat, depthMat };
}

/** Smooth radial normals pointing outward from canopy centroid so cards shade as soft organic volumes! */
function applyRadialNormals(geom: THREE.BufferGeometry, centerY: number): void {
  const pos = geom.getAttribute('position');
  const norm = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i) - centerY, pos.getZ(i));
    v.y *= 1.15;
    if (v.lengthSq() < 1e-4) v.set(0, 1, 0);
    else v.normalize();
    norm[i * 3 + 0] = v.x;
    norm[i * 3 + 1] = v.y;
    norm[i * 3 + 2] = v.z;
  }
  geom.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
}

function mergeGeoms(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertCount = 0;
  let idxCount = 0;
  for (const g of list) {
    vertCount += g.getAttribute('position').count;
    idxCount += g.index ? g.index.count : g.getAttribute('position').count;
  }
  const pos = new Float32Array(vertCount * 3);
  const nrm = new Float32Array(vertCount * 3);
  const uv = new Float32Array(vertCount * 2);
  const idx = new Uint32Array(idxCount);
  let vOff = 0, iOff = 0;
  for (const g of list) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      pos[(vOff + i) * 3] = p.getX(i); pos[(vOff + i) * 3 + 1] = p.getY(i); pos[(vOff + i) * 3 + 2] = p.getZ(i);
      nrm[(vOff + i) * 3] = n ? n.getX(i) : 0; nrm[(vOff + i) * 3 + 1] = n ? n.getY(i) : 1; nrm[(vOff + i) * 3 + 2] = n ? n.getZ(i) : 0;
      uv[(vOff + i) * 2] = u ? u.getX(i) : 0; uv[(vOff + i) * 2 + 1] = u ? u.getY(i) : 0;
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) idx[iOff + i] = g.index.getX(i) + vOff;
      iOff += g.index.count;
    } else {
      for (let i = 0; i < p.count; i++) idx[iOff + i] = vOff + i;
      iOff += p.count;
    }
    vOff += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

/** Builds arched leaf/frond cluster card geometry using real scanned botanical UV cutouts */
function buildCard(w: number, h: number, bend: number, tx: number, ty: number, tz: number, rx: number, ry: number, rz: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 3, 4);
  g.translate(0, h * 0.5, 0);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = y / Math.max(0.01, h);
    p.setZ(i, p.getZ(i) - bend * t * t);
  }
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(tx, ty, tz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)
  );
  g.applyMatrix4(m);
  g.computeVertexNormals();
  return g;
}

/**
 * Builds Z4 Coastal Woods & Descent + Multi-Species Mediterranean Flora across ALL zones +
 * Iconic 4-Arch Coastal Stone Viaduct Bridge (128.5m, anchored seamlessly into terrain!).
 */
export function buildZ4WoodsAndFlora(track: Track, terrain: Terrain, assets: AssetLibrary): Z4Result {
  const group = new THREE.Group();
  group.name = 'zone_z4_woods_and_flora';
  const rng = new SeededRng(track.data.seed + 404);
  const obstacles: ObstacleRecord[] = [];
  const foliageUniforms: Array<Record<string, THREE.IUniform>> = [];
  const nightLights: THREE.PointLight[] = [];
  const nightEmissives: THREE.MeshStandardMaterial[] = [];
  let propCount = 0;

  const barkMat = new THREE.MeshStandardMaterial({
    map: assets.textures.bark.albedo, normalMap: assets.textures.bark.normal, roughness: 0.94, color: '#8f745c',
  });
  const pineBarkMat = new THREE.MeshStandardMaterial({
    map: assets.textures.pine_bark.albedo, normalMap: assets.textures.pine_bark.normal, roughness: 0.94, color: '#9a785c',
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: assets.textures.stone_wall.albedo, normalMap: assets.textures.stone_wall.normal, roughnessMap: assets.textures.stone_wall.rough,
    color: '#d4c9b6', roughness: 0.88, side: THREE.DoubleSide,
  });

  // Alpha-cutout foliage materials w/ backlight translucency & wind sway!
  const pineLeaf = createFoliageMaterial(assets.foliage.needles_green.albedo, '#426634', 0.06, 1.35, foliageUniforms, assets.foliage.needles_green.normal);
  const oliveLeaf = createFoliageMaterial(assets.foliage.olive_leaf.albedo, '#6c8256', 0.08, 1.15, foliageUniforms, assets.foliage.olive_leaf.normal);
  const palmLeaf = createFoliageMaterial(assets.foliage.needles_green.albedo, '#507634', 0.14, 1.65, foliageUniforms, assets.foliage.needles_green.normal);
  const cypressLeaf = createFoliageMaterial(assets.foliage.needles_green.albedo, '#2e4d29', 0.05, 0.90, foliageUniforms, assets.foliage.needles_green.normal);
  const shrubLeaf = createFoliageMaterial(assets.foliage.shrub_leaf.albedo, '#5c703c', 0.06, 1.05, foliageUniforms, assets.foliage.shrub_leaf.normal);
  const grassLeaf = createFoliageMaterial(assets.foliage.grass_tuft.albedo, '#6f7a3f', 0.10, 1.20, foliageUniforms, assets.foliage.grass_tuft.normal);

  // ---- SPECIES 1: STONE PINE (tall curved trunk + umbrella crown of needle sprays) ----
  const pineTrunkParts: THREE.BufferGeometry[] = [];
  const pineCrownParts: THREE.BufferGeometry[] = [];
  {
    const mainT = new THREE.CylinderGeometry(0.24, 0.44, 7.6, 8, 4); mainT.translate(0, 3.8, 0);
    const tp = mainT.getAttribute('position');
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      tp.setX(i, tp.getX(i) + Math.sin(y * 0.25) * 0.35);
    }
    mainT.computeVertexNormals();
    pineTrunkParts.push(mainT);
    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + 0.3;
      const limb = new THREE.CylinderGeometry(0.09, 0.18, 3.4, 6);
      limb.translate(0, 1.7, 0);
      limb.rotateZ(-0.68); limb.rotateY(ang); limb.translate(0.2, 6.2, 0);
      pineTrunkParts.push(limb);
      // Umbrella canopy cluster cards
      for (let c = 0; c < 6; c++) {
        const ca = ang + (c - 2.5) * 0.42;
        pineCrownParts.push(buildCard(3.8, 3.2, 0.65, Math.cos(ca) * 2.2, 7.4 + (c % 2) * 0.85, Math.sin(ca) * 2.2, 0.92 + (c % 3) * 0.18, ca, 0.12));
      }
    }
    // Crown center fill
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      pineCrownParts.push(buildCard(4.2, 3.4, 0.55, Math.cos(ka) * 1.1, 8.6, Math.sin(ka) * 1.1, 1.08, ka, 0));
    }
  }
  const pineTrunkGeo = mergeGeoms(pineTrunkParts);
  const pineCrownGeo = mergeGeoms(pineCrownParts);
  applyRadialNormals(pineCrownGeo, 8.0);

  // ---- SPECIES 2: OLIVE TREE (gnarled twisting split trunk + airy silver-green crown) ----
  const oliveTrunkParts: THREE.BufferGeometry[] = [];
  const oliveCrownParts: THREE.BufferGeometry[] = [];
  {
    const base = new THREE.CylinderGeometry(0.22, 0.38, 2.3, 8); base.translate(0, 1.15, 0);
    oliveTrunkParts.push(base);
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const br = new THREE.CylinderGeometry(0.08, 0.16, 2.2, 6);
      br.translate(0, 1.1, 0); br.rotateZ(-0.55); br.rotateY(a); br.translate(0, 1.9, 0);
      oliveTrunkParts.push(br);
      for (let c = 0; c < 6; c++) {
        const ca = a + c * 0.9;
        oliveCrownParts.push(buildCard(2.4, 2.2, 0.45, Math.cos(a) * 1.3 + (c % 2 - 0.5) * 0.9, 2.8 + (c % 3) * 0.5, Math.sin(a) * 1.3, 0.55 + (c % 3) * 0.25, ca, 0.2));
      }
    }
  }
  const oliveTrunkGeo = mergeGeoms(oliveTrunkParts);
  const oliveCrownGeo = mergeGeoms(oliveCrownParts);
  applyRadialNormals(oliveCrownGeo, 3.4);

  // ---- SPECIES 3: COASTAL PALM (curved ringed trunk + 14 lush arched pinnate fronds from evergreen LeafSet019!) ----
  const palmTrunkParts: THREE.BufferGeometry[] = [];
  const palmCrownParts: THREE.BufferGeometry[] = [];
  {
    const pT = new THREE.CylinderGeometry(0.18, 0.34, 9.2, 9, 10); pT.translate(0, 4.6, 0);
    const tp = pT.getAttribute('position');
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i);
      const t = y / 9.2;
      tp.setX(i, tp.getX(i) + Math.pow(t, 1.8) * 1.45);
    }
    pT.computeVertexNormals();
    palmTrunkParts.push(pT);
    // Use middle-bottom lush spray UV region (horizontal spray -> rotated 90° so stem runs cleanly base->tip!)
    const addPalmFrond = (yaw: number, pitchTilt: number, len: number, width: number, droop: number) => {
      const g = new THREE.PlaneGeometry(width, len, 2, 6);
      g.translate(0, len * 0.5, 0);
      const p = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const t = y / len;
        p.setZ(i, p.getZ(i) - droop * t * t);
        // Subtle V-fold along midrib for realistic 3D palm frond volume!
        p.setZ(i, p.getZ(i) + Math.abs(p.getX(i)) * 0.22);
        // Rotate UV so LeafSet019 horizontal feathered spray (u: 0.04..0.96, v: 0.02..0.33) aligns base->tip along Y!
        const origU = uv.getX(i);
        const origV = uv.getY(i);
        uv.setXY(i, 0.94 - origV * 0.88, 0.03 + origU * 0.28);
      }
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(1.45, 9.05, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchTilt, yaw, 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1)
      );
      g.applyMatrix4(m);
      g.computeVertexNormals();
      palmCrownParts.push(g);
    };
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.16;
      const tier = i % 3;
      if (tier === 0) addPalmFrond(a, 0.85, 4.4, 2.05, 1.35);
      else if (tier === 1) addPalmFrond(a, 1.32, 5.1, 2.25, 2.05);
      else addPalmFrond(a, 1.72, 4.9, 2.15, 2.45);
    }
  }
  const palmTrunkGeo = mergeGeoms(palmTrunkParts);
  const palmCrownGeo = mergeGeoms(palmCrownParts);
  applyRadialNormals(palmCrownGeo, 9.0);

  // ---- SPECIES 4: MEDITERRANEAN CYPRESS (slender layered evergreen sprigs — NOT a cone!) ----
  const cypTrunkGeo = new THREE.CylinderGeometry(0.10, 0.24, 9.8, 7).translate(0, 4.9, 0);
  const cypCrownParts: THREE.BufferGeometry[] = [];
  for (let tier = 0; tier < 10; tier++) {
    const t = tier / 9;
    const rad = Math.sin(t * Math.PI * 0.92 + 0.15) * 0.92 + 0.18;
    const y = 1.4 + t * 8.4;
    const count = 4;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + tier * 0.6;
      cypCrownParts.push(buildCard(1.35 * (0.55 + rad * 0.6), 2.1, 0.25, Math.cos(a) * rad * 0.55, y, Math.sin(a) * rad * 0.55, 0.22, a, 0));
    }
  }
  const cypCrownGeo = mergeGeoms(cypCrownParts);
  applyRadialNormals(cypCrownGeo, 5.5);

  // ---- SHRUBS & COASTAL GRASS TUFTS (multi-strata groundcover!) ----
  const shrubParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    shrubParts.push(buildCard(1.5, 1.35, 0.3, Math.cos(a) * 0.35, 0.0, Math.sin(a) * 0.35, 0.45 + (i % 2) * 0.25, a, 0));
  }
  const shrubGeo = mergeGeoms(shrubParts);
  applyRadialNormals(shrubGeo, 0.6);

  const grassParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    grassParts.push(buildCard(0.95, 0.95, 0.22, 0, -0.04, 0, 0.18, a, 0));
  }
  const grassGeo = mergeGeoms(grassParts);
  applyRadialNormals(grassGeo, 0.4);

  // Deterministic organic multi-strata scattering across Z1, Z2, Z3 outskirts, and lush Z4 Woods!
  const pineM: THREE.Matrix4[] = [];
  const oliveM: THREE.Matrix4[] = [];
  const palmM: THREE.Matrix4[] = [];
  const cypM: THREE.Matrix4[] = [];
  const shrubM: THREE.Matrix4[] = [];
  const grassM: THREE.Matrix4[] = [];

  const pushMatrix = (arr: THREE.Matrix4[], x: number, y: number, z: number, scale: number, yaw: number) => {
    arr.push(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      new THREE.Vector3(scale, scale, scale)
    ));
  };

  for (let s = 0; s < track.totalLength; s += 4.2) {
    const f = track.getFrameAtS(s);
    if (f.onBridge) continue;
    const hw = f.width * 0.5;

    for (const side of [-1, 1]) {
      if (f.zone === 'Z1') {
        // Coastal palms lining Z1 waterfront & dunes (Ref 01!)
        if (side === -1 && Math.floor(s) % 24 < 4.2) {
          const lat = -(hw + rng.range(6.8, 12.0));
          const p = f.position.clone().addScaledVector(f.right, lat);
          const gy = terrain.sampleHeight(p.x, p.z);
          if (gy > 1.2) {
            pushMatrix(palmM, p.x, gy, p.z, rng.range(0.95, 1.32), rng.range(0, 6.28));
            obstacles.push({ kind: 'tree', x: p.x, z: p.z, y: gy, radius: 0.45, height: 10, s, absLat: Math.abs(lat) });
          }
        }
        // Inland backdrop stone pines & dune grasses
        if (side === 1 && rng.next() < 0.72) {
          const lat = hw + rng.range(7.0, 26.0);
          const p = f.position.clone().addScaledVector(f.right, lat);
          const gy = terrain.sampleHeight(p.x, p.z);
          if (gy > 2.2) {
            const pick = rng.next();
            if (pick < 0.45) pushMatrix(palmM, p.x, gy, p.z, rng.range(0.85, 1.25), rng.range(0, 6.28));
            else if (pick < 0.8) pushMatrix(pineM, p.x, gy, p.z, rng.range(0.85, 1.3), rng.range(0, 6.28));
            else pushMatrix(cypM, p.x, gy, p.z, rng.range(0.9, 1.25), rng.range(0, 6.28));
            obstacles.push({ kind: 'tree', x: p.x, z: p.z, y: gy, radius: 0.45, height: 10, s, absLat: Math.abs(lat) });
          }
        }
        // Coastal dune grass & shrubs
        for (let g = 0; g < 3; g++) {
          const gLat = side * (hw + rng.range(3.8, 16.0));
          const gp = f.position.clone().addScaledVector(f.right, gLat);
          const gy = terrain.sampleHeight(gp.x, gp.z);
          if (gy > 0.7) {
            pushMatrix(grassM, gp.x, gy, gp.z, rng.range(0.85, 1.5), rng.range(0, 6.28));
            if (g === 0 && rng.next() < 0.45) pushMatrix(shrubM, gp.x, gy, gp.z, rng.range(0.65, 1.15), rng.range(0, 6.28));
          }
        }
      } else if (f.zone === 'Z2') {
        // Maquis shrubs & dry Mediterranean grasses clinging to cliff ledges
        const gLat = side * (hw + rng.range(5.2, 22.0));
        const gp = f.position.clone().addScaledVector(f.right, gLat);
        const gy = terrain.sampleHeight(gp.x, gp.z);
        if (gy > 4.0) {
          pushMatrix(shrubM, gp.x, gy, gp.z, rng.range(0.75, 1.35), rng.range(0, 6.28));
          pushMatrix(grassM, gp.x, gy, gp.z, rng.range(0.8, 1.35), rng.range(0, 6.28));
          if (side === 1 && rng.next() < 0.4) {
            const tp = f.position.clone().addScaledVector(f.right, hw + rng.range(18, 38));
            const tgy = terrain.sampleHeight(tp.x, tp.z);
            pushMatrix(rng.next() < 0.5 ? oliveM : pineM, tp.x, tgy, tp.z, rng.range(0.8, 1.2), rng.range(0, 6.28));
          }
        }
      } else if (f.zone === 'Z3') {
        // Cypresses framing village skyline & plaza outskirts!
        if (Math.floor(s) % 16 < 4.2 && rng.next() < 0.65) {
          const tLat = side * (hw + rng.range(13.5, 22.0));
          const tp = f.position.clone().addScaledVector(f.right, tLat);
          const gy = terrain.sampleHeight(tp.x, tp.z);
          if (gy > 5) {
            pushMatrix(rng.next() < 0.55 ? cypM : oliveM, tp.x, gy, tp.z, rng.range(0.85, 1.25), rng.range(0, 6.28));
          }
        }
      } else if (f.zone === 'Z4') {
        // DENSE MULTI-STRATA COASTAL WOODS (Refs 08, 09, 10!) — tall canopy + olives + cypress + dense shrubs + grass!
        for (let tier = 0; tier < 3; tier++) {
          const lat = side * (hw + (tier === 0 ? rng.range(5.8, 13.0) : tier === 1 ? rng.range(13.5, 26.0) : rng.range(26.5, 48.0)));
          const p = f.position.clone().addScaledVector(f.right, lat);
          const gy = terrain.sampleHeight(p.x, p.z);
          if (gy < 2.2) continue;
          const nearChk = track.nearestXZ(p.x, p.z);
          if (nearChk.absLat - nearChk.frame.width * 0.5 < 5.0) continue;

          const sp = rng.next();
          if (sp < 0.44) pushMatrix(pineM, p.x, gy, p.z, rng.range(0.88, 1.38), rng.range(0, 6.28));
          else if (sp < 0.72) pushMatrix(oliveM, p.x, gy, p.z, rng.range(0.9, 1.35), rng.range(0, 6.28));
          else if (sp < 0.88) pushMatrix(cypM, p.x, gy, p.z, rng.range(0.88, 1.32), rng.range(0, 6.28));
          else pushMatrix(palmM, p.x, gy, p.z, rng.range(0.85, 1.18), rng.range(0, 6.28));

          if (tier === 0) {
            obstacles.push({ kind: 'tree', x: p.x, z: p.z, y: gy, radius: 0.48, height: 10, s, absLat: Math.abs(lat) });
          }
        }
        // Dense organic shrub + grass understory right to road verge (zero bare ground!)
        for (let k = 0; k < 4; k++) {
          const gl = side * (hw + rng.range(2.6, 18.0));
          const gp = f.position.clone().addScaledVector(f.right, gl);
          const gy = terrain.sampleHeight(gp.x, gp.z);
          if (gy < 1.8) continue;
          if (k < 2) pushMatrix(shrubM, gp.x, gy, gp.z, rng.range(0.85, 1.55), rng.range(0, 6.28));
          pushMatrix(grassM, gp.x, gy, gp.z, rng.range(0.95, 1.65), rng.range(0, 6.28));
        }
      }
    }
  }

  function addSpecies(name: string, trunkGeo: THREE.BufferGeometry, crownGeo: THREE.BufferGeometry, tMat: THREE.Material, cMatObj: { mat: THREE.MeshStandardMaterial; depthMat: THREE.MeshDepthMaterial }, mats: THREE.Matrix4[]) {
    if (mats.length === 0) return;
    const tInst = new THREE.InstancedMesh(trunkGeo, tMat, mats.length);
    const cInst = new THREE.InstancedMesh(crownGeo, cMatObj.mat, mats.length);
    cInst.customDepthMaterial = cMatObj.depthMat;
    mats.forEach((m, i) => {
      tInst.setMatrixAt(i, m);
      cInst.setMatrixAt(i, m);
    });
    tInst.castShadow = true; tInst.receiveShadow = true;
    cInst.castShadow = true; cInst.receiveShadow = true;
    tInst.name = `${name}_trunks`;
    cInst.name = `${name}_canopies`;
    group.add(tInst, cInst);
  }

  addSpecies('stone_pine', pineTrunkGeo, pineCrownGeo, pineBarkMat, pineLeaf, pineM);
  addSpecies('olive_tree', oliveTrunkGeo, oliveCrownGeo, barkMat, oliveLeaf, oliveM);
  addSpecies('coastal_palm', palmTrunkGeo, palmCrownGeo, pineBarkMat, palmLeaf, palmM);
  addSpecies('mediterranean_cypress', cypTrunkGeo, cypCrownGeo, barkMat, cypressLeaf, cypM);

  if (shrubM.length > 0) {
    const shInst = new THREE.InstancedMesh(shrubGeo, shrubLeaf.mat, shrubM.length);
    shInst.customDepthMaterial = shrubLeaf.depthMat;
    shInst.name = 'maquis_shrubs';
    shrubM.forEach((m, i) => shInst.setMatrixAt(i, m));
    shInst.castShadow = true; shInst.receiveShadow = true;
    group.add(shInst);
  }
  if (grassM.length > 0) {
    const grInst = new THREE.InstancedMesh(grassGeo, grassLeaf.mat, grassM.length);
    grInst.name = 'coastal_grass_tufts';
    grassM.forEach((m, i) => grInst.setMatrixAt(i, m));
    grInst.receiveShadow = true;
    group.add(grInst);
  }

  // ---- 4-ARCH COASTAL STONE VIADUCT BRIDGE (128.5m, anchored seamlessly into terrain! Ref 14!) ----
  const bStart = track.data.bridge.startS;
  const bEnd = track.data.bridge.endS;
  const archCount = track.data.bridge.archCount;
  const spanLen = (bEnd - bStart) / archCount;

  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'coastal_stone_bridge';
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: '#fff4da', emissive: '#ffad45', emissiveIntensity: 0.25, roughness: 0.2,
  });
  nightEmissives.push(lampGlobeMat);

  // Solid underside deck + cornice + parapet walls following the EXACT road spline!
  for (let s = bStart - 6; s <= bEnd + 6; s += 3.0) {
    const f = track.getFrameAtS(s);
    const yaw = Math.atan2(-f.tangent.x, -f.tangent.z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(f.width + 1.8, 1.35, 3.35), stoneMat);
    deck.position.copy(f.position).add(new THREE.Vector3(0, -0.72, 0));
    deck.rotation.y = yaw;
    deck.castShadow = true; deck.receiveShadow = true;
    bridgeGroup.add(deck);

    for (const side of [-1, 1]) {
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.12, 3.35), stoneMat);
      const pw = f.position.clone().addScaledVector(f.right, side * (f.width * 0.5 + 0.55));
      pWall.position.set(pw.x, f.position.y + 0.58, pw.z);
      pWall.rotation.y = yaw;
      pWall.castShadow = true; pWall.receiveShadow = true;
      bridgeGroup.add(pWall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 3.4), stoneMat);
      cap.position.set(pw.x, f.position.y + 1.18, pw.z);
      cap.rotation.y = yaw;
      bridgeGroup.add(cap);
    }
    propCount += 2;
  }

  // Deep masonry bridge piers grounded strictly below ravine floor + vaulted stone arch spandrels!
  for (let i = 0; i <= archCount; i++) {
    const s = bStart + i * spanLen;
    const f = track.getFrameAtS(s);
    const yaw = Math.atan2(-f.tangent.x, -f.tangent.z);
    const gy = Math.min(terrain.sampleHeight(f.position.x, f.position.z), track.seaLevel - 1.5);
    const pierH = Math.max(4, f.position.y - gy + 3.0);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(f.width + 2.6, pierH, 4.4), stoneMat);
    pier.position.set(f.position.x, gy + pierH * 0.5 - 2.5, f.position.z);
    pier.rotation.y = yaw;
    pier.castShadow = true; pier.receiveShadow = true;
    bridgeGroup.add(pier);

    // Bridge lamps atop piers
    for (const side of [-1, 1]) {
      const lp = f.position.clone().addScaledVector(f.right, side * (f.width * 0.5 + 0.55));
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.6, 8), new THREE.MeshStandardMaterial({ color: '#1d2228', metalness: 0.7, roughness: 0.4 }));
      post.position.set(lp.x, f.position.y + 2.9, lp.z);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), lampGlobeMat);
      gl.position.set(lp.x, f.position.y + 4.8, lp.z);
      bridgeGroup.add(post, gl);
      if (side === 1 && i === 2) {
        const pl = new THREE.PointLight('#ffb85a', 0, 55, 1.35);
        pl.position.set(lp.x, f.position.y + 4.8, lp.z);
        bridgeGroup.add(pl);
        nightLights.push(pl);
      }
    }

    // SOLID OPEN-VAULT STONE ARCH SPANDREL (explicit front/back faces + curved soffit — zero missing spandrel walls!)
    if (i < archCount) {
      const f0 = track.getFrameAtS(s);
      const f1 = track.getFrameAtS(s + spanLen);
      const chord = f1.position.clone().sub(f0.position);
      const horizLen = Math.hypot(chord.x, chord.z);
      const halfLen = horizLen * 0.5;
      const archR = Math.min(halfLen * 0.78, 9.0);
      const topY = 0.25;
      const springY = -archR - 0.75;
      const hwB = (f0.width + 1.6) * 0.5;
      const segs = 22;

      const ap: number[] = [];
      const auv: number[] = [];
      const aidx: number[] = [];
      // For each angle from PI (left pier) to 0 (right pier), emit solid spandrel column from arch curve UP to topY!
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const sx = sideIdx === 0 ? -hwB : hwB;
        const baseV = ap.length / 3;
        for (let k = 0; k <= segs; k++) {
          const t = k / segs;
          const ang = Math.PI * (1 - t);
          const zCurve = Math.cos(ang) * archR;
          const yCurve = springY + Math.sin(ang) * archR;
          ap.push(sx, yCurve, zCurve);
          ap.push(sx, topY, zCurve);
          auv.push(zCurve * 0.2, yCurve * 0.2, zCurve * 0.2, topY * 0.2);
        }
        // Left & right solid vertical corner flanks filling pier edge (-halfLen.. -archR) and (+archR.. +halfLen)
        const flank = (z0: number, z1: number) => {
          const fb = ap.length / 3;
          ap.push(sx, springY, z0, sx, topY, z0, sx, springY, z1, sx, topY, z1);
          auv.push(z0 * 0.2, springY * 0.2, z0 * 0.2, topY * 0.2, z1 * 0.2, springY * 0.2, z1 * 0.2, topY * 0.2);
          if (sideIdx === 1) aidx.push(fb, fb + 2, fb + 1, fb + 1, fb + 2, fb + 3);
          else aidx.push(fb, fb + 1, fb + 2, fb + 1, fb + 3, fb + 2);
        };
        flank(-halfLen, -archR);
        flank(archR, halfLen);

        for (let k = 0; k < segs; k++) {
          const a = baseV + k * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          if (sideIdx === 1) aidx.push(a, c, b, b, c, d);
          else aidx.push(a, b, c, b, d, c);
        }
      }
      // Curved vault underside connecting left (-hwB) and right (+hwB) arch rings
      const vBase = ap.length / 3;
      for (let k = 0; k <= segs; k++) {
        const ang = Math.PI * (1 - k / segs);
        const zc = Math.cos(ang) * archR;
        const yc = springY + Math.sin(ang) * archR;
        ap.push(-hwB, yc, zc, hwB, yc, zc);
        auv.push(0, k * 0.25, hwB * 0.35, k * 0.25);
      }
      for (let k = 0; k < segs; k++) {
        const a = vBase + k * 2;
        aidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }

      const archGeo = new THREE.BufferGeometry();
      archGeo.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3));
      archGeo.setAttribute('uv', new THREE.Float32BufferAttribute(auv, 2));
      archGeo.setIndex(aidx);
      archGeo.computeVertexNormals();
      const archMesh = new THREE.Mesh(archGeo, stoneMat);
      archMesh.position.set(
        (f0.position.x + f1.position.x) * 0.5,
        (f0.position.y + f1.position.y) * 0.5 - 0.85,
        (f0.position.z + f1.position.z) * 0.5
      );
      archMesh.rotation.y = Math.atan2(chord.x, chord.z);
      archMesh.castShadow = true; archMesh.receiveShadow = true;
      bridgeGroup.add(archMesh);
    }
  }
  group.add(bridgeGroup);

  // Add roadside wooden kilometer/delineator posts along Z4
  for (let s = track.data.zones.Z4.startS; s < track.totalLength; s += 16) {
    if (track.isOnBridge(s)) continue;
    const f = track.getFrameAtS(s);
    for (const side of [-1, 1]) {
      const dp = f.position.clone().addScaledVector(f.right, side * (f.width * 0.5 + 1.7));
      const gy = terrain.sampleHeight(dp.x, dp.z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.7 }));
      post.position.set(dp.x, gy + 0.42, dp.z);
      group.add(post);
      propCount++;
    }
  }

  return { group, obstacles, propCount, treeSpecies: 4, foliageUniforms, nightLights, nightEmissives };
}
