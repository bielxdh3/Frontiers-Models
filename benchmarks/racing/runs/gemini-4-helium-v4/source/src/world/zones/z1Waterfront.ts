import * as THREE from 'three';
import type { Track } from '../track';
import type { Terrain } from '../terrain';
import type { AssetLibrary } from '../../core/assets';
import type { ObstacleRecord } from '../../types';
import { SeededRng } from '../../core/rng';

export interface Z1Result {
  group: THREE.Group;
  obstacles: ObstacleRecord[];
  propCount: number;
  nightLights: THREE.PointLight[];
  nightEmissives: THREE.MeshStandardMaterial[];
  animatedFlags: THREE.Mesh[];
  animatedBoats: THREE.Group[];
  lighthouseBeam: THREE.Group;
  rockFoamRings: THREE.Mesh[];
}

export function buildZ1Waterfront(track: Track, terrain: Terrain, assets: AssetLibrary): Z1Result {
  const group = new THREE.Group();
  group.name = 'zone_z1_waterfront';
  const rng = new SeededRng(track.data.seed + 101);
  const obstacles: ObstacleRecord[] = [];
  const nightLights: THREE.PointLight[] = [];
  const nightEmissives: THREE.MeshStandardMaterial[] = [];
  const animatedFlags: THREE.Mesh[] = [];
  const animatedBoats: THREE.Group[] = [];
  const rockFoamRings: THREE.Mesh[] = [];
  let propCount = 0;

  const stoneTex = assets.textures.stone_wall;
  const woodTex = assets.textures.wood;
  const rockTex = assets.textures.rock;
  const plasterTex = assets.textures.plaster_cream;

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.albedo, normalMap: stoneTex.normal, roughnessMap: stoneTex.rough,
    color: '#dfd5c3', roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex.albedo, normalMap: woodTex.normal, roughnessMap: woodTex.rough,
    color: '#a88a68', roughness: 0.90,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#2b323b', metalness: 0.78, roughness: 0.34,
  });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: '#fff4dc', emissive: '#ffbb5c', emissiveIntensity: 0.25, roughness: 0.2,
  });
  nightEmissives.push(lampGlobeMat);

  // --- 1. START / FINISH TRUSS GANTRY & NIGHT FLOODLIGHTS ---
  const sfFrame = track.getFrameAtS(track.data.startFinishS);
  const gantry = new THREE.Group();
  gantry.name = 'start_finish_gantry';
  gantry.position.copy(sfFrame.position);
  gantry.rotation.y = Math.atan2(-sfFrame.tangent.x, -sfFrame.tangent.z);

  const span = sfFrame.width + 4.4;
  const gH = 7.8;
  for (const sgn of [-1, 1]) {
    // Grounded concrete footing + twin steel truss columns
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 1.1), stoneMat);
    foot.position.set(sgn * (span * 0.5), 0.3, 0);
    foot.castShadow = true; foot.receiveShadow = true;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, gH, 0.45), steelMat);
    col.position.set(sgn * (span * 0.5), gH * 0.5, 0);
    col.castShadow = true;
    gantry.add(foot, col);
  }
  const crossTop = new THREE.Mesh(new THREE.BoxGeometry(span + 0.8, 0.42, 0.72), steelMat);
  crossTop.position.set(0, gH - 0.15, 0);
  crossTop.castShadow = true;
  const crossBot = new THREE.Mesh(new THREE.BoxGeometry(span + 0.8, 0.32, 0.72), steelMat);
  crossBot.position.set(0, gH - 1.55, 0);
  crossBot.castShadow = true;
  gantry.add(crossTop, crossBot);

  // Race Banner ("COSTA AURELIA")
  const bc = document.createElement('canvas');
  bc.width = 1024; bc.height = 192;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#121a26'; bctx.fillRect(0, 0, 1024, 192);
  bctx.fillStyle = '#d97706'; bctx.fillRect(0, 0, 1024, 14); bctx.fillRect(0, 178, 1024, 14);
  bctx.fillStyle = '#f8fafc'; bctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
  bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
  bctx.fillText('COSTA AURELIA', 512, 90);
  bctx.fillStyle = '#f59e0b'; bctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
  bctx.fillText('GRAND CIRCUIT  ·  MEDITERRANEAN COAST', 512, 146);
  const bannerTex = new THREE.CanvasTexture(bc);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.anisotropy = 8;
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex, emissive: '#ffeed2', emissiveMap: bannerTex, emissiveIntensity: 0.18, roughness: 0.45,
  });
  nightEmissives.push(bannerMat);
  const bannerF = new THREE.Mesh(new THREE.PlaneGeometry(span - 1.0, 1.52), bannerMat);
  bannerF.position.set(0, gH - 0.85, 0.38);
  const bannerB = bannerF.clone();
  bannerB.rotation.y = Math.PI;
  bannerB.position.z = -0.38;
  gantry.add(bannerF, bannerB);

  // Starting light pods & Night gantry floodlights
  for (let i = -2; i <= 2; i++) {
    const flood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.24), lampGlobeMat);
    flood.position.set(i * 2.4, gH - 1.72, 0);
    gantry.add(flood);
  }
  const gLight = new THREE.PointLight('#ffe2b0', 0, 48, 1.5);
  gLight.position.set(0, gH - 2.0, 0);
  gantry.add(gLight);
  nightLights.push(gLight);
  group.add(gantry);
  propCount += 4;

  // --- 2. LOW SEASIDE STONE PROMENADE WALLS, FLAGS & STREETLAMPS ---
  const z1End = track.data.zones.Z1.endS;
  const wallGeo = new THREE.BoxGeometry(0.55, 1.15, 3.9);
  const capGeo = new THREE.BoxGeometry(0.68, 0.14, 4.0);
  const wallPts: THREE.Matrix4[] = [];
  const capPts: THREE.Matrix4[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f252c', metalness: 0.6, roughness: 0.45 });
  const flagMats = ['#c82333', '#f59e0b', '#0ea5e9', '#f8fafc'].map(c =>
    new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.72 })
  );

  for (let s = 20; s < z1End - 40; s += 4.0) {
    const f = track.getFrameAtS(s);
    const hw = f.width * 0.5;
    const yaw = Math.atan2(-f.tangent.x, -f.tangent.z);

    // Sea-side low stone promenade wall (-X / left side)
    const wp = f.position.clone().addScaledVector(f.right, -(hw + 3.25));
    const th = terrain.sampleHeight(wp.x, wp.z);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(wp.x, Math.max(wp.y, th) + 0.12, wp.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      new THREE.Vector3(1, 1, 1)
    );
    wallPts.push(m);
    const mc = new THREE.Matrix4().compose(
      new THREE.Vector3(wp.x, Math.max(wp.y, th) + 0.72, wp.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      new THREE.Vector3(1, 1, 1)
    );
    capPts.push(mc);
    obstacles.push({ kind: 'wall', x: wp.x, z: wp.z, y: wp.y, radius: 0.5, height: 1.0, s, absLat: hw + 3.25 });

    // Waving coastal banners / flags every 28m
    if (Math.floor(s) % 28 < 4) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 5.2, 8), poleMat);
      pole.position.set(wp.x, wp.y + 2.6, wp.z);
      pole.castShadow = true;
      group.add(pole);
      const flagGeo = new THREE.PlaneGeometry(1.4, 0.72, 6, 2);
      flagGeo.translate(0.7, 0, 0);
      const flag = new THREE.Mesh(flagGeo, rng.pick(flagMats));
      flag.position.set(wp.x, wp.y + 4.75, wp.z);
      flag.rotation.y = yaw + 0.35;
      group.add(flag);
      animatedFlags.push(flag);
      propCount += 2;
    }

    // Coastal promenade streetlamps every 32m (Night glow!)
    if (Math.floor(s) % 32 < 4) {
      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.6, 8), poleMat);
      const armPos = f.position.clone().addScaledVector(f.right, hw + 2.6);
      const ay = terrain.sampleHeight(armPos.x, armPos.z);
      lampPost.position.set(armPos.x, ay + 2.7, armPos.z);
      lampPost.castShadow = true;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampGlobeMat);
      globe.position.set(armPos.x, ay + 5.6, armPos.z);
      group.add(lampPost, globe);
      if (Math.floor(s) % 128 < 4) {
        const pl = new THREE.PointLight('#ffbe6b', 0, 56, 1.35);
        pl.position.set(armPos.x, ay + 5.4, armPos.z);
        group.add(pl);
        nightLights.push(pl);
      }
      propCount += 2;
    }
  }

  const wallInst = new THREE.InstancedMesh(wallGeo, stoneMat, wallPts.length);
  const capInst = new THREE.InstancedMesh(capGeo, stoneMat, capPts.length);
  wallPts.forEach((mat, i) => wallInst.setMatrixAt(i, mat));
  capPts.forEach((mat, i) => capInst.setMatrixAt(i, mat));
  wallInst.castShadow = true; wallInst.receiveShadow = true;
  capInst.castShadow = true; capInst.receiveShadow = true;
  group.add(wallInst, capInst);
  propCount += Math.round(wallPts.length * 0.25);

  // --- 3. WOODEN BEACH SNOW-FENCING (Ref 03!) ---
  const slatGeo = new THREE.BoxGeometry(0.05, 1.05, 0.14);
  const slatMats: THREE.Matrix4[] = [];
  for (let s = 30; s < z1End - 80; s += 26) {
    if (rng.next() < 0.25) continue;
    const f = track.getFrameAtS(s);
    const baseLat = -(f.width * 0.5 + rng.range(7.5, 14.5));
    const fenceLen = rng.range(10, 18);
    for (let d = 0; d < fenceLen; d += 0.42) {
      const fp = track.getFrameAtS(s + d).position.clone().addScaledVector(f.right, baseLat + Math.sin(d * 0.25) * 1.1);
      const gy = terrain.sampleHeight(fp.x, fp.z);
      if (gy < 0.6) continue;
      const tilt = rng.range(-0.08, 0.08);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, Math.atan2(-f.tangent.x, -f.tangent.z), tilt));
      slatMats.push(new THREE.Matrix4().compose(new THREE.Vector3(fp.x, gy + 0.45, fp.z), q, new THREE.Vector3(1, rng.range(0.88, 1.08), 1)));
    }
    propCount += 2;
  }
  const slatInst = new THREE.InstancedMesh(slatGeo, woodMat, slatMats.length);
  slatMats.forEach((m, i) => slatInst.setMatrixAt(i, m));
  slatInst.castShadow = true; slatInst.receiveShadow = true;
  group.add(slatInst);

  // --- 4. COASTAL ROCKS & SEA STACKS WITH ANIMATED FOAM RINGS (Ref 04!) ---
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex.albedo, normalMap: rockTex.normal, roughnessMap: rockTex.rough,
    color: '#c9beae', roughness: 0.90,
  });
  const foamRingMat = new THREE.MeshBasicMaterial({
    color: '#f2f5f7', transparent: true, opacity: 0.52, depthWrite: false, side: THREE.DoubleSide,
  });

  for (let i = 0; i < 48; i++) {
    const s = rng.range(20, z1End + 240);
    const f = track.getFrameAtS(s);
    const lat = -(f.width * 0.5 + rng.range(26, 95));
    const p = f.position.clone().addScaledVector(f.right, lat);
    const gy = terrain.sampleHeight(p.x, p.z);
    if (gy > 1.8) continue;

    const rScale = rng.range(1.8, 5.2);
    const rg = new THREE.DodecahedronGeometry(1.0, 3);
    const rPos = rg.getAttribute('position');
    for (let v = 0; v < rPos.count; v++) {
      const vx = rPos.getX(v), vy = rPos.getY(v), vz = rPos.getZ(v);
      const n = 1.0 + 0.22 * Math.sin(vx * 3.1 + i) * Math.cos(vz * 2.7 - i) + 0.12 * Math.sin(vy * 4.5);
      rPos.setXYZ(v, vx * n, vy * 0.65 * n, vz * n);
    }
    rg.computeVertexNormals();
    const rock = new THREE.Mesh(rg, rockMat);
    rock.position.set(p.x, Math.max(gy, -0.4) + rScale * 0.28, p.z);
    rock.scale.set(rScale * rng.range(1.0, 1.8), rScale * rng.range(0.65, 1.35), rScale * rng.range(0.9, 1.5));
    rock.rotation.set(rng.range(-0.15, 0.15), rng.range(0, Math.PI * 2), rng.range(-0.15, 0.15));
    rock.castShadow = true; rock.receiveShadow = true;
    group.add(rock);

    if (gy < 0.35) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(rScale * 0.95, rScale * 1.48, 24).rotateX(-Math.PI / 2), foamRingMat.clone());
      ring.position.set(p.x, track.seaLevel + 0.09, p.z);
      ring.userData.baseScale = 1.0;
      ring.userData.phase = rng.range(0, Math.PI * 2);
      group.add(ring);
      rockFoamRings.push(ring);
    }
    propCount++;
  }

  // --- 5. MOORED MEDITERRANEAN FISHING BOATS ---
  const hullWhite = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.45 });
  const hullBlue = new THREE.MeshStandardMaterial({ color: '#1b649c', roughness: 0.50 });
  const hullRed = new THREE.MeshStandardMaterial({ color: '#b8382c', roughness: 0.50 });
  for (let i = 0; i < 6; i++) {
    const s = 90 + i * 78;
    const f = track.getFrameAtS(s);
    const bp = f.position.clone().addScaledVector(f.right, -(f.width * 0.5 + rng.range(60, 115)));
    if (terrain.sampleHeight(bp.x, bp.z) > -1.0) continue;
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 6.4), hullWhite);
    hull.position.y = 0.28;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.28, 6.5), i % 2 === 0 ? hullBlue : hullRed);
    trim.position.y = 0.72;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 2.0), hullWhite);
    cabin.position.set(0, 1.32, 0.3);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.8, 6), woodMat);
    mast.position.set(0, 2.8, -0.9);
    boat.add(hull, trim, cabin, mast);
    boat.position.set(bp.x, track.seaLevel, bp.z);
    boat.rotation.y = rng.range(0, Math.PI * 2);
    boat.userData.phase = rng.range(0, Math.PI * 2);
    group.add(boat);
    animatedBoats.push(boat);
    propCount++;
  }

  // --- 6. ICONIC COASTAL LIGHTHOUSE ON HEADLAND ---
  const lh = track.data.landmarks.lighthouse;
  const lhY = terrain.sampleHeight(lh.x, lh.z);
  const lighthouse = new THREE.Group();
  lighthouse.name = 'landmark_lighthouse';
  lighthouse.position.set(lh.x, lhY - 0.8, lh.z);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 5.2, 16), stoneMat);
  lhBase.position.y = 2.6;
  const towerWhite = new THREE.MeshStandardMaterial({
    map: plasterTex.albedo, normalMap: plasterTex.normal, color: '#f2ece2', roughness: 0.75,
  });
  const towerRed = new THREE.MeshStandardMaterial({ color: '#a82a24', roughness: 0.65 });
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.8, 9.0, 20), towerWhite); t1.position.y = 9.5; t1.castShadow = true;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 5.5, 20), towerRed);   t2.position.y = 16.5; t2.castShadow = true;
  const t3 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 8.0, 20), towerWhite); t3.position.y = 23.0; t3.castShadow = true;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 2.8, 1.2, 20), steelMat); gallery.position.y = 27.2;
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fff9e6', emissive: '#ffcf70', emissiveIntensity: 1.8, roughness: 0.1,
  });
  nightEmissives.push(lanternMat);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 14), lanternMat); lantern.position.y = 29.2;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.6, 16), towerRed); dome.position.y = 32.1;
  lighthouse.add(lhBase, t1, t2, t3, gallery, lantern, dome);

  // Rotating lighthouse volumetric beam (visible at Night!)
  const lighthouseBeam = new THREE.Group();
  lighthouseBeam.position.y = 29.2;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe4a8', transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const sgn of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(12, 95, 16, 1, true).rotateX(Math.PI / 2), beamMat);
    beam.position.z = sgn * 48;
    if (sgn < 0) beam.rotation.y = Math.PI;
    lighthouseBeam.add(beam);
  }
  lighthouse.add(lighthouseBeam);
  group.add(lighthouse);

  // Add coastal bollards & distance markers along inland side of Z1
  for (let s = 30; s < z1End; s += 20) {
    const f = track.getFrameAtS(s);
    const bp = f.position.clone().addScaledVector(f.right, f.width * 0.5 + 1.8);
    const gy = terrain.sampleHeight(bp.x, bp.z);
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.85, 8), stoneMat);
    bol.position.set(bp.x, gy + 0.38, bp.z);
    bol.castShadow = true;
    group.add(bol);
    propCount++;
  }

  return { group, obstacles, propCount, nightLights, nightEmissives, animatedFlags, animatedBoats, lighthouseBeam, rockFoamRings };
}
