import * as THREE from 'three';
import type { Track } from '../track';
import type { Terrain } from '../terrain';
import type { AssetLibrary } from '../../core/assets';
import type { ObstacleRecord } from '../../types';
import { SeededRng } from '../../core/rng';

export interface Z2Result {
  group: THREE.Group;
  obstacles: ObstacleRecord[];
  propCount: number;
}

/**
 * Z2 — Cliffside:
 * - W-beam steel guardrail + I-beam posts + concrete footings on sea-side (-X / left)
 * - Stratified limestone rock-mesh cliff cladding lining inner side (+X / right) and scree base
 * - Braking marker boards & chevron curve signs
 * - Coastal stone parapet overlook at the summit
 */
export function buildZ2Cliffside(track: Track, terrain: Terrain, assets: AssetLibrary): Z2Result {
  const group = new THREE.Group();
  group.name = 'zone_z2_cliffside';
  const rng = new SeededRng(track.data.seed + 202);
  const obstacles: ObstacleRecord[] = [];
  let propCount = 0;

  const { startS, endS } = track.data.zones.Z2;
  const rockTex = assets.textures.rock;
  const cliffTex = assets.textures.cliff;
  const stoneTex = assets.textures.stone_wall;

  const railMat = new THREE.MeshStandardMaterial({ color: '#c4cad2', metalness: 0.72, roughness: 0.38 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#5d6570', metalness: 0.65, roughness: 0.52 });
  const footingMat = new THREE.MeshStandardMaterial({ map: stoneTex.albedo, normalMap: stoneTex.normal, color: '#bfb7a8', roughness: 0.92 });
  const rockMat = new THREE.MeshStandardMaterial({
    map: cliffTex.albedo, normalMap: cliffTex.normal, roughnessMap: cliffTex.rough,
    color: '#d4c3aa', roughness: 0.90,
  });
  const boulderMat = new THREE.MeshStandardMaterial({
    map: rockTex.albedo, normalMap: rockTex.normal, roughnessMap: rockTex.rough,
    color: '#c9bba5', roughness: 0.89,
  });

  // Chevron curve sign texture (clean vector graphic)
  const sc = document.createElement('canvas');
  sc.width = 256; sc.height = 256;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#181a1f'; sctx.fillRect(0, 0, 256, 256);
  sctx.fillStyle = '#f59e0b';
  sctx.beginPath();
  sctx.moveTo(40, 24); sctx.lineTo(148, 24); sctx.lineTo(224, 128); sctx.lineTo(148, 232); sctx.lineTo(40, 232); sctx.lineTo(116, 128);
  sctx.closePath(); sctx.fill();
  const chevTex = new THREE.CanvasTexture(sc);
  chevTex.colorSpace = THREE.SRGBColorSpace;
  const chevMat = new THREE.MeshStandardMaterial({ map: chevTex, emissive: '#ff9d00', emissiveMap: chevTex, emissiveIntensity: 0.14, roughness: 0.35 });

  // Continuous smooth extruded W-beam steel guardrail ribbon along sea side (-X) — zero stair-stepping!
  const railPos: number[] = [];
  const railIdx: number[] = [];
  const postMatrices: THREE.Matrix4[] = [];
  const footMatrices: THREE.Matrix4[] = [];
  const qTmp = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const railStep = 2.6;
  let rCount = 0;

  for (let s = startS - 14; s <= endS + 10; s += railStep) {
    const f = track.getFrameAtS(s);
    const hw = f.width * 0.5;
    const p = f.position.clone().addScaledVector(f.right, -(hw + 1.15));
    const gy = terrain.sampleHeight(p.x, p.z);
    const yaw = Math.atan2(-f.tangent.x, -f.tangent.z);
    qTmp.setFromAxisAngle(up, yaw);

    // 4-vertex corrugated W-beam cross-section profile
    const nIn = f.right;
    const p0 = p.clone().addScaledVector(nIn, 0.08).addScaledVector(up, 0.84);
    const p1 = p.clone().addScaledVector(nIn, 0.14).addScaledVector(up, 0.72);
    const p2 = p.clone().addScaledVector(nIn, 0.06).addScaledVector(up, 0.62);
    const p3 = p.clone().addScaledVector(nIn, 0.14).addScaledVector(up, 0.50);
    for (const rp of [p0, p1, p2, p3]) railPos.push(rp.x, rp.y, rp.z);
    if (rCount > 0) {
      const a = (rCount - 1) * 4;
      const b = rCount * 4;
      for (let k = 0; k < 3; k++) {
        railIdx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
      }
    }
    rCount++;

    postMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + 0.34, p.z), qTmp, new THREE.Vector3(1, 1, 1)));
    footMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, Math.min(p.y, gy) - 0.08, p.z), qTmp, new THREE.Vector3(1, 1, 1)));
    obstacles.push({ kind: 'wall', x: p.x, z: p.z, y: p.y, radius: 0.35, height: 0.8, s, absLat: hw + 1.15 });

    // Reflector chevrons on high-curvature cliff corners
    if (Math.abs(f.curvature) > 0.011 && Math.floor(s) % 18 < 2.6) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.08), chevMat);
      sp.position.set(p.x, p.y + 1.55, p.z);
      sp.rotation.y = yaw + (f.curvature > 0 ? Math.PI : 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), postMat);
      pole.position.set(p.x, p.y + 0.78, p.z);
      group.add(sp, pole);
      propCount += 2;
    }
  }

  const railGeo = new THREE.BufferGeometry();
  railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
  railGeo.setIndex(railIdx);
  railGeo.computeVertexNormals();
  const railMesh = new THREE.Mesh(railGeo, railMat);
  railMesh.material.side = THREE.DoubleSide;
  railMesh.castShadow = true; railMesh.receiveShadow = true;
  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.92, 0.14), postMat, postMatrices.length);
  const footInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.20, 0.24, 0.35, 8), footingMat, footMatrices.length);
  postMatrices.forEach((m, i) => postInst.setMatrixAt(i, m));
  footMatrices.forEach((m, i) => footInst.setMatrixAt(i, m));
  postInst.castShadow = true;
  group.add(railMesh, postInst, footInst);
  propCount += Math.round(rCount * 0.4);

  // Inner limestone cliff rock cladding + scree boulders bridging cliff face to road verge!
  const cliffGeom = new THREE.DodecahedronGeometry(1.0, 2);
  const cp = cliffGeom.getAttribute('position');
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    // Stratified angular limestone ledges
    const strata = 1.0 + 0.18 * Math.sin(y * 5.2) + 0.15 * Math.sin(x * 3.5 + z * 2.9);
    cp.setXYZ(i, x * strata, y * strata, z * strata);
  }
  cliffGeom.computeVertexNormals();

  const cliffMatrices: THREE.Matrix4[] = [];
  const screeMatrices: THREE.Matrix4[] = [];

  for (let s = startS; s <= endS; s += 8.5) {
    const f = track.getFrameAtS(s);
    const hw = f.width * 0.5;
    // Tall rock outcrops clinging to inner cliff face (+X) — well outside 3m rigid exclusion!
    const distOut = hw + rng.range(8.5, 16.5);
    const cpw = f.position.clone().addScaledVector(f.right, distOut);
    const gy = terrain.sampleHeight(cpw.x, cpw.z);
    const sx = rng.range(4.2, 7.8);
    const sy = rng.range(5.0, 11.5);
    const sz = rng.range(5.0, 8.8);
    cliffMatrices.push(new THREE.Matrix4().compose(
      new THREE.Vector3(cpw.x, gy + sy * 0.25, cpw.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rng.range(-0.1, 0.1), rng.range(0, 6.28), rng.range(-0.12, 0.12))),
      new THREE.Vector3(sx, sy, sz)
    ));
    obstacles.push({ kind: 'boulder', x: cpw.x, z: cpw.z, y: gy, radius: sx * 0.65, height: sy, s, absLat: distOut });

    // Smaller scree rocks bridging cliff base to gravel road shoulder
    for (let k = 0; k < 2; k++) {
      const sLat = hw + rng.range(4.6, 8.2);
      const spw = f.position.clone().addScaledVector(f.right, sLat);
      const sgy = terrain.sampleHeight(spw.x, spw.z);
      const rs = rng.range(0.55, 1.35);
      screeMatrices.push(new THREE.Matrix4().compose(
        new THREE.Vector3(spw.x, sgy + rs * 0.15, spw.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rng.range(0, 3), rng.range(0, 6), rng.range(0, 3))),
        new THREE.Vector3(rs * 1.25, rs * 0.72, rs)
      ));
      obstacles.push({ kind: 'boulder', x: spw.x, z: spw.z, y: sgy, radius: rs, height: rs * 0.8, s, absLat: sLat });
    }
    propCount += 2;
  }

  const cliffInst = new THREE.InstancedMesh(cliffGeom, rockMat, cliffMatrices.length);
  cliffMatrices.forEach((m, i) => cliffInst.setMatrixAt(i, m));
  cliffInst.castShadow = true; cliffInst.receiveShadow = true;
  group.add(cliffInst);

  const screeInst = new THREE.InstancedMesh(cliffGeom, boulderMat, screeMatrices.length);
  screeMatrices.forEach((m, i) => screeInst.setMatrixAt(i, m));
  screeInst.castShadow = true; screeInst.receiveShadow = true;
  group.add(screeInst);

  return { group, obstacles, propCount };
}
