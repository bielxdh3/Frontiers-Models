import * as THREE from 'three';
import { clamp, lerp, wrap, wrapDelta } from '../core/math.js';

function catmullScalar(p0, p1, p2, p3, t) {
  const v0 = (p2 - p0) * 0.5;
  const v1 = (p3 - p1) * 0.5;
  const t2 = t * t;
  const t3 = t * t2;
  return (2 * p1 - 2 * p2 + v0 + v1) * t3 + (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t2 + v0 * t + p1;
}

export class Track {
  constructor(data) {
    this.data = data;
    this.name = data.name;
    this.seed = data.seed;
    this.points = data.controlPoints.map(p => new THREE.Vector3(...p.position));
    this.curve = new THREE.CatmullRomCurve3(this.points, true, 'centripetal', 0.5);
    this.curve.arcLengthDivisions = 12000;
    this.length = this.curve.getLength();
    this.count = Math.max(1800, Math.ceil(this.length / 1.25));
    this.ds = this.length / this.count;
    const positions = this.curve.getSpacedPoints(this.count);
    this.samples = [];
    const n = this.points.length;
    for (let i = 0; i < this.count; i++) {
      const u = i / this.count;
      const control = u * n;
      const i1 = Math.floor(control) % n;
      const t = control - Math.floor(control);
      const at = j => data.controlPoints[wrap(j, n)];
      const p = positions[i];
      const tangent = this.curve.getTangentAt(u).setY(0).normalize();
      const right = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const width = catmullScalar(at(i1 - 1).width, at(i1).width, at(i1 + 1).width, at(i1 + 2).width, t);
      const banking = catmullScalar(at(i1 - 1).banking, at(i1).banking, at(i1 + 1).banking, at(i1 + 2).banking, t);
      this.samples.push({ index: i, s: i * this.ds, position: p, tangent, right, width, banking, zone: at(i1).zone, curvature: 0 });
    }
    for (let i = 0; i < this.count; i++) {
      const a = this.samples[wrap(i - 3, this.count)].tangent;
      const b = this.samples[wrap(i + 3, this.count)].tangent;
      const angle = Math.acos(clamp(a.dot(b), -1, 1));
      this.samples[i].curvature = angle / (6 * this.ds);
    }
    this.zoneRanges = {};
    for (const zone of ['Z1', 'Z2', 'Z3', 'Z4']) {
      const indices = this.samples.filter(s => s.zone === zone).map(s => s.index);
      this.zoneRanges[zone] = { start: Math.min(...indices) * this.ds, end: (Math.max(...indices) + 1) * this.ds };
    }
  }

  frameAt(s) {
    s = wrap(s, this.length);
    const f = s / this.ds;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    const a = this.samples[i], b = this.samples[j];
    const position = a.position.clone().lerp(b.position, t);
    const tangent = a.tangent.clone().lerp(b.tangent, t).normalize();
    const right = new THREE.Vector3(tangent.z, 0, -tangent.x);
    return {
      index: i, s, position, tangent, right,
      width: lerp(a.width, b.width, t),
      banking: lerp(a.banking, b.banking, t),
      curvature: lerp(a.curvature, b.curvature, t),
      zone: t < 0.5 ? a.zone : b.zone,
    };
  }

  nearest(x, z, hint = -1) {
    let best = 0;
    let bestD = Infinity;
    const consider = i => {
      i = wrap(i, this.count);
      const p = this.samples[i].position;
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    };
    if (hint >= 0) {
      for (let k = -45; k <= 45; k++) consider(hint + k);
      if (bestD > 45 ** 2) hint = -1;
    }
    if (hint < 0) {
      for (let i = 0; i < this.count; i += 9) consider(i);
      const coarse = best;
      for (let k = -12; k <= 12; k++) consider(coarse + k);
    }
    const sample = this.samples[best];
    const frame = this.frameAt(sample.s);
    const dx = x - frame.position.x, dz = z - frame.position.z;
    const along = dx * frame.tangent.x + dz * frame.tangent.z;
    const adjusted = this.frameAt(sample.s + along);
    const lx = x - adjusted.position.x, lz = z - adjusted.position.z;
    const lateral = lx * adjusted.right.x + lz * adjusted.right.z;
    const distance = Math.hypot(lx, lz);
    return { ...adjusted, lateral, distance, index: best };
  }

  roadHeight(frame, lateral = 0) {
    return frame.position.y + lateral * Math.tan(frame.banking);
  }

  pointAt(s, lateral = 0, yOffset = 0) {
    const frame = this.frameAt(s);
    const position = frame.position.clone().addScaledVector(frame.right, lateral);
    position.y = this.roadHeight(frame, lateral) + yOffset;
    return { frame, position };
  }

  curvatureAhead(s, distance = 70) {
    let curvature = 0;
    for (let d = 8; d <= distance; d += 8) curvature = Math.max(curvature, this.frameAt(s + d).curvature);
    return curvature;
  }

  progressDelta(previousS, currentS) {
    return wrapDelta(currentS - previousS, this.length);
  }
}
