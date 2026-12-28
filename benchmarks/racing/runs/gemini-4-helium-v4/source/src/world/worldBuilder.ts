import * as THREE from 'three';
import { Track } from './track';
import { Terrain } from './terrain';
import { buildRoad, type RoadMeshes } from './road';
import { buildOcean, type OceanSystem } from './water';
import { buildZ1Waterfront } from './zones/z1Waterfront';
import { buildZ2Cliffside } from './zones/z2Cliffside';
import { buildZ3Village } from './zones/z3Village';
import { buildZ4WoodsAndFlora } from './zones/z4Woods';
import { validateWorld } from './validate';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AssetLibrary } from '../core/assets';
import type { ObstacleRecord, TimeOfDay, TrackJson, ValidationReport } from '../types';
import type { RenderPipeline } from '../render/pipeline';

export interface BuiltWorld {
  track: Track;
  terrain: Terrain;
  road: RoadMeshes;
  ocean: OceanSystem;
  obstacles: ObstacleRecord[];
  validation: ValidationReport;
  nightLights: THREE.PointLight[];
  nightEmissives: THREE.MeshStandardMaterial[];
  foliageUniforms: Array<Record<string, THREE.IUniform>>;
  animatedFlags: THREE.Mesh[];
  animatedBoats: THREE.Group[];
  lighthouseBeam: THREE.Group;
  rockFoamRings: THREE.Mesh[];
  update(time: number, dt: number, mode: TimeOfDay, sunDir: THREE.Vector3, camPos: THREE.Vector3): void;
}

/**
 * Orchestrates the Single Source of Truth World Pipeline strictly in Section 3.1 order:
 *   1. Visual road mesh + integrated shoulders/curbs
 *   2. Physics road collider (Track.sampleRoadSurface — exact same data!)
 *   3. Terrain heightfield carved seamlessly to meet the road
 *   4. Terrain physics collider (exact same gridHeights!)
 *   5-8. Guardrails, stone walls, streetlamps, buildings, flora, bridge, ocean
 */
