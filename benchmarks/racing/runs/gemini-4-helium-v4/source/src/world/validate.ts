import type { ObstacleRecord, ValidationIssue, ValidationReport } from '../types';
import type { Track } from './track';
import type { Terrain } from './terrain';

export interface WorldMetaForValidation {
  obstacles: ObstacleRecord[];
  villageUnits: number;
  villageArchetypes: number;
  treeSpecies: number;
  propCount: number;
}

/**
 * Code-verified structural invariant checker (Section 3.2).
 * Runs on load and inside automated verification!
 */
export function validateWorld(track: Track, terrain: Terrain, meta: WorldMetaForValidation): ValidationReport {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  let maxTerrainPokeM = 0;
  let maxEdgeGapM = 0;
  let exclusionViolations = 0;
  let floatingOrBuriedCount = 0;
  let buildingOverlaps = 0;
  let checkpointErrors = 0;

  // 1. Sample road centerline & edges for terrain poke / edge step
  for (let i = 0; i < track.frameCount; i += 2) {
    const f = track.frames[i];
    if (f.onBridge) continue;
    const hw = f.width * 0.5;
    for (const frac of [-0.85, -0.4, 0, 0.4, 0.85]) {
      const lat = frac * hw;
      const p = f.position.clone().addScaledVector(f.right, lat);
      const th = terrain.sampleHeight(p.x, p.z);
      const poke = th - p.y;
      if (poke > maxTerrainPokeM) maxTerrainPokeM = poke;
      if (poke > 0.02) {
        errors.push({
          code: 'TERRAIN_POKE_ROAD',
          severity: 'error',
          message: `Terrain pokes ${poke.toFixed(3)}m above road at s=${f.s.toFixed(1)}m lat=${lat.toFixed(1)}m`,
          s: f.s, x: p.x, z: p.z,
        });
      }
    }
    // Check road edge step vs terrain (right outside curb edge, skip bridge abutment taper)
    const b = track.data.bridge;
    const nearBridgeAbutment = f.s >= b.startS - 18 && f.s <= b.endS + 18;
    for (const side of [-1, 1]) {
      const edgeP = f.position.clone().addScaledVector(f.right, side * (hw + 0.8));
      const th = terrain.sampleHeight(edgeP.x, edgeP.z);
      const gap = Math.abs(edgeP.y - th);
      if (f.zone !== 'Z3' && !nearBridgeAbutment && gap > maxEdgeGapM) maxEdgeGapM = gap;
      if (f.zone !== 'Z3' && !nearBridgeAbutment && gap > 0.15) {
        errors.push({
          code: 'ROAD_EDGE_GAP',
          severity: 'error',
          message: `Road edge step ${gap.toFixed(3)}m at s=${f.s.toFixed(1)}m side=${side}`,
          s: f.s, x: edgeP.x, z: edgeP.z,
        });
      }
    }
  }

  // 2. Rigid obstacle exclusion zone (>= 3m beyond road edge!) & grounding
  const buildings: ObstacleRecord[] = [];
  for (const ob of meta.obstacles) {
    if (ob.kind === 'wall' || ob.kind === 'pole') continue;
    const near = track.nearestXZ(ob.x, ob.z, ob.s);
    const roadEdge = near.frame.width * 0.5;
    const clearance = near.absLat - roadEdge - ob.radius * (ob.kind === 'tree' ? 0.25 : 0.75);
    if (clearance < 3.0) {
      exclusionViolations++;
      if (exclusionViolations <= 10) {
        errors.push({
          code: 'EXCLUSION_ZONE_VIOLATION',
          severity: 'error',
          message: `${ob.kind} inside 3m exclusion zone (clearance=${clearance.toFixed(2)}m) at s=${near.frame.s.toFixed(1)}m`,
          s: near.frame.s, x: ob.x, z: ob.z,
        });
      }
    }
    if (ob.kind === 'tree') {
      const th = terrain.sampleHeight(ob.x, ob.z);
      const diff = Math.abs(ob.y - th);
      if (diff > 0.30) {
        floatingOrBuriedCount++;
        if (floatingOrBuriedCount <= 10) {
          errors.push({
            code: 'OBJECT_GROUNDING',
            severity: 'error',
            message: `tree base offset ${diff.toFixed(3)}m from terrain at (${ob.x.toFixed(1)}, ${ob.z.toFixed(1)})`,
            s: ob.s, x: ob.x, z: ob.z,
          });
        }
      }
    }
    if (ob.kind === 'building') {
      buildings.push(ob);
    }
  }

  // 3. Building overlap check (oriented bounding circle/box approx)
  for (let i = 0; i < buildings.length; i++) {
    const a = buildings[i];
    for (let j = i + 1; j < buildings.length; j++) {
      const b = buildings[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      const minSep = (Math.min(a.halfW ?? a.radius, a.halfD ?? a.radius) + Math.min(b.halfW ?? b.radius, b.halfD ?? b.radius)) * 0.92;
      if (d < minSep) {
        buildingOverlaps++;
        if (buildingOverlaps <= 8) {
          errors.push({
            code: 'BUILDING_OVERLAP',
            severity: 'error',
            message: `Buildings overlap (dist=${d.toFixed(2)}m < ${minSep.toFixed(2)}m) near (${a.x.toFixed(1)}, ${a.z.toFixed(1)})`,
            s: a.s, x: a.x, z: a.z,
          });
        }
      }
    }
  }

  // 4. Spline geometry invariants
  if (track.maxBankDeg > 12) {
    errors.push({ code: 'ROAD_BANK', severity: 'error', message: `Bank ${track.maxBankDeg.toFixed(2)}° > 12°` });
  }
  if (track.maxGradePct > 14) {
    errors.push({ code: 'ROAD_GRADE', severity: 'error', message: `Grade ${track.maxGradePct.toFixed(2)}% > 14%` });
  }
  if (track.minCornerRadiusM < 25) {
    errors.push({ code: 'CORNER_RADIUS', severity: 'error', message: `Min corner radius ${track.minCornerRadiusM.toFixed(1)}m < 25m` });
  }

  // 5. Checkpoints sequential & on-track (index 0 anchored at startFinishS, monotonic in lap order)
  const startS = track.data.startFinishS;
  let prevRelS = -1;
  for (const cp of track.data.checkpoints) {
    const n = track.nearestXZ(cp.x, cp.z, cp.s);
    const relS = cp.index === 0 ? 0 : track.wrapS(cp.s - startS);
    if (n.absLat > n.frame.width * 0.5 || relS < prevRelS) {
      checkpointErrors++;
      errors.push({
        code: 'CHECKPOINT_INVALID',
        severity: 'error',
        message: `Checkpoint ${cp.index} invalid (absLat=${n.absLat.toFixed(2)}m, s=${cp.s}, relS=${relS.toFixed(1)})`,
        s: cp.s,
      });
    }
    prevRelS = relS;
  }

  const propsPer100m = (meta.propCount / track.totalLength) * 100;

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      roadLengthM: Number(track.totalLength.toFixed(1)),
      maxTerrainPokeM: Number(maxTerrainPokeM.toFixed(4)),
      maxEdgeGapM: Number(maxEdgeGapM.toFixed(4)),
      exclusionViolations,
      floatingOrBuriedCount,
      buildingOverlaps,
      maxBankDeg: Number(track.maxBankDeg.toFixed(2)),
      maxGradePct: Number(track.maxGradePct.toFixed(2)),
      minCornerRadiusM: Number(track.minCornerRadiusM.toFixed(1)),
      checkpointErrors,
      villageUnits: meta.villageUnits,
      villageArchetypes: meta.villageArchetypes,
      treeSpecies: meta.treeSpecies,
      propsPer100m: Number(propsPer100m.toFixed(1)),
    },
  };
}
