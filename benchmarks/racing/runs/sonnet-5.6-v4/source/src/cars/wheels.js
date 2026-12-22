// Wheels: a profiled tyre with circumferential grooves, a multi-spoke dished rim, a vented brake
// disc and a caliper. Each returns merged geometry split into the part that
// spins (tyre, alloy) and the part that only steers (caliper).
import * as THREE from 'three';
import { Bucket, at, cyl, profile, slab } from './parts.js';

const TREAD_SEGMENTS = 96;

function tyreGeometry(R, W, rim) {
  const h = W / 2;
  const side = [[rim, -0.82 * h], [rim + 0.014, -0.95 * h], [R * 0.83, -1.02 * h], [R * 0.92, -h], [R * 0.972, -0.93 * h], [R * 0.995, -0.82 * h], [R, -0.66 * h]];
  const tread = [[R, -0.4 * h], [R - 0.01, -0.36 * h], [R - 0.01, -0.26 * h], [R, -0.22 * h], [R, 0]];
  const half = [...side, ...tread];
  const points = [...half, ...half.slice(0, -1).reverse().map(([r, y]) => [r, -y])];
  // the shoulder grooves live in the tread normal map (materials.js): as
  // geometry they were a vertex wide and ambient occlusion smeared them
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), TREAD_SEGMENTS);
  g.computeVertexNormals();
  g.rotateZ(-Math.PI / 2); // lathe axis -> wheel axle (x)
  return g;
}

/** Turn a surface inside out (for the inside of the rim barrel). */
function invert(g) {
  const index = g.index.array;
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

function spoke(angle, inner, outer, w0, w1, face, dish) {
  const g = slab([[inner, -w0 / 2], [(inner + outer) / 2, -(w0 + w1) * 0.21], [outer, -w1 / 2], [outer, w1 / 2], [(inner + outer) / 2, (w0 + w1) * 0.21], [inner, w0 / 2]], 0.03, 0.006);
  const p = g.attributes.position;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i), w = p.getZ(i);
    const k = (u - inner) / (outer - inner);
    p.setXYZ(i, face - 0.03 + w + dish * k * k, u * c - v * s, u * s + v * c);
  }
  g.computeVertexNormals();
  return g;
}

function rimParts(bucket, design, R, W, color) {
  const h = W / 2;
  const rim = design.rims.radius;
  const axle = [0, 0, Math.PI / 2];
  const metal = new THREE.Color(color);
  const dark = metal.clone().multiplyScalar(0.22);

  bucket.add('alloy', invert(cyl(rim * 0.965, rim * 0.965, W * 0.84, 40, true)), dark, at(-0.01, 0, 0, ...axle));
  const lip = new THREE.LatheGeometry([[rim * 0.9, 0.55 * h], [rim * 0.915, 0.83 * h], [rim * 0.975, 0.875 * h], [rim + 0.006, 0.85 * h], [rim + 0.012, 0.8 * h]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 48);
  invert(lip);
  lip.rotateZ(-Math.PI / 2);
  bucket.add('alloy', lip, metal);

  const face = h * 0.62;
  const { spokes, twin } = design.rims;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    if (twin) for (const off of [-1, 1]) bucket.add('alloy', spoke(a + off * 0.13, 0.055, rim * 0.93, 0.03, 0.022, face, h * 0.22), metal);
    else bucket.add('alloy', spoke(a, 0.05, rim * 0.93, 0.074, 0.04, face, h * 0.2), metal);
  }
  bucket.add('alloy', cyl(0.078, 0.088, 0.05, 24), metal, at(face - 0.012, 0, 0, ...axle));
  bucket.add('alloy', cyl(0.03, 0.036, 0.022, 20), 0xd8dce0, at(face + 0.022, 0, 0, ...axle));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    bucket.add('alloy', cyl(0.009, 0.009, 0.018, 8), 0x50545a, at(face + 0.018, Math.cos(a) * 0.054, Math.sin(a) * 0.054, ...axle));
  }
  // brake disc with its hat, behind the spokes
  const disc = rim * 0.82;
  for (const x of [-0.04, -0.012]) bucket.add('alloy', cyl(disc, disc, 0.011, 40), 0x8e8f91, at(x, 0, 0, ...axle));
  bucket.add('alloy', cyl(disc * 0.6, disc * 0.6, 0.02, 24), 0x222428, at(-0.026, 0, 0, ...axle));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = disc * (i % 2 ? 0.78 : 0.9); // cross-drilled face
    bucket.add('alloy', cyl(0.0065, 0.0065, 0.004, 6), 0x08090a, at(-0.0062, Math.cos(a) * r, Math.sin(a) * r, ...axle));
  }
  bucket.add('alloy', cyl(0.085, 0.085, 0.085, 20), 0x55595e, at(0.012, 0, 0, ...axle));
}

function caliperGeometry(rim, front, side) {
  const centre = front ? 0.3 : Math.PI - 0.3;
  const points = [];
  const span = 0.66;
  for (let i = 0; i <= 8; i++) {
    const a = centre - span / 2 + (span * i) / 8;
    points.push([Math.cos(a) * rim * 0.9, Math.sin(a) * rim * 0.9]);
  }
  for (let i = 8; i >= 0; i--) {
    const a = centre - span / 2 + (span * i) / 8;
    points.push([Math.cos(a) * rim * 0.56, Math.sin(a) * rim * 0.56]);
  }
  return profile(points, side * -0.058, side * 0.008, 0.008);
}

const cache = new Map();

/** Geometry for one corner: { spin: {tyre, alloy}, fixed: {gloss} }. */
export function wheelGeometry(design, spec, livery, front, side) {
  const key = `${design.id}:${livery.id}:${front}:${side}`;
  let entry = cache.get(key);
  if (entry) return entry;
  const R = spec.wheelRadius, W = front ? spec.tireWidthF : spec.tireWidthR;
  const spin = new Bucket(), fixed = new Bucket();
  const turn = side < 0 ? at(0, 0, 0, 0, Math.PI, 0) : null;
  spin.add('tyre', tyreGeometry(R, W, design.rims.radius), 0xffffff, turn);
  const rimBucket = new Bucket();
  rimParts(rimBucket, design, R, W, livery.rim);
  for (const list of rimBucket.parts.values()) {
    for (const g of list) {
      if (turn) g.applyMatrix4(turn);
      if (!spin.parts.has('alloy')) spin.parts.set('alloy', []);
      spin.parts.get('alloy').push(g);
    }
  }
  fixed.add('gloss', caliperGeometry(design.rims.radius, front, side), livery.caliper);
  entry = { spin, fixed };
  cache.set(key, entry);
  return entry;
}
