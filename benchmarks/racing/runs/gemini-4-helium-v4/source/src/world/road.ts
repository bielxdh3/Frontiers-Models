import * as THREE from 'three';
import type { Track } from './track';
import type { AssetLibrary } from '../core/assets';
import { smoothstep } from '../core/rng';

export interface RoadMeshes {
  group: THREE.Group;
  asphaltMesh: THREE.Mesh;
  curbMesh: THREE.Mesh;
  sidewalkMesh: THREE.Mesh;
  decalMesh: THREE.Mesh;
  asphaltMaterial: THREE.MeshStandardMaterial;
}

/**
 * Builds visual road mesh, integrated curbs/shoulders, raised Z3 village sidewalks,
 * and road-conforming surface transition decals (sand drifts in Z1, pine-needle/dirt verges in Z4).
 * Uses real scanned 2048x2048 asphalt PBR with 16x anisotropic filtering!
 * Zero floating quads: all lane markings, rubber racing groove, and edge wear are integrated in the road shader;
 * transition decals conform strictly to road vertex positions with polygonOffset!
 */
export function buildRoad(track: Track, assets: AssetLibrary): RoadMeshes {
  const group = new THREE.Group();
  group.name = 'road_system';

  const N = track.frameCount; // ~1434 frames at 2m spacing
  const cols = 6; // cross-section vertices from left outer to right outer

  const roadPositions: number[] = [];
  const roadUvs: number[] = [];
  const roadZoneAttr: number[] = []; // x = s, y = v (-1..1 across road), z = zoneCode (0=Z1,1=Z2,2=Z3,3=Z4)
  const roadIndices: number[] = [];

  for (let i = 0; i <= N; i++) {
    const f = track.frames[i % N];
    const hw = f.width * 0.5;
    const uLen = (i * track.frameStep) / 4.2; // fine crisp asphalt grain!
    const zCode = f.zone === 'Z1' ? 0 : f.zone === 'Z2' ? 1 : f.zone === 'Z3' ? 2 : 3;

    for (let c = 0; c <= cols; c++) {
      const t = c / cols; // 0..1
      const lat = (t * 2 - 1) * hw;
      const p = f.position.clone().addScaledVector(f.right, lat);
      roadPositions.push(p.x, p.y, p.z);
      roadUvs.push(t * (f.width / 4.2), uLen);
      roadZoneAttr.push(f.s, t * 2 - 1, zCode);
    }

    if (i < N) {
      const row0 = i * (cols + 1);
      const row1 = (i + 1) * (cols + 1);
      for (let c = 0; c < cols; c++) {
        // Right-handed Y-up: tangent=(-Z), right=(+X) => right x tangent = +Y (UP!)
        roadIndices.push(row0 + c, row0 + c + 1, row1 + c);
        roadIndices.push(row0 + c + 1, row1 + c + 1, row1 + c);
      }
    }
  }

  const roadGeom = new THREE.BufferGeometry();
  roadGeom.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeom.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeom.setAttribute('aRoadMeta', new THREE.Float32BufferAttribute(roadZoneAttr, 3));
  roadGeom.setIndex(roadIndices);
  roadGeom.computeVertexNormals();

  const asphalt = assets.textures.asphalt;
  const sand = assets.textures.sand;
  const forest = assets.textures.forest_floor;

  const asphaltMaterial = new THREE.MeshStandardMaterial({
    map: asphalt.albedo,
    normalMap: asphalt.normal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: asphalt.rough,
    aoMap: asphalt.ao,
    aoMapIntensity: 0.45,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.42,
  });

  // Ensure maximum anisotropic filtering so road ahead stays razor-sharp at grazing angles!
  const aniso = Math.min(16, assets.maxAnisotropy);
  for (const tex of [asphalt.albedo, asphalt.normal, asphalt.rough, asphalt.ao]) {
    if (tex) tex.anisotropy = aniso;
  }

  asphaltMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uSandMap = { value: sand.albedo };
    shader.uniforms.uForestMap = { value: forest.albedo };
    shader.uniforms.uStartS = { value: track.data.startFinishS };
    shader.uniforms.uTotalLen = { value: track.totalLength };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aRoadMeta;
        varying vec3 vRoadMeta;
        varying vec3 vRoadWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vRoadMeta = aRoadMeta;
        vRoadWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uSandMap;
        uniform sampler2D uForestMap;
        uniform float uStartS;
        uniform float uTotalLen;
        varying vec3 vRoadMeta;
        varying vec3 vRoadWorldPos;`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 baseUv = vMapUv;
          // Anti-tiling dual-scale mix + macro asphalt aging variation (always on top of real scanned 2K asphalt!)
          vec3 a1 = texture2D(map, baseUv).rgb;
          vec3 a2 = texture2D(map, baseUv * 0.23 + vec2(0.37, 0.71)).rgb;
          vec3 col = mix(a1, a2, 0.36);

          // Rich dark Mediterranean sun-baked charcoal asphalt!
          col = col * 0.58 + vec3(0.015, 0.016, 0.019);

          float s = vRoadMeta.x;
          float latN = vRoadMeta.y; // -1 (left edge) .. +1 (right edge)
          float zCode = vRoadMeta.z;

          float macroPatch = 0.90 + 0.16 * sin(s * 0.043) * cos(latN * 2.1 + s * 0.029);
          col *= macroPatch;

          // Subtle rubber racing groove darkened along dual wheel tracks
          float groove = exp(-pow((abs(latN) - 0.30) / 0.20, 2.0)) * 0.24;
          col *= (1.0 - groove);

          // Tight edge weathering + gentle dry sand drift ONLY on far outer Z1 shoulder!
          float edgeBand = smoothstep(0.76, 0.99, abs(latN));
          if (zCode < 0.5) {
            float driftPatch = smoothstep(0.38, 0.92, sin(s * 0.065) * 0.5 + 0.5) * smoothstep(-0.78, -0.99, latN);
            vec3 sandCol = texture2D(uSandMap, vRoadWorldPos.xz * 0.22).rgb;
            col = mix(col, sandCol * 0.72, clamp(driftPatch * 0.55, 0.0, 0.55));
          } else if (zCode > 2.5) {
            float needleMask = smoothstep(0.25, 0.85, cos(s * 0.08 + latN * 1.3) * 0.5 + 0.5) * edgeBand;
            vec3 fCol = texture2D(uForestMap, vRoadWorldPos.xz * 0.24).rgb;
            col = mix(col, fCol * 0.65, needleMask * 0.45);
          }

          // Crisp high-contrast road markings integrated directly into road shader (zero floating quads!)
          float lineW = 0.032;
          float whiteEdge = smoothstep(lineW, lineW * 0.28, abs(abs(latN) - 0.88));
          float dash = step(0.42, fract(s / 9.5));
          float centerMask = (zCode > 1.5 && zCode < 2.5) ? 0.82 : dash;
          float centerLine = smoothstep(0.025, 0.008, abs(latN)) * centerMask;
          float paintWear = 0.82 + 0.18 * a1.r;
          vec3 paintCol = vec3(0.92, 0.90, 0.84);
          vec3 centerCol = (zCode > 0.5 && zCode < 1.5) ? vec3(0.95, 0.72, 0.20) : paintCol;
          col = mix(col, paintCol, whiteEdge * 0.90 * paintWear);
          col = mix(col, centerCol, centerLine * 0.84 * paintWear);

          // Checkered Start/Finish line at uStartS
          float dsStart = abs(mod(s - uStartS + uTotalLen * 0.5, uTotalLen) - uTotalLen * 0.5);
          if (dsStart < 1.4) {
            float cx = floor((latN + 1.0) * 8.0);
            float cz = floor((dsStart + 1.4) * 1.8);
            float chk = mod(cx + cz, 2.0);
            col = mix(col, mix(vec3(0.08), vec3(0.92), chk), 0.92);
          }

          // Painted starting grid boxes behind start line
          for (int g = 0; g < 6; g++) {
            float row = floor(float(g) / 2.0);
            float isRight = mod(float(g), 2.0);
            float boxS = uStartS - 10.0 - row * 9.5;
            float dS = mod(s - boxS + uTotalLen * 0.5, uTotalLen) - uTotalLen * 0.5;
            float boxLat = (isRight > 0.5 ? 2.8 : -2.8) / 6.0;
            float dL = latN - boxLat;
            float frontBar = step(abs(dS - 2.3), 0.16) * step(abs(dL), 0.18);
            float sideBar = step(dS, 2.3) * step(-1.8, dS) * step(abs(abs(dL) - 0.18), 0.025);
            col = mix(col, vec3(0.92, 0.90, 0.85), max(frontBar, sideBar) * 0.85);
          }

          diffuseColor.rgb *= col;
        #endif`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor *= texture2D(roughnessMap, vMapUv).g;
        #endif
        float rg = exp(-pow((abs(vRoadMeta.y) - 0.30) / 0.20, 2.0));
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.62, rg);`
      );
  };
  asphaltMaterial.customProgramCacheKey = () => 'costa-aurelia-asphalt-v1';

  const asphaltMesh = new THREE.Mesh(roadGeom, asphaltMaterial);
  asphaltMesh.name = 'road_asphalt';
  asphaltMesh.receiveShadow = true;
  asphaltMesh.castShadow = false;
  group.add(asphaltMesh);

  // Integrated curbs + road shoulders (left & right along entire spline!)
  const curbPos: number[] = [];
  const curbUv: number[] = [];
  const curbCol: number[] = [];
  const curbIdx: number[] = [];
  let vBase = 0;

  const sidePos: number[] = [];
  const sideUv: number[] = [];
  const sideIdx: number[] = [];
  let sBase = 0;

  for (let side = -1; side <= 1; side += 2) {
    const startV = vBase;
    for (let i = 0; i <= N; i++) {
      const f = track.frames[i % N];
      const hw = f.width * 0.5;
      const inVillage = f.zone === 'Z3';
      const curbW = inVillage ? 0.38 : 0.65;
      const curbH = f.onBridge ? 0.22 : (inVillage ? 0.16 : 0.08);
      const uLen = (i * track.frameStep) / 2.2;

      const p0 = f.position.clone().addScaledVector(f.right, side * (hw - 0.02));
      const p1 = f.position.clone().addScaledVector(f.right, side * (hw + 0.06)).addScaledVector(f.up, curbH);
      const p2 = f.position.clone().addScaledVector(f.right, side * (hw + curbW)).addScaledVector(f.up, curbH);
      const p3 = f.position.clone().addScaledVector(f.right, side * (hw + curbW + 0.18)).addScaledVector(f.up, -0.18);

      const isRed = Math.floor(f.s / 2.2) % 2 === 0;
      const rCol = f.zone === 'Z2' || f.zone === 'Z4'
        ? (isRed ? [0.78, 0.24, 0.18] : [0.88, 0.85, 0.78])
        : [0.80, 0.76, 0.68];

      const ring = [p0, p1, p2, p3];
      for (let k = 0; k < 4; k++) {
        curbPos.push(ring[k].x, ring[k].y, ring[k].z);
        curbUv.push(k * 0.35, uLen);
        curbCol.push(rCol[0], rCol[1], rCol[2]);
      }
      vBase += 4;
      if (i < N) {
        const r0 = startV + i * 4;
        const r1 = r0 + 4;
        for (let k = 0; k < 3; k++) {
          if (side > 0) {
            curbIdx.push(r0 + k, r0 + k + 1, r1 + k, r0 + k + 1, r1 + k + 1, r1 + k);
          } else {
            curbIdx.push(r0 + k, r1 + k, r0 + k + 1, r0 + k + 1, r1 + k, r1 + k + 1);
          }
        }
      }
    }

    // Continuous stone sidewalks along Z3 village + promenade on Z1!
    for (let i = 0; i < N; i++) {
      const f0 = track.frames[i];
      const f1 = track.frames[(i + 1) % N];
      const wantSidewalk = f0.zone === 'Z3' || (f0.zone === 'Z1' && side < 0 && f0.s < 560) || f0.onBridge;
      if (!wantSidewalk) continue;
      const swW = f0.onBridge ? 0.6 : (f0.zone === 'Z3' ? 2.6 : 3.2);
      const swH = f0.onBridge ? 0.22 : (f0.zone === 'Z3' ? 0.16 : 0.14);
      const hw0 = f0.width * 0.5 + 0.32;
      const hw1 = f1.width * 0.5 + 0.32;
      const a0 = f0.position.clone().addScaledVector(f0.right, side * hw0).addScaledVector(f0.up, swH);
      const a1 = f0.position.clone().addScaledVector(f0.right, side * (hw0 + swW)).addScaledVector(f0.up, swH);
      const a2 = f0.position.clone().addScaledVector(f0.right, side * (hw0 + swW + 0.15)).addScaledVector(f0.up, -0.55);
      const b0 = f1.position.clone().addScaledVector(f1.right, side * hw1).addScaledVector(f1.up, swH);
      const b1 = f1.position.clone().addScaledVector(f1.right, side * (hw1 + swW)).addScaledVector(f1.up, swH);
      const b2 = f1.position.clone().addScaledVector(f1.right, side * (hw1 + swW + 0.15)).addScaledVector(f1.up, -0.55);

      const u0 = f0.s / 3.0;
      const u1 = (f0.s + track.frameStep) / 3.0;
      const pts = [a0, a1, a2, b0, b1, b2];
      const uvs = [[0, u0], [swW / 3.0, u0], [swW / 3.0 + 0.3, u0], [0, u1], [swW / 3.0, u1], [swW / 3.0 + 0.3, u1]];
      for (let k = 0; k < 6; k++) {
        sidePos.push(pts[k].x, pts[k].y, pts[k].z);
        sideUv.push(uvs[k][0], uvs[k][1]);
      }
      if (side > 0) {
        sideIdx.push(sBase, sBase + 1, sBase + 3, sBase + 1, sBase + 4, sBase + 3);
        sideIdx.push(sBase + 1, sBase + 2, sBase + 4, sBase + 2, sBase + 5, sBase + 4);
      } else {
        sideIdx.push(sBase, sBase + 3, sBase + 1, sBase + 1, sBase + 3, sBase + 4);
        sideIdx.push(sBase + 1, sBase + 4, sBase + 2, sBase + 2, sBase + 4, sBase + 5);
      }
      sBase += 6;
    }
  }

  const curbGeom = new THREE.BufferGeometry();
  curbGeom.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
  curbGeom.setAttribute('uv', new THREE.Float32BufferAttribute(curbUv, 2));
  curbGeom.setAttribute('color', new THREE.Float32BufferAttribute(curbCol, 3));
  curbGeom.setIndex(curbIdx);
  curbGeom.computeVertexNormals();

  const cobble = assets.textures.cobblestone;
  for (const t of [cobble.albedo, cobble.normal, cobble.rough]) {
    if (t) t.anisotropy = aniso;
  }
  const curbMat = new THREE.MeshStandardMaterial({
    map: cobble.albedo,
    normalMap: cobble.normal,
    roughnessMap: cobble.rough,
    roughness: 0.85,
    vertexColors: true,
  });
  const curbMesh = new THREE.Mesh(curbGeom, curbMat);
  curbMesh.name = 'road_curbs';
  curbMesh.receiveShadow = true;
  curbMesh.castShadow = true;
  group.add(curbMesh);

  const sideGeom = new THREE.BufferGeometry();
  sideGeom.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
  sideGeom.setAttribute('uv', new THREE.Float32BufferAttribute(sideUv, 2));
  sideGeom.setIndex(sideIdx);
  sideGeom.computeVertexNormals();

  const sideMat = new THREE.MeshStandardMaterial({
    map: cobble.albedo,
    normalMap: cobble.normal,
    roughnessMap: cobble.rough,
    color: new THREE.Color('#d8cfc0'),
    roughness: 0.86,
  });
  const sidewalkMesh = new THREE.Mesh(sideGeom, sideMat);
  sidewalkMesh.name = 'road_sidewalks';
  sidewalkMesh.receiveShadow = true;
  sidewalkMesh.castShadow = true;
  group.add(sidewalkMesh);

  // Subtle road-edge sand/gravel transition strip strictly flush with asphalt (polygonOffset, zero hover!)
  const dPos: number[] = [];
  const dUv: number[] = [];
  const dCol: number[] = [];
  const dIdx: number[] = [];
  let dBase = 0;

  for (let i = 0; i < N; i += 2) {
    const f0 = track.frames[i];
    const f1 = track.frames[(i + 2) % N];
    if (f0.onBridge || f0.zone === 'Z3') continue;
    const side = f0.zone === 'Z1' ? -1 : 1;
    const strength = f0.zone === 'Z1'
      ? smoothstep(0.15, 0.9, Math.sin(f0.s * 0.055) * 0.5 + 0.5)
      : 0.5;
    if (strength < 0.08) continue;

    const hw0 = f0.width * 0.5;
    const hw1 = f1.width * 0.5;
    const wIn = 1.65;
    const wOut = 1.8;
    const eps = 0.004; // polygonOffset handles depth cleanly, epsilon keeps strictly positive normal order
    const p0 = f0.position.clone().addScaledVector(f0.right, side * (hw0 - wIn)).addScaledVector(f0.up, eps);
    const p1 = f0.position.clone().addScaledVector(f0.right, side * (hw0 + wOut)).addScaledVector(f0.up, -0.05);
    const p2 = f1.position.clone().addScaledVector(f1.right, side * (hw1 - wIn)).addScaledVector(f1.up, eps);
    const p3 = f1.position.clone().addScaledVector(f1.right, side * (hw1 + wOut)).addScaledVector(f1.up, -0.05);
    const pts = [p0, p1, p2, p3];
    for (let k = 0; k < 4; k++) {
      dPos.push(pts[k].x, pts[k].y, pts[k].z);
      dUv.push((k % 2), (i * 0.4));
      dCol.push(1, 1, 1);
    }
    if (side > 0) {
      dIdx.push(dBase, dBase + 2, dBase + 1, dBase + 1, dBase + 2, dBase + 3);
    } else {
      dIdx.push(dBase, dBase + 1, dBase + 2, dBase + 1, dBase + 3, dBase + 2);
    }
    dBase += 4;
  }

  const dGeom = new THREE.BufferGeometry();
  dGeom.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
  dGeom.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
  dGeom.setAttribute('color', new THREE.Float32BufferAttribute(dCol, 3));
  dGeom.setIndex(dIdx);
  dGeom.computeVertexNormals();

  // NOTE: Road-edge sand/gravel transition uses polygonOffset and alpha driven from scanned sand texture!
  const decalMat = new THREE.MeshStandardMaterial({
    map: sand.albedo,
    normalMap: sand.normal,
    roughness: 0.96,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  decalMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphamap_fragment>',
      `#include <alphamap_fragment>
      // Soft feather from inner asphalt edge to outer verge
      diffuseColor.a *= smoothstep(0.0, 0.42, vMapUv.x) * (1.0 - smoothstep(0.65, 1.0, vMapUv.x));`
    );
  };
  decalMat.customProgramCacheKey = () => 'costa-aurelia-verge-decal-v1';

  const decalMesh = new THREE.Mesh(dGeom, decalMat);
  decalMesh.name = 'road_transition_decals';
  decalMesh.receiveShadow = true;
  decalMesh.renderOrder = 1;
  decalMesh.visible = false; // Road shader already blends soft edge sand/pine-needles directly with zero overlap sheen!
  group.add(decalMesh);

  return { group, asphaltMesh, curbMesh, sidewalkMesh, decalMesh, asphaltMaterial };
}
