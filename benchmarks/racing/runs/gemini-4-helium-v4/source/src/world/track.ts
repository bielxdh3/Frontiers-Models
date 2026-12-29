import * as THREE from 'three';
import type { TrackJson, ZoneId } from '../types';
import { clamp, lerp } from '../core/rng';

export interface TrackFrame {
  s: number;
  u: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  width: number;
  bankRad: number;
  zone: ZoneId;
  curvature: number; // signed horizontal curvature (rad/m; positive = turning left / CCW, negative = turning right / CW)
  grade: number;     // dy/ds
  onBridge: boolean;
}

export interface NearestTrackResult {
  frame: TrackFrame;
  lateral: number; // signed distance along frame.right (positive = right side of road)
  absLat: number;
  distSq: number;
  index: number;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class Track {
  public readonly data: TrackJson;
  public readonly curve: THREE.CatmullRomCurve3;
  public readonly totalLength: number;
  public readonly frames: TrackFrame[] = [];
  public readonly frameStep: number;
  public readonly frameCount: number;
  public readonly seaLevel: number;
  public readonly maxGradePct: number;
  public readonly minCornerRadiusM: number;
  public readonly maxBankDeg: number;

  // Spatial lookup grid for ultra-fast closest-point queries from terrain/physics/placement
  private readonly cellSize = 40;
  private readonly grid = new Map<number, number[]>();

  constructor(data: TrackJson) {
    this.data = data;
    this.seaLevel = data.seaLevel;
    const pts = data.controlPoints.map(c => new THREE.Vector3(c.x, c.y, c.z));
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
    this.totalLength = this.curve.getLength();
    this.frameStep = 2.0;
    this.frameCount = Math.round(this.totalLength / this.frameStep);

    let maxG = 0;
    let minR = Infinity;
    let maxB = 0;

    for (let i = 0; i < this.frameCount; i++) {
      const u = i / this.frameCount;
      const s = u * this.totalLength;
      const position = this.curve.getPointAt(u);
      const tangent = this.curve.getTangentAt(u).normalize();
      const prevTan = this.curve.getTangentAt(((i - 2 + this.frameCount) % this.frameCount) / this.frameCount).normalize();
      const nextTan = this.curve.getTangentAt(((i + 2) % this.frameCount) / this.frameCount).normalize();
      const bankDeg = this.interpProp(u, 'bankDeg');
      if (Math.abs(bankDeg) > maxB) maxB = Math.abs(bankDeg);
      const bankRad = THREE.MathUtils.degToRad(bankDeg);

      const baseRight = new THREE.Vector3().crossVectors(tangent, WORLD_UP).normalize();
      const baseUp = new THREE.Vector3().crossVectors(baseRight, tangent).normalize();
      // Bank tilts right/up around tangent
      const right = baseRight.clone().applyAxisAngle(tangent, bankRad).normalize();
      const up = baseUp.clone().applyAxisAngle(tangent, bankRad).normalize();

      const horizLen = Math.hypot(tangent.x, tangent.z);
      const grade = tangent.y / Math.max(1e-4, horizLen);
      const gradePct = Math.abs(grade) * 100;
      if (gradePct > maxG) maxG = gradePct;

      const a1 = Math.atan2(prevTan.x, prevTan.z);
      const a2 = Math.atan2(nextTan.x, nextTan.z);
      let da = a2 - a1;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      const ds = 4 * this.frameStep;
      const curvature = da / ds;
      const r = Math.abs(curvature) > 1e-4 ? 1 / Math.abs(curvature) : 9999;
      if (r < minR) minR = r;

      const width = this.interpProp(u, 'width');
      const zone = this.zoneAtS(s);
      const onBridge = s >= data.bridge.startS && s <= data.bridge.endS;

      this.frames.push({ s, u, position, tangent, right, up, width, bankRad, zone, curvature, grade, onBridge });

      // Insert into spatial grid
      const cx = Math.floor(position.x / this.cellSize);
      const cz = Math.floor(position.z / this.cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const key = (cx + ox + 512) * 1024 + (cz + oz + 512);
          let list = this.grid.get(key);
          if (!list) {
            list = [];
            this.grid.set(key, list);
          }
          list.push(i);
        }
      }
    }

    this.maxGradePct = maxG;
    this.minCornerRadiusM = minR;
    this.maxBankDeg = maxB;

    // Anchor sequential checkpoints cleanly so index 0 sits right on startFinishS!
    const cpCount = data.checkpoints.length || 12;
    data.checkpoints = [];
    for (let i = 0; i < cpCount; i++) {
      const s = this.wrapS(data.startFinishS + (i / cpCount) * this.totalLength);
      const fr = this.getFrameAtS(s);
      data.checkpoints.push({
        index: i,
        s: Number(s.toFixed(1)),
        x: Number(fr.position.x.toFixed(2)),
        y: Number(fr.position.y.toFixed(2)),
        z: Number(fr.position.z.toFixed(2)),
      });
    }
  }

