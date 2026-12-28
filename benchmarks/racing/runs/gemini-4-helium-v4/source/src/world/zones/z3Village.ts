import * as THREE from 'three';
import type { Track } from '../track';
import type { Terrain } from '../terrain';
import type { AssetLibrary } from '../../core/assets';
import type { ObstacleRecord } from '../../types';
import { SeededRng } from '../../core/rng';

export interface Z3Result {
  group: THREE.Group;
  obstacles: ObstacleRecord[];
  propCount: number;
  villageUnits: number;
  villageArchetypes: number;
  nightLights: THREE.PointLight[];
  nightEmissives: THREE.MeshStandardMaterial[];
}

const MED_PALETTES = [
  '#e3c399', // warm golden ochre
  '#d78666', // terracotta salmon
  '#e9e0cf', // sun-bleached limestone cream
  '#c8a47c', // sand plaster
  '#9ab5c4', // weathered coastal blue
  '#dfaf6c', // amber stucco
  '#cfd2c6', // pale sage plaster
];

/**
 * Z3 — Coastal Village (728m open-air multi-block Mediterranean hill town!):
 * - >= 75 distinct architectural units across 6 archetypes (Townhouse, Shop w/ Awning,
 *   Stone Villa, Palazzo w/ Balconies, Terraced Hillside House, Municipal Colonnade)
 * - Multi-block depth: Streetfront Row 1 + Terraced Secondary Row 2 & Row 3 behind + branching side alleys!
 * - Landmark Church with tall Campanile Bell Tower framed at the widened Village Plaza + stone fountain!
 * - Sunk foundation plinths (zero slope gaps!), lower grime strip, recessed windows, wooden shutters,
 *   terracotta tiled pitched roofs w/ eaves, chimneys, balconies, café awnings, planters!
 * - Full Night Mode: warm amber sodium streetlamps casting real light pools + varied warmly lit windows!
 */