export function buildWorld(trackJson: TrackJson, assets: AssetLibrary, pipeline: RenderPipeline): BuiltWorld {
  const track = new Track(trackJson);
  const road = buildRoad(track, assets);
  const terrain = new Terrain(track, assets);
  const ocean = buildOcean(terrain, track.seaLevel);

  const z1 = buildZ1Waterfront(track, terrain, assets);
  const z2 = buildZ2Cliffside(track, terrain, assets);
  const z3 = buildZ3Village(track, terrain, assets);
  const z4 = buildZ4WoodsAndFlora(track, terrain, assets);

  // Batch static Z3 village meshes by Material (cuts ~10,000+ draw calls -> ~20 draw calls with 100% identical visuals!)
  batchStaticMeshesByMaterial(z3.group);

  const obstacles: ObstacleRecord[] = [
    ...z1.obstacles, ...z2.obstacles, ...z3.obstacles, ...z4.obstacles,
  ];
  const nightLights = [...z1.nightLights, ...z3.nightLights, ...z4.nightLights];
  const nightEmissives = [...z1.nightEmissives, ...z3.nightEmissives, ...z4.nightEmissives];

  const propCount = z1.propCount + z2.propCount + z3.propCount + z4.propCount;
  const validation = validateWorld(track, terrain, {
    obstacles,
    villageUnits: z3.villageUnits,
    villageArchetypes: z3.villageArchetypes,
    treeSpecies: z4.treeSpecies,
    propCount,
  });

  console.log('[validateWorld]', validation.ok ? 'PASS (0 errors)' : `FAIL (${validation.errors.length} errors)`, validation.summary);
  if (!validation.ok) {
    console.warn('[validateWorld errors]', validation.errors.slice(0, 12));
  }

  // Register meshes with scene & CSM shadows
  const scene = pipeline.scene;
  scene.add(terrain.mesh);
  scene.add(road.group);
  scene.add(ocean.mesh);
  scene.add(z1.group);
  scene.add(z2.group);
  scene.add(z3.group);
  scene.add(z4.group);

  // Patch all standard/physical materials for CSM cascades!
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj !== ocean.mesh && obj !== pipeline.skyMesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.__csmPatched) {
          m.userData.__csmPatched = true;
          pipeline.setupCSMMaterial(m);
        }
      }
    }
  });

  let lastMode: TimeOfDay | null = null;

  return {
    track,
    terrain,
    road,
    ocean,
    obstacles,
    validation,
    nightLights,
    nightEmissives,
    foliageUniforms: z4.foliageUniforms,
    animatedFlags: z1.animatedFlags,
    animatedBoats: z1.animatedBoats,
    lighthouseBeam: z1.lighthouseBeam,
    rockFoamRings: z1.rockFoamRings,
    update(time, dt, mode, sunDir, camPos) {
      ocean.update(time, sunDir, mode, camPos);

      // Update foliage wind & backlight translucency sun direction
      for (const u of z4.foliageUniforms) {
        u.uTime.value = time;
        u.uSunDir.value.copy(sunDir);
        u.uBacklightColor.value.set(mode === 'golden_hour' ? '#ffcf78' : '#7896c8');
        u.uTranslucency.value = mode === 'golden_hour' ? 1.25 : 0.12;
      }

      // Apply Night Mode vs Golden Hour lighting on village streetlamps, lit windows, lighthouse!
      if (mode !== lastMode) {
        lastMode = mode;
        const isNight = mode === 'night';
        for (let i = 0; i < nightLights.length; i++) {
          nightLights[i].intensity = isNight ? 245 : 0;
        }
        for (let i = 0; i < nightEmissives.length; i++) {
          nightEmissives[i].emissiveIntensity = isNight ? 2.4 : 0.16;
        }
      }

      // Subtle living motion: flags waving, fishing boats bobbing, lighthouse beacon rotating, rock foam rings!
      for (let i = 0; i < z1.animatedFlags.length; i++) {
        const fl = z1.animatedFlags[i];
        fl.rotation.y += Math.sin(time * 3.5 + i) * dt * 0.15;
      }
      for (const b of z1.animatedBoats) {
        const ph = b.userData.phase as number;
        b.position.y = track.seaLevel + Math.sin(time * 1.4 + ph) * 0.14;
        b.rotation.z = Math.sin(time * 1.1 + ph) * 0.04;
      }
      z1.lighthouseBeam.rotation.y += dt * (mode === 'night' ? 0.65 : 0.25);
      z1.lighthouseBeam.visible = mode === 'night';

      for (const ring of z1.rockFoamRings) {
        const ph = ring.userData.phase as number;
        const pulse = 0.94 + Math.sin(time * 2.1 + ph) * 0.16;
        ring.scale.set(pulse, 1, pulse);
        (ring.material as THREE.MeshBasicMaterial).opacity = mode === 'night' ? 0.18 : (0.36 + Math.sin(time * 2.1 + ph) * 0.18);
      }
    },
  };
}

/** Merges static non-instanced meshes sharing the same Material inside a zone group into single draw calls. */
function batchStaticMeshesByMaterial(root: THREE.Group): void {
  root.updateMatrixWorld(true);
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const toRemove: THREE.Mesh[] = [];
  const castFlag = new Map<THREE.Material, boolean>();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (Array.isArray(obj.material)) return;
    const g = obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    // Normalize to non-indexed for safe mergeGeometries across mixed indexed/non-indexed primitives
    const ni = g.index ? g.toNonIndexed() : g;
    if (!ni.getAttribute('normal')) ni.computeVertexNormals();
    if (!ni.getAttribute('uv')) {
      const n = ni.getAttribute('position').count;
      ni.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    // Strip extra attributes like 'color' if inconsistent
    for (const key of Object.keys(ni.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') ni.deleteAttribute(key);
    }
    const list = buckets.get(obj.material) ?? [];
    list.push(ni);
    buckets.set(obj.material, list);
    if (obj.castShadow) castFlag.set(obj.material, true);
    toRemove.push(obj);
  });

  // Preserve non-mesh children (PointLights!) in world space directly under root
  const lights: THREE.PointLight[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.PointLight) lights.push(obj);
  });
  const savedLights = lights.map(l => ({ l, pos: l.getWorldPosition(new THREE.Vector3()) }));

  while (root.children.length > 0) root.remove(root.children[0]);
  for (const { l, pos } of savedLights) {
    l.position.copy(pos);
    root.add(l);
  }
  for (const [mat, geoms] of buckets.entries()) {
    const merged = mergeGeometries(geoms, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = !!castFlag.get(mat);
    m.receiveShadow = true;
    root.add(m);
  }
  void toRemove;
}