  private interpProp(u: number, key: 'width' | 'bankDeg'): number {
    const cps = this.data.controlPoints;
    const n = cps.length;
    const f = (((u % 1) + 1) % 1) * n;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const t = f - Math.floor(f);
    const st = t * t * (3 - 2 * t);
    return lerp(cps[i0][key], cps[i1][key], st);
  }

  wrapS(s: number): number {
    const L = this.totalLength;
    return ((s % L) + L) % L;
  }

  zoneAtS(s: number): ZoneId {
    const ws = this.wrapS(s);
    if (ws < this.data.zones.Z1.endS) return 'Z1';
    if (ws < this.data.zones.Z2.endS) return 'Z2';
    if (ws < this.data.zones.Z3.endS) return 'Z3';
    return 'Z4';
  }

  isOnBridge(s: number): boolean {
    const ws = this.wrapS(s);
    return ws >= this.data.bridge.startS && ws <= this.data.bridge.endS;
  }

  getFrameAtS(s: number): TrackFrame {
    const ws = this.wrapS(s);
    const f = (ws / this.totalLength) * this.frameCount;
    const i0 = Math.floor(f) % this.frameCount;
    const i1 = (i0 + 1) % this.frameCount;
    const t = f - Math.floor(f);
    const a = this.frames[i0];
    const b = this.frames[i1];

    const position = a.position.clone().lerp(b.position, t);
    const tangent = a.tangent.clone().lerp(b.tangent, t).normalize();
    const right = a.right.clone().lerp(b.right, t).normalize();
    const up = a.up.clone().lerp(b.up, t).normalize();
    return {
      s: ws,
      u: ws / this.totalLength,
      position,
      tangent,
      right,
      up,
      width: lerp(a.width, b.width, t),
      bankRad: lerp(a.bankRad, b.bankRad, t),
      zone: this.zoneAtS(ws),
      curvature: lerp(a.curvature, b.curvature, t),
      grade: lerp(a.grade, b.grade, t),
      onBridge: this.isOnBridge(ws),
    };
  }

  getWorldPoint(s: number, lateral: number, yOffset = 0): THREE.Vector3 {
    const f = this.getFrameAtS(s);
    return f.position
      .clone()
      .addScaledVector(f.right, lateral)
      .addScaledVector(f.up, yOffset);
  }

  /** Fast closest-point query in XZ space using spatial grid */
  nearestXZ(x: number, z: number, hintS?: number): NearestTrackResult {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintS !== undefined) {
      const center = Math.round((this.wrapS(hintS) / this.totalLength) * this.frameCount) % this.frameCount;
      for (let d = -25; d <= 25; d++) {
        const idx = (center + d + this.frameCount) % this.frameCount;
        const p = this.frames[idx].position;
        const dx = x - p.x;
        const dz = z - p.z;
        const ds = dx * dx + dz * dz;
        if (ds < bestDistSq) {
          bestDistSq = ds;
          bestIdx = idx;
        }
      }
      if (bestDistSq < 2500) {
        return this.refineNearest(x, z, bestIdx);
      }
    }