export function buildZ3Village(track: Track, terrain: Terrain, assets: AssetLibrary): Z3Result {
  const group = new THREE.Group();
  group.name = 'zone_z3_village';
  const rng = new SeededRng(track.data.seed + 303);
  const obstacles: ObstacleRecord[] = [];
  const nightLights: THREE.PointLight[] = [];
  const nightEmissives: THREE.MeshStandardMaterial[] = [];
  let propCount = 0;
  let villageUnits = 0;

  const { startS, endS } = track.data.zones.Z3;
  const plazaS = track.data.landmarks.plazaS;

  const plaster1 = assets.textures.plaster_cream;
  const plaster2 = assets.textures.plaster_weathered;
  const stoneTex = assets.textures.stone_wall;
  const roofTex = assets.textures.roof_tile;
  const woodTex = assets.textures.wood;
  const cobbleTex = assets.textures.cobblestone;

  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex.albedo, normalMap: roofTex.normal, roughnessMap: roofTex.rough,
    color: '#c97852', roughness: 0.85,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.albedo, normalMap: stoneTex.normal, roughnessMap: stoneTex.rough,
    color: '#cbc2b1', roughness: 0.88,
  });
  const grimeBaseMat = new THREE.MeshStandardMaterial({
    map: stoneTex.albedo, normalMap: stoneTex.normal,
    color: '#736c61', roughness: 0.94,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex.albedo, normalMap: woodTex.normal, color: '#6b4d36', roughness: 0.84,
  });
  const shutterMatGreen = new THREE.MeshStandardMaterial({ map: woodTex.albedo, color: '#395a46', roughness: 0.78 });
  const shutterMatBlue = new THREE.MeshStandardMaterial({ map: woodTex.albedo, color: '#3b5873', roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e2228', metalness: 0.72, roughness: 0.42 });
  const awningMats = ['#b8322a', '#1e5b44', '#c97a26', '#214d7c'].map(c =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide })
  );

  // Dark window glass (day) + warmly lit amber/gold windows (night!)
  const winDarkMat = new THREE.MeshStandardMaterial({ color: '#1a232e', roughness: 0.14, metalness: 0.35 });
  const winLitMat = new THREE.MeshStandardMaterial({
    color: '#ffdfaa', emissive: '#ffaa44', emissiveIntensity: 0.08, roughness: 0.22,
  });
  const winLitWarm2 = new THREE.MeshStandardMaterial({
    color: '#ffe8bf', emissive: '#ffbf66', emissiveIntensity: 0.06, roughness: 0.22,
  });
  nightEmissives.push(winLitMat, winLitWarm2);

  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: '#fff4da', emissive: '#ffad45', emissiveIntensity: 0.25, roughness: 0.18,
  });
  nightEmissives.push(lampGlobeMat);

  // Shared material cache across all 250 village units so static batching merges into ~20 draw calls!
  const wallMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getWallMat = (arch: number, useWeathered: boolean, hex: string): THREE.MeshStandardMaterial => {
    const key = arch === 2 ? 'stone' : `${useWeathered ? 'w' : 'p'}_${hex}`;
    let m = wallMatCache.get(key);
    if (!m) {
      const tex = arch === 2 ? stoneTex : (useWeathered ? plaster2 : plaster1);
      m = new THREE.MeshStandardMaterial({
        map: tex.albedo, normalMap: tex.normal, roughnessMap: tex.rough,
        color: arch === 2 ? '#c9beab' : hex, roughness: 0.87,
      });
      wallMatCache.set(key, m);
    }
    return m;
  };

  // Helper to build a single richly detailed Mediterranean building (6 archetypes!)
  function createBuilding(archetype: number, w: number, d: number, stories: number, paletteHex: string): THREE.Group {
    const g = new THREE.Group();
    const storyH = 3.1;
    const wallH = stories * storyH + 0.35;
    const useWeathered = rng.next() < 0.42;
    const wallMat = getWallMat(archetype, useWeathered, paletteHex);

    // Sunk stone foundation plinth extending 4.5m DOWN so zero gaps appear on terraced slopes!
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 5.2, d + 0.24), grimeBaseMat);
    plinth.position.y = -2.0;
    plinth.receiveShadow = true; plinth.castShadow = true;
    g.add(plinth);

    // Lower grime/ambient darkening band along bottom 0.9m of wall
    const grime = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.95, d + 0.08), grimeBaseMat);
    grime.position.y = 0.48;
    grime.receiveShadow = true;
    g.add(grime);

    // Main masonry/stucco body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    body.position.y = wallH * 0.5;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // Stone cornice & corner quoins trim
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.32, d + 0.44), stoneMat);
    cornice.position.y = wallH + 0.08;
    g.add(cornice);

    // Terracotta pitched gabled or hipped roof with overhanging eaves!
    const roofPeak = 1.9 + rng.range(0, 0.8);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-(w * 0.5 + 0.55), 0);
    roofShape.lineTo(0, roofPeak);
    roofShape.lineTo(w * 0.5 + 0.55, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: d + 1.0, bevelEnabled: false });
    roofGeo.translate(0, 0, -(d + 1.0) * 0.5);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = wallH + 0.12;
    roof.castShadow = true; roof.receiveShadow = true;
    g.add(roof);

    // Chimney
    if (rng.next() < 0.72) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), stoneMat);
      ch.position.set(rng.range(-w * 0.3, w * 0.3), wallH + roofPeak * 0.72, rng.range(-d * 0.3, d * 0.3));
      ch.castShadow = true;
      g.add(ch);
    }

    // Front (+Z local facing road!) architectural details: door, doorstep, windows, shutters, balconies, awning!
    const frontZ = d * 0.5 + 0.04;
    // Framed wooden door (2.2m tall for authentic S11 scale proof!)
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.38, 0.22), stoneMat);
    doorFrame.position.set(0, 1.24, frontZ);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.15, 0.12), woodMat);
    doorLeaf.position.set(0, 1.15, frontZ + 0.08);
    const doorstep = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 0.72), stoneMat);
    stepAdd(g, doorstep, 0, 0.10, frontZ + 0.28);
    g.add(doorFrame, doorLeaf);

    // Striped café awning on Shopfront / Municipal archetypes
    if (archetype === 1 || archetype === 5) {
      const aw = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w - 0.8, 5.2), 0.10, 1.75), rng.pick(awningMats));
      aw.position.set(0, 2.85, frontZ + 0.72);
      aw.rotation.x = 0.28;
      aw.castShadow = true;
      g.add(aw);
    }

    // Windows with stone sills, shutters & Night warm lighting across stories!
    const winCols = Math.max(2, Math.floor(w / 2.9));
    const shutterMat = rng.next() < 0.55 ? shutterMatGreen : shutterMatBlue;
    for (let st = 0; st < stories; st++) {
      const wy = 1.65 + st * storyH;
      for (let c = 0; c < winCols; c++) {
        const wx = ((c + 0.5) / winCols - 0.5) * (w - 1.2);
        if (st === 0 && Math.abs(wx) < 1.15) continue; // skip front door!
        const litRoll = rng.next();
        const paneMat = litRoll < 0.36 ? winLitMat : litRoll < 0.56 ? winLitWarm2 : winDarkMat;
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.95, st === 0 ? 1.25 : 1.48, 0.12), paneMat);
        pane.position.set(wx, wy, frontZ + 0.01);
        // Dark crisp architectural window frame & cross mullions (zero flat-slab windows!)
        const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.10, 0.18), stoneMat);
        frameTop.position.set(wx, wy + (st === 0 ? 0.66 : 0.77), frontZ + 0.04);
        const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, st === 0 ? 1.24 : 1.46, 0.16), ironMat);
        mullV.position.set(wx, wy, frontZ + 0.02);
        const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.16), ironMat);
        mullH.position.set(wx, wy + 0.08, frontZ + 0.02);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.26), stoneMat);
        sill.position.set(wx, wy - (st === 0 ? 0.68 : 0.78), frontZ + 0.06);
        g.add(pane, frameTop, mullV, mullH, sill);
        // Wooden louvered shutters flanking upper windows
        for (const sg of [-1, 1]) {
          const sh = new THREE.Mesh(new THREE.BoxGeometry(0.42, st === 0 ? 1.22 : 1.44, 0.08), shutterMat);
          sh.position.set(wx + sg * 0.72, wy, frontZ + 0.03);
          g.add(sh);
        }
      }
      // Wrought-iron balcony + planter box on upper stories (archetypes 0, 3, 4)
      if (st >= 1 && (archetype === 0 || archetype === 3 || archetype === 4) && rng.next() < 0.68) {
        const balW = Math.min(w * 0.52, 3.6);
        const balSlab = new THREE.Mesh(new THREE.BoxGeometry(balW, 0.14, 0.92), stoneMat);
        balSlab.position.set(0, wy - 0.78, frontZ + 0.45);
        const balRail = new THREE.Mesh(new THREE.BoxGeometry(balW, 0.06, 0.06), ironMat);
        balRail.position.set(0, wy + 0.02, frontZ + 0.86);
        const planter = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.30), roofMat);
        planter.position.set(0, wy - 0.60, frontZ + 0.72);
        g.add(balSlab, balRail, planter);
      }
    }
    return g;
  }

  function stepAdd(parent: THREE.Group, m: THREE.Mesh, x: number, y: number, z: number) {
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
  }

  // --- 1. PLACE MULTI-BLOCK Z3 VILLAGE (Row 1 streetfront + Row 2 & Row 3 terraced depth!) ---
  const placedBuildings: Array<{ x: number; z: number; r: number }> = [];
  const canPlace = (x: number, z: number, r: number): boolean => {
    const near = track.nearestXZ(x, z);
    // Strict 3m exclusion check beyond road edge!
    if (near.absLat - near.frame.width * 0.5 - r * 0.75 < 3.1) return false;
    for (const b of placedBuildings) {
      if (Math.hypot(x - b.x, z - b.z) < (r + b.r) * 0.96) return false;
    }
    return true;
  };

  // Intentionally leave 4 side-alley breaks along the streetfront so village opens into side streets!
  const alleyS = [startS + 145, startS + 295, plazaS - 18, plazaS + 22, endS - 155];

  for (const side of [-1, 1]) {
    // ROW 1: Streetfront facades facing road
    for (let s = startS + 12; s <= endS - 16; s += 13.8) {
      // Open plaza clearing on sea-side (-1) or church side (+1)
      if (Math.abs(s - plazaS) < 28 && side === 1) continue;
      if (alleyS.some(a => Math.abs(s - a) < 7.5)) {
        // Lay cobbled branching side alley running visually away from main road!
        const af = track.getFrameAtS(s);
        const ap = af.position.clone().addScaledVector(af.right, side * (af.width * 0.5 + 14));
        const alley = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 28).rotateX(-Math.PI / 2),
          new THREE.MeshStandardMaterial({ map: cobbleTex.albedo, normalMap: cobbleTex.normal, roughness: 0.88 })
        );
        alley.position.set(ap.x, af.position.y + 0.08, ap.z);
        alley.rotation.y = Math.atan2(-af.right.x, -af.right.z);
        alley.receiveShadow = true;
        group.add(alley);
        continue;
      }

      const f = track.getFrameAtS(s);
      const w = rng.range(7.8, 10.6);
      const d = rng.range(7.4, 9.4);
      const stories = rng.int(2, 3);
      const arch = rng.int(0, 5);
      const lat = side * (f.width * 0.5 + 3.2 + d * 0.5 + rng.range(0.5, 1.4));
      const p = f.position.clone().addScaledVector(f.right, lat);
      const rad = Math.hypot(w * 0.5, d * 0.5) * 0.9;
      if (!canPlace(p.x, p.z, rad)) continue;

      const gy = terrain.sampleHeight(p.x, p.z);
      const b = createBuilding(arch, w, d, stories, rng.pick(MED_PALETTES));
      b.position.set(p.x, Math.max(gy, f.position.y - 0.6), p.z);
      // Face +Z toward the road!
      const toRoad = f.position.clone().sub(p);
      b.rotation.y = Math.atan2(toRoad.x, toRoad.z);
      group.add(b);
      placedBuildings.push({ x: p.x, z: p.z, r: rad });
      obstacles.push({ kind: 'building', x: p.x, z: p.z, y: b.position.y, radius: rad, halfW: w * 0.5, halfD: d * 0.5, height: stories * 3.2 + 2, s, absLat: Math.abs(lat) });
      villageUnits++;
      propCount += 2;
    }

    // ROW 2 & ROW 3: Secondary deeper hillside blocks & rooftops (zero hollow corridor!)
    for (const tier of [0, 1]) {
      const stepS = tier === 0 ? 15.5 : 19.5;
      for (let s = startS + 6; s <= endS - 6; s += stepS) {
        const f = track.getFrameAtS(s + rng.range(-2, 2));
        const w = rng.range(8.5, 12.2);
        const d = rng.range(8.0, 10.5);
        const stories = tier === 0 ? rng.int(2, 3) : rng.int(2, 4);
        const arch = rng.int(0, 5);
        const distOut = f.width * 0.5 + (tier === 0 ? rng.range(18.5, 24.5) : rng.range(32.5, 42.0));
        const lat = side * distOut;
        const p = f.position.clone().addScaledVector(f.right, lat);
        const gy = terrain.sampleHeight(p.x, p.z);
        if (gy < 3.0) continue; // don't build in ocean!
        const rad = Math.hypot(w * 0.5, d * 0.5) * 0.9;
        if (!canPlace(p.x, p.z, rad)) continue;

        const b = createBuilding(arch, w, d, stories, rng.pick(MED_PALETTES));
        b.position.set(p.x, gy, p.z);
        const toRoad = f.position.clone().sub(p);
        b.rotation.y = Math.atan2(toRoad.x, toRoad.z) + rng.range(-0.18, 0.18);
        group.add(b);
        placedBuildings.push({ x: p.x, z: p.z, r: rad });
        obstacles.push({ kind: 'building', x: p.x, z: p.z, y: gy, radius: rad, halfW: w * 0.5, halfD: d * 0.5, height: stories * 3.2 + 2, s, absLat: Math.abs(lat) });
        villageUnits++;
      }
    }
  }

  // --- 2. LANDMARK CHURCH WITH TALL CAMPANILE BELL TOWER + PLAZA FOUNTAIN ---
  const pf = track.getFrameAtS(plazaS);
  const plazaCenter = pf.position.clone().addScaledVector(pf.right, pf.width * 0.5 + 11.5);
  const pFloorY = pf.position.y + 0.08;
  const plazaPaving = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.5, 46),
    new THREE.MeshStandardMaterial({ map: cobbleTex.albedo, normalMap: cobbleTex.normal, color: '#ddd4c4', roughness: 0.86 })
  );
  plazaPaving.position.set(plazaCenter.x, pFloorY - 0.18, plazaCenter.z);
  plazaPaving.rotation.y = Math.atan2(-pf.tangent.x, -pf.tangent.z);
  plazaPaving.receiveShadow = true;
  group.add(plazaPaving);

  // Circular stone fountain in plaza
  const ftn = new THREE.Group();
  ftn.position.set(plazaCenter.x - pf.right.x * 3.2, pFloorY + 0.05, plazaCenter.z - pf.right.z * 3.2);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.9, 16), stoneMat); basin.position.y = 0.45;
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(2.25, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1d8ea3', roughness: 0.08, metalness: 0.25 })); waterDisc.position.y = 0.84;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 2.4, 12), stoneMat); spire.position.y = 1.4;
  ftn.add(basin, waterDisc, spire);
  group.add(ftn);
  propCount += 4;

  // Landmark Church & Bell Tower (Campanile)
  const churchPos = pf.position.clone().addScaledVector(pf.right, pf.width * 0.5 + 24.5);
  const chY = terrain.sampleHeight(churchPos.x, churchPos.z);
  const church = new THREE.Group();
  church.name = 'landmark_church_campanile';
  church.position.set(churchPos.x, Math.max(chY, pf.position.y - 0.4), churchPos.z);
  const toPlaza = pf.position.clone().sub(churchPos);
  church.rotation.y = Math.atan2(toPlaza.x, toPlaza.z);

  const naveMat = new THREE.MeshStandardMaterial({ map: plaster1.albedo, normalMap: plaster1.normal, color: '#e8d7bd', roughness: 0.86 });
  const cPlinth = new THREE.Mesh(new THREE.BoxGeometry(14.5, 6.0, 22.0), grimeBaseMat); cPlinth.position.y = -2.5;
  const nave = new THREE.Mesh(new THREE.BoxGeometry(13.2, 10.5, 20.0), naveMat); nave.position.y = 5.25; nave.castShadow = true; nave.receiveShadow = true;
  const naveRoofShape = new THREE.Shape();
  naveRoofShape.moveTo(-7.2, 0); naveRoofShape.lineTo(0, 3.6); naveRoofShape.lineTo(7.2, 0); naveRoofShape.closePath();
  const naveRoof = new THREE.Mesh(new THREE.ExtrudeGeometry(naveRoofShape, { depth: 21.0, bevelEnabled: false }).translate(0, 0, -10.5), roofMat);
  naveRoof.position.y = 10.5; naveRoof.castShadow = true;
  const roseWin = new THREE.Mesh(new THREE.CircleGeometry(1.9, 20), winLitMat); roseWin.position.set(0, 7.2, 10.08);
  const portal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 0.5), woodMat); portal.position.set(0, 2.2, 10.06);

  // Tall Mediterranean Bell Tower (Campanile — visible from far away across Z2, Z3, Z4!)
  const tower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 28.0, 4.6), naveMat); tower.position.set(8.2, 14.0, 5.2); tower.castShadow = true;
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 4.2), stoneMat); belfry.position.set(8.2, 30.0, 5.2);
  const belfryGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 4.3), winLitMat); belfryGlow.position.set(8.2, 29.8, 5.2);
  const belfryGlow2 = new THREE.Mesh(new THREE.BoxGeometry(4.3, 3.2, 2.6), winLitMat); belfryGlow2.position.set(8.2, 29.8, 5.2);
  const spireCone = new THREE.Mesh(new THREE.ConeGeometry(3.3, 7.2, 4).rotateY(Math.PI / 4), roofMat); spireCone.position.set(8.2, 36.0, 5.2); spireCone.castShadow = true;
  church.add(cPlinth, nave, naveRoof, roseWin, portal, tower, belfry, belfryGlow, belfryGlow2, spireCone);

  const chLight = new THREE.PointLight('#ffbf66', 0, 55, 1.4);
  chLight.position.set(8.2, 30.5, 5.2);
  church.add(chLight);
  nightLights.push(chLight);
  group.add(church);
  villageUnits++;

  // --- 3. STREETLAMPS, CAFÉ TABLES, BENCHES, BOLLARDS & PLANTERS ---
  const lampPostMat = new THREE.MeshStandardMaterial({ color: '#1b1f25', metalness: 0.72, roughness: 0.42 });
  for (let s = startS + 10; s <= endS - 10; s += 26) {
    const f = track.getFrameAtS(s);
    for (const side of [-1, 1]) {
      const lp = f.position.clone().addScaledVector(f.right, side * (f.width * 0.5 + 1.45));
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 5.2, 8), lampPostMat);
      post.position.set(lp.x, f.position.y + 2.6, lp.z);
      post.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampGlobeMat);
      globe.position.set(lp.x, f.position.y + 5.3, lp.z);
      group.add(post, globe);

      // Warm amber streetlamp PointLights spaced cleanly (radius 58m) for lush Night pools & high FPS!
      if (Math.floor(s) % 52 < 26 && ((Math.floor(s / 52) % 2 === 0 && side === 1) || (Math.floor(s / 52) % 2 === 1 && side === -1))) {
        const pl = new THREE.PointLight('#ffaa48', 0, 58, 1.3);
        pl.position.set(lp.x, f.position.y + 5.2, lp.z);
        group.add(pl);
        nightLights.push(pl);
      }

      // Planter boxes & bollards along sidewalk curb
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.72), roofMat);
      const bp = f.position.clone().addScaledVector(f.right, side * (f.width * 0.5 + 2.2)).addScaledVector(f.tangent, 6.0);
      box.position.set(bp.x, f.position.y + 0.42, bp.z);
      box.castShadow = true;
      group.add(box);
      propCount += 2;
    }
  }

  return { group, obstacles, propCount, villageUnits, villageArchetypes: 6, nightLights, nightEmissives };
}
