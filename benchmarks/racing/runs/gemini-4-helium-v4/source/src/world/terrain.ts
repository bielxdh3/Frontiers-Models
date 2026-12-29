import * as THREE from 'three';
import type { Track } from './track';
import { clamp, fbm2D, lerp, smoothstep } from '../core/rng';
import type { AssetLibrary } from '../core/assets';

/**
 * Single Source of Truth Terrain Heightfield.
 * - Derived directly from the road spline (zero mismatches!)
 * - Carves seamlessly beneath Z1 shoreline into the Mediterranean seabed (y < 0)
 * - Carves Z2 sea-side cliff drop and raises inner stratified limestone cliff wall
 * - Carves Z4 coastal ravine directly beneath the stone viaduct bridge so the arches frame water/rocks
 * - Uses REAL scanned Poly Haven PBR textures + Triplanar projection on steep cliff faces!
 */
export class Terrain {
  public readonly minX = -320;
  public readonly maxX = 860;
  public readonly minZ = -740;
  public readonly maxZ = 820;
  public readonly segX = 280;
  public readonly segZ = 340;
  public readonly gridHeights: Float32Array;
  public readonly mesh: THREE.Mesh;
  private readonly track: Track;
  public usesTriplanar = true;

  constructor(track: Track, assets: AssetLibrary) {
    this.track = track;
    this.gridHeights = new Float32Array((this.segX + 1) * (this.segZ + 1));

    // Pre-compute base heightfield across the coastal basin
    for (let iz = 0; iz <= this.segZ; iz++) {
      const z = lerp(this.minZ, this.maxZ, iz / this.segZ);
      for (let ix = 0; ix <= this.segX; ix++) {
        const x = lerp(this.minX, this.maxX, ix / this.segX);
        this.gridHeights[iz * (this.segX + 1) + ix] = this.computeHeightRaw(x, z);
      }
    }

    // Final post-pass: clamp any grid height near road surface so bilinear terrain mesh NEVER pokes >0.02m!
    const bStart = this.track.data.bridge.startS;
    const bEnd = this.track.data.bridge.endS;
    for (let iz = 0; iz <= this.segZ; iz++) {
      const z = lerp(this.minZ, this.maxZ, iz / this.segZ);
      for (let ix = 0; ix <= this.segX; ix++) {
        const x = lerp(this.minX, this.maxX, ix / this.segX);
        const near = this.track.nearestXZ(x, z);
        if (near.frame.s > bStart + 2 && near.frame.s < bEnd - 2) continue;
        const hw = near.frame.width * 0.5;
        if (near.absLat <= hw + 4.8) {
          const roadY = near.frame.position.y + near.lateral * near.frame.right.y;
          this.gridHeights[iz * (this.segX + 1) + ix] = roadY - 0.08;
        }
      }
    }

    // Build Three.js mesh from the exact same gridHeights array!
    const geom = new THREE.BufferGeometry();
    const vertCount = (this.segX + 1) * (this.segZ + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    // Vertex color stores splat blend weights: R = sand, G = cliff/rock, B = forest floor, (remainder = grass)
    const colors = new Float32Array(vertCount * 3);

    for (let iz = 0; iz <= this.segZ; iz++) {
      const z = lerp(this.minZ, this.maxZ, iz / this.segZ);
      for (let ix = 0; ix <= this.segX; ix++) {
        const x = lerp(this.minX, this.maxX, ix / this.segX);
        const vi = iz * (this.segX + 1) + ix;
        const y = this.gridHeights[vi];
        positions[vi * 3 + 0] = x;
        positions[vi * 3 + 1] = y;
        positions[vi * 3 + 2] = z;
        uvs[vi * 2 + 0] = x / 18;
        uvs[vi * 2 + 1] = z / 18;
      }
    }

    const indices = new Uint32Array(this.segX * this.segZ * 6);
    let ptr = 0;
    for (let iz = 0; iz < this.segZ; iz++) {
      for (let ix = 0; ix < this.segX; ix++) {
        const a = iz * (this.segX + 1) + ix;
        const b = a + 1;
        const c = (iz + 1) * (this.segX + 1) + ix;
        const d = c + 1;
        indices[ptr++] = a;
        indices[ptr++] = c;
        indices[ptr++] = b;
        indices[ptr++] = b;
        indices[ptr++] = c;
        indices[ptr++] = d;
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(new THREE.BufferAttribute(indices, 1));
    geom.computeVertexNormals();

    // Compute vertex splat weights using actual computed normals & spline distance!
    const normAttr = geom.getAttribute('normal') as THREE.BufferAttribute;
    for (let iz = 0; iz <= this.segZ; iz++) {
      const z = lerp(this.minZ, this.maxZ, iz / this.segZ);
      for (let ix = 0; ix <= this.segX; ix++) {
        const x = lerp(this.minX, this.maxX, ix / this.segX);
        const vi = iz * (this.segX + 1) + ix;
        const y = this.gridHeights[vi];
        const ny = normAttr.getY(vi);
        const steepness = clamp((0.88 - ny) / 0.35, 0, 1);

        const near = this.track.nearestXZ(x, z);
        let sandW = 0;
        let rockW = steepness;
        let forestW = 0;

        // Shoreline beach sand below y=5.5m near sea/Z1
        const beachZone = smoothstep(6.2, 2.2, y);
        if (x < 130 && z < 440) {
          sandW = Math.max(sandW, beachZone * 0.96);
        } else {
          sandW = Math.max(sandW, smoothstep(2.4, -0.5, y) * 0.85);
        }
        // Smooth distance-feathered biome weights (no hard zone seam lines on overhead map!)
        if (near.frame.zone === 'Z1' && near.lateral < 0 && near.absLat < 50) {
          sandW = Math.max(sandW, smoothstep(46, 4, near.absLat) * smoothstep(8.0, 2.8, y));
        }
        // Z2 limestone cliffs & scree (smoothly blended by steepness + proximity)
        if (near.frame.zone === 'Z2') {
          const z2b = smoothstep(45, 8, near.absLat);
          rockW = Math.max(rockW, steepness * 1.0);
          if (near.lateral > 0 && near.absLat > 6) {
            rockW = Math.max(rockW, z2b * 0.65);
          }
        }
        // Z4 woods pine-needle/forest floor (smooth radial fade!)
        if (near.frame.zone === 'Z4' && y > 3.5) {
          const z4b = smoothstep(65, 16, near.absLat) * smoothstep(0.60, 0.84, ny);
          forestW = Math.max(forestW, z4b * 0.85);
        }

        colors[vi * 3 + 0] = clamp(sandW, 0, 1);
        colors[vi * 3 + 1] = clamp(rockW, 0, 1);
        colors[vi * 3 + 2] = clamp(forestW, 0, 1);
      }
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = this.buildTriplanarTerrainMaterial(assets);
    this.mesh = new THREE.Mesh(geom, material);
    this.mesh.name = 'terrain_heightfield';
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
  }

  private computeHeightRaw(x: number, z: number): number {
    // Natural coastal hillside profile: sea on -X and north-west cove, rising toward +X inland mountains
    const shoreX = -28 + Math.sin(z * 0.0055) * 18 + (z < -260 ? (z + 260) * -0.25 : 0);
    // Bay cuts in northwest around Z1->Z2 cove
    const coveCut = smoothstep(-280, -560, z) * smoothstep(260, -80, x) * 45;
    // Z4 ravine mouth cuts inward near bridge center (-16, 355)
    const distBridge = Math.hypot((x + 12) / 55, (z - 355) / 36);
    const ravine = (1 - smoothstep(0.25, 1.15, distBridge));

    const inland = x - shoreX - coveCut;
    let baseH = -4.0;
    if (inland < -22) {
      baseH = -5.5 - smoothstep(-22, -160, inland) * 14;
    } else if (inland < 10) {
      // Gentle sloping beach into surf!
      baseH = lerp(-3.8, 3.6, smoothstep(-22, 10, inland));
    } else {
      baseH = 3.6 + smoothstep(10, 460, inland) * 56 + smoothstep(380, 820, inland) * 42;
    }

    // Coastal hills undulating organically in background
    const hills = (fbm2D(x * 0.0045, z * 0.0045, 4, 42) - 0.35) * 28;
    const micro = (fbm2D(x * 0.025, z * 0.025, 3, 99) - 0.5) * 2.4;
    baseH += hills * smoothstep(-5, 80, inland) + micro * smoothstep(-10, 25, inland);

    // Distant ridge behind Z2/Z3 (+X side) for dramatic Mediterranean mountain backdrop (Refs 02, 05, 14)
    const ridgeMask = smoothstep(520, 800, x) * 70 + smoothstep(320, 700, Math.abs(z - 120)) * 18 * smoothstep(200, 620, x);
    baseH += ridgeMask * (0.65 + 0.5 * fbm2D(x * 0.008, z * 0.008, 3, 777));

    // Coastal headland for lighthouse at (-75, -435)
    const lhDist = Math.hypot(x + 75, z + 435);
    if (lhDist < 55) {
      const lhH = lerp(11.2, -2.0, smoothstep(10, 55, lhDist));
      baseH = Math.max(baseH, lhH);
    }

    // Carve tidal ravine under bridge
    if (ravine > 0.01) {
      baseH = lerp(baseH, 0.2 + fbm2D(x * 0.06, z * 0.06, 2, 123) * 1.4, ravine * 0.92);
    }

    // Blend seamlessly onto the SINGLE-SOURCE-OF-TRUTH road spline!
    const near = this.track.nearestXZ(x, z);
    const roadHalfW = near.frame.width * 0.5;
    const roadY = near.frame.position.y + near.lateral * near.frame.right.y;
    const bStart = this.track.data.bridge.startS;
    const bEnd = this.track.data.bridge.endS;

    if (near.frame.s > bStart + 2 && near.frame.s < bEnd - 2) {
      // Smooth abutment drop inside bridge span so terrain meets abutments cleanly!
      const into = Math.min(near.frame.s - (bStart + 2), (bEnd - 2) - near.frame.s);
      const dropBlend = smoothstep(0, 14, into);
      const underY = lerp(roadY - 0.12, Math.min(baseH, roadY - 7.5), dropBlend);
      if (near.absLat < roadHalfW + 14) {
        return lerp(underY, baseH, smoothstep(roadHalfW + 4, roadHalfW + 14, near.absLat));
      }
      return baseH;
    }

    // Non-bridge roadbed clamping: wide enough bench so bilinear grid interpolation stays strictly
    // below roadY across the entire road width & exact edge step stays <= 0.14m!
    const innerPad = roadHalfW + 5.6;
    const outerSpan = near.frame.zone === 'Z2' ? 14 : near.frame.zone === 'Z3' ? 22 : 14;

    if (near.absLat <= innerPad) {
      return roadY - 0.08;
    }

    // Special shaping for Z2 cliffside: towering inner rock wall (+X/right) & steep outer sea drop (-X/left)
    let targetBase = baseH;
    if (near.frame.zone === 'Z2') {
      if (near.lateral > 0) {
        const wallH = roadY + 24 * smoothstep(roadHalfW + 1.5, roadHalfW + 22, near.absLat) + fbm2D(x * 0.07, z * 0.07, 3, 303) * 6;
        targetBase = Math.max(targetBase, wallH);
      } else {
        // Sea side drops cleanly toward the shoreline below so vista looks straight over Z1 bay!
        const dropH = roadY - 26 * smoothstep(roadHalfW + 1.5, roadHalfW + 30, near.absLat);
        targetBase = Math.min(targetBase, Math.max(-4, dropH));
      }
    }

    // Special shaping for Z3 village: gentle terraced shelf so multi-row houses sit cleanly!
    if (near.frame.zone === 'Z3') {
      const shelfBlend = 1 - smoothstep(roadHalfW + 16, roadHalfW + 48, near.absLat);
      const terraceOffset = near.lateral > 0 ? smoothstep(12, 34, near.absLat) * 5.2 : -smoothstep(12, 34, near.absLat) * 3.8;
      targetBase = lerp(baseH, roadY + terraceOffset, shelfBlend * 0.92);
    }

    // Special shaping for Z1 waterfront: gentle flat beach promenade on sea side (-X)
    if (near.frame.zone === 'Z1' && near.lateral < 0) {
      const beachY = lerp(roadY - 0.18, -3.5, smoothstep(roadHalfW + 1.5, roadHalfW + 42, near.absLat));
      targetBase = Math.min(targetBase, beachY);
    }

    if (near.absLat < innerPad + outerSpan) {
      const t = smoothstep(innerPad, innerPad + outerSpan, near.absLat);
      return lerp(roadY - 0.08, targetBase, t);
    }

    // Outside outerSpan in Z3/Z2 keep terrace/cliff shaping smoothly blended out
    if (near.frame.zone === 'Z3' && near.absLat < roadHalfW + 60) {
      return lerp(targetBase, baseH, smoothstep(roadHalfW + 42, roadHalfW + 60, near.absLat));
    }
    if (near.frame.zone === 'Z2' && near.absLat < roadHalfW + 48) {
      return lerp(targetBase, baseH, smoothstep(roadHalfW + 26, roadHalfW + 48, near.absLat));
    }
    return baseH;
  }

  /** Fast bilinear height query from the EXACT SAME gridHeights used by the rendered mesh! */
  sampleHeight(x: number, z: number): number {
    const fx = clamp((x - this.minX) / (this.maxX - this.minX), 0, 1) * this.segX;
    const fz = clamp((z - this.minZ) / (this.maxZ - this.minZ), 0, 1) * this.segZ;
    const ix = Math.min(Math.floor(fx), this.segX - 1);
    const iz = Math.min(Math.floor(fz), this.segZ - 1);
    const tx = fx - ix;
    const tz = fz - iz;
    const row = this.segX + 1;
    const h00 = this.gridHeights[iz * row + ix];
    const h10 = this.gridHeights[iz * row + ix + 1];
    const h01 = this.gridHeights[(iz + 1) * row + ix];
    const h11 = this.gridHeights[(iz + 1) * row + ix + 1];
    return lerp(lerp(h00, h10, tx), lerp(h01, h11, tx), tz);
  }

  sampleNormal(x: number, z: number): THREE.Vector3 {
    const e = 1.0;
    const hl = this.sampleHeight(x - e, z);
    const hr = this.sampleHeight(x + e, z);
    const hd = this.sampleHeight(x, z - e);
    const hu = this.sampleHeight(x, z + e);
    return new THREE.Vector3(hl - hr, 2 * e, hd - hu).normalize();
  }

  private buildTriplanarTerrainMaterial(assets: AssetLibrary): THREE.MeshStandardMaterial {
    const grass = assets.textures.terrain_grass;
    const sand = assets.textures.sand;
    const cliff = assets.textures.cliff;
    const forest = assets.textures.forest_floor;

    const mat = new THREE.MeshStandardMaterial({
      map: grass.albedo,
      normalMap: grass.normal,
      roughnessMap: grass.rough,
      roughness: 0.92,
      metalness: 0.0,
      vertexColors: true,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSandMap = { value: sand.albedo };
      shader.uniforms.uSandNormal = { value: sand.normal };
      shader.uniforms.uCliffMap = { value: cliff.albedo };
      shader.uniforms.uCliffNormal = { value: cliff.normal };
      shader.uniforms.uForestMap = { value: forest.albedo };
      shader.uniforms.uSeaLevel = { value: this.track.seaLevel };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vTerrainWorldPos;
          varying vec3 vTerrainWorldNormal;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vTerrainWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uSandMap;
          uniform sampler2D uSandNormal;
          uniform sampler2D uCliffMap;
          uniform sampler2D uCliffNormal;
          uniform sampler2D uForestMap;
          uniform float uSeaLevel;
          varying vec3 vTerrainWorldPos;
          varying vec3 vTerrainWorldNormal;

          vec3 triplanarSample(sampler2D tex, vec3 p, vec3 n, float scale) {
            vec3 blend = pow(abs(n), vec3(4.0));
            blend /= max(blend.x + blend.y + blend.z, 1e-4);
            vec3 tx = texture2D(tex, p.zy * scale).rgb;
            vec3 ty = texture2D(tex, p.xz * scale).rgb;
            vec3 tz = texture2D(tex, p.xy * scale).rgb;
            return tx * blend.x + ty * blend.y + tz * blend.z;
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
            vec3 wp = vTerrainWorldPos;
            vec3 wn = normalize(vTerrainWorldNormal);
            // Anti-tiling macro variation (low-freq modulation over real scanned PBR textures!)
            float macro = 0.88 + 0.24 * sin(wp.x * 0.021 + sin(wp.z * 0.017) * 1.4) * cos(wp.z * 0.019);
            float macro2 = 0.92 + 0.16 * sin(wp.x * 0.067 - wp.z * 0.053);

            vec3 grassCol = texture2D(map, wp.xz * 0.065).rgb;
            vec3 grassFar = texture2D(map, wp.xz * 0.016).rgb;
            grassCol = mix(grassCol, grassFar, 0.35) * macro;

            vec3 sandCol = texture2D(uSandMap, wp.xz * 0.11).rgb * macro2;
            vec3 forestCol = texture2D(uForestMap, wp.xz * 0.09).rgb * macro;
            // True TRIPLANAR projection on steep limestone cliffs — zero stretched vertical UVs!
            vec3 cliffCol = triplanarSample(uCliffMap, wp, wn, 0.075) * (0.85 + 0.25 * macro2);
            // Subtle warm strata variation along elevation on cliffs
            float strata = 0.9 + 0.16 * sin(wp.y * 0.55 + wp.x * 0.04);
            cliffCol *= vec3(strata, strata * 0.97, strata * 0.92);

            float sandW = vColor.r;
            float rockW = clamp(vColor.g + smoothstep(0.92, 0.72, wn.y), 0.0, 1.0);
            float forestW = vColor.b;

            vec3 blended = grassCol * vec3(0.72, 0.78, 0.56);
            blended = mix(blended, forestCol * 0.84, forestW);
            blended = mix(blended, sandCol * 0.92, sandW);
            blended = mix(blended, cliffCol * 0.88, rockW);

            // Wet sand darkening along the Mediterranean shoreline!
            float wet = (1.0 - smoothstep(uSeaLevel + 0.1, uSeaLevel + 1.55, wp.y)) * smoothstep(0.15, 0.65, sandW);
            blended *= mix(1.0, 0.42, wet);

            diffuseColor.rgb *= blended;
          #endif`
        )
        .replace(
          '#include <color_fragment>',
          `// Vertex colors encode splat weights, already applied above.`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = roughness;
          #ifdef USE_ROUGHNESSMAP
            roughnessFactor *= texture2D(roughnessMap, vTerrainWorldPos.xz * 0.065).g;
          #endif
          float wetR = (1.0 - smoothstep(uSeaLevel + 0.1, uSeaLevel + 1.55, vTerrainWorldPos.y)) * smoothstep(0.15, 0.65, vColor.r);
          roughnessFactor = mix(roughnessFactor, 0.14, wetR);`
        );
    };
    mat.customProgramCacheKey = () => 'costa-aurelia-triplanar-terrain-v1';
    return mat;
  }
}