    const cx = Math.floor(x / this.cellSize);
    const cz = Math.floor(z / this.cellSize);
    const key = (cx + 512) * 1024 + (cz + 512);
    const list = this.grid.get(key);
    if (list && list.length > 0) {
      for (const idx of list) {
        const p = this.frames[idx].position;
        const dx = x - p.x;
        const dz = z - p.z;
        const ds = dx * dx + dz * dz;
        if (ds < bestDistSq) {
          bestDistSq = ds;
          bestIdx = idx;
        }
      }
    } else {
      for (let i = 0; i < this.frameCount; i += 4) {
        const p = this.frames[i].position;
        const dx = x - p.x;
        const dz = z - p.z;
        const ds = dx * dx + dz * dz;
        if (ds < bestDistSq) {
          bestDistSq = ds;
          bestIdx = i;
        }
      }
    }
    return this.refineNearest(x, z, bestIdx);
  }

  private refineNearest(x: number, z: number, bestIdx: number): NearestTrackResult {
    // Sub-frame projection along segment
    const i0 = (bestIdx - 1 + this.frameCount) % this.frameCount;
    const i1 = (bestIdx + 1) % this.frameCount;
    const f0 = this.frames[i0];
    const f1 = this.frames[i1];
    const segX = f1.position.x - f0.position.x;
    const segZ = f1.position.z - f0.position.z;
    const segLenSq = segX * segX + segZ * segZ;
    const t = segLenSq > 1e-6 ? clamp(((x - f0.position.x) * segX + (z - f0.position.z) * segZ) / segLenSq, 0, 1) : 0.5;
    const s = this.wrapS(f0.s + t * (2 * this.frameStep));
    const frame = this.getFrameAtS(s);
    const dx = x - frame.position.x;
    const dz = z - frame.position.z;
    const lateral = dx * frame.right.x + dz * frame.right.z;
    return {
      frame,
      lateral,
      absLat: Math.abs(lateral),
      distSq: dx * dx + dz * dz,
      index: bestIdx,
    };
  }

  /**
   * Single Source of Truth exact road surface elevation & normal at (x, z).
   * Returns null if outside the drivable road+shoulder corridor.
   */
  sampleRoadSurface(x: number, z: number, hintS?: number): { y: number; normal: THREE.Vector3; surface: 'asphalt' | 'curb' | 'shoulder'; s: number; lateral: number; frame: TrackFrame } | null {
    const n = this.nearestXZ(x, z, hintS);
    const halfW = n.frame.width * 0.5;
    const maxW = halfW + (n.frame.onBridge ? 0.45 : 2.2);
    if (n.absLat > maxW) return null;
    const dx = x - n.frame.position.x;
    const dz = z - n.frame.position.z;
    const latProj = dx * n.frame.right.x + dz * n.frame.right.z;
    // right = applyAxisAngle(tangent, bankRad) => right.y = -Math.sin(bankRad) (right-hand rule!)
    const y = n.frame.position.y + latProj * n.frame.right.y;
    let surface: 'asphalt' | 'curb' | 'shoulder' = 'asphalt';
    if (n.absLat > halfW + 0.55) surface = 'shoulder';
    else if (n.absLat > halfW - 0.15) surface = 'curb';
    return { y, normal: n.frame.up, surface, s: n.frame.s, lateral: latProj, frame: n.frame };
  }

  /** Starting grid poses: 6 staggered spots facing forward (-Z along Z1) */
  getGridPositions(): { s: number; lateral: number; position: THREE.Vector3; yaw: number }[] {
    const startS = this.data.startFinishS;
    const slots: { s: number; lateral: number; position: THREE.Vector3; yaw: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const row = Math.floor(i / 2);
      const col = i % 2; // 0 = left, 1 = right
      const s = this.wrapS(startS - 10 - row * 9.5);
      const lateral = col === 0 ? -2.8 : 2.8;
      const frame = this.getFrameAtS(s);
      const position = this.getWorldPoint(s, lateral, 0);
      // forward = (-sin(yaw), 0, -cos(yaw)) => yaw = atan2(-tx, -tz)
      const yaw = Math.atan2(-frame.tangent.x, -frame.tangent.z);
      slots.push({ s, lateral, position, yaw });
    }
    return slots;
  }

  /** Check signed arc distance from sA to sB wrapped around track */
  signedDeltaS(sFrom: number, sTo: number): number {
    let d = this.wrapS(sTo) - this.wrapS(sFrom);
    if (d > this.totalLength * 0.5) d -= this.totalLength;
    if (d < -this.totalLength * 0.5) d += this.totalLength;
    return d;
  }
}
