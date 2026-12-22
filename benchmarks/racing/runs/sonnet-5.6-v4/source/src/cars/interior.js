// Cockpit and driver: dashboard, seats, console and engine bay, a steering
// wheel with gloved hands, and the live instrument cluster (needles, seven
// segment speed/gear read-outs, nitro bar, shift light).
import * as THREE from 'three';
import { clamp, saturate } from '../core/math.js';
import { Bucket, at, box, cyl, plate, profile, rod } from './parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const WHEEL_RADIUS = 0.162;
export const WHEEL_TILT = -0.36;
export const HANDS = [V(-WHEEL_RADIUS, 0.02, 0.004), V(WHEEL_RADIUS, 0.02, 0.004)];
const CLUSTER_TILT = -0.3;
const SEGMENTS = [[0, 0.5, 1, 0], [0.5, 0.25, 0, 0.5], [0.5, -0.25, 0, 0.5], [0, -0.5, 1, 0], [-0.5, -0.25, 0, 0.5], [-0.5, 0.25, 0, 0.5], [0, 0, 1, 0]];
const DIGITS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
const DIGIT_R = 80;

/** Cabin furniture, per model and livery (suit and trim colours). */
function cabinParts(design, livery, loft) {
  const b = new Bucket();
  const i = design.interior;
  const dz = i.dash, cowl = loft.point(dz, 11, 1, V(0, 0, 0)).y;
  const leather = 0x1d1e23, soft = 0x2e3037, accent = livery.accent;

  // dashboard with a stitched top edge and air vents
  b.add('cabin', profile([[dz - 0.02, cowl - 0.06], [dz + 0.04, cowl - 0.022], [dz + 0.24, cowl - 0.045], [dz + 0.31, cowl - 0.085], [dz + 0.3, cowl - 0.2], [dz + 0.2, cowl - 0.3], [dz - 0.02, cowl - 0.35]], -0.79, 0.79, 0.02), leather);
  b.add('cabin', box(1.54, 0.006, 0.006, 0.002), accent, at(0, cowl - 0.079, dz + 0.311));
  b.add('cabin', box(1.56, 0.075, 0.02, 0.008), soft, at(0, cowl - 0.135, dz + 0.306));
  for (const x of [-0.66, -0.09, 0.09, 0.66]) {
    b.add('chrome', box(0.12, 0.052, 0.012, 0.006), 0xffffff, at(x, cowl - 0.135, dz + 0.313));
    b.add('matte', box(0.108, 0.04, 0.012, 0.004), 0x050506, at(x, cowl - 0.135, dz + 0.316));
    for (const y of [-0.01, 0.01]) b.add('gloss', box(0.104, 0.003, 0.006, 0.001), 0x1a1c20, at(x, cowl - 0.135 + y, dz + 0.322));
  }
  // instrument binnacle
  const [cx, cy, cz] = i.cluster;
  b.add('cabin', box(0.37, 0.022, 0.09, 0.01), leather, at(cx, cy + 0.072, cz - 0.02, CLUSTER_TILT * 0.4));
  for (const s of [-1, 1]) b.add('cabin', box(0.022, 0.135, 0.075, 0.01), leather, at(cx + s * 0.176, cy + 0.006, cz - 0.025, CLUSTER_TILT * 0.4));
  // centre screen: a plan view of the car with tyre and fluid read-outs
  const sy = cowl - 0.085 - 0.14, sz = dz + 0.33;
  b.add('gloss', box(0.25, 0.14, 0.018, 0.008), 0x08090b, at(0.06, sy, sz, -0.18));
  const glow = (r, g, bl) => new THREE.Color().setRGB(r, g, bl);
  b.add('display', box(0.226, 0.118, 0.002, 0.0008), glow(0.01, 0.022, 0.042), at(0.06, sy, sz + 0.0105, -0.18));
  const cyan = glow(0.12, 0.55, 0.8), amber = glow(1.4, 0.75, 0.15), green = glow(0.15, 0.9, 0.35);
  const mark = (x, y, w, h, colour) => b.add('display', box(w, h, 0.001, 0.0004), colour, at(0.06 + x, sy + y * 0.984, sz + 0.0122 - y * 0.182, -0.18));
  for (const s of [-1, 1]) {
    mark(-0.052 + s * 0.017, 0, 0.0028, 0.066, cyan);
    mark(-0.052, s * 0.033, 0.036, 0.0028, cyan);
    for (const t of [-1, 1]) mark(-0.052 + s * 0.026, t * 0.022, 0.008, 0.017, green);
  }
  mark(-0.052, 0.012, 0.026, 0.0028, cyan);
  [0.05, 0.072, 0.061, 0.038].forEach((w, k) => {
    mark(0.008 + w / 2, 0.028 - k * 0.018, w, 0.006, k === 3 ? amber : cyan);
    mark(0.092, 0.028 - k * 0.018, 0.01, 0.006, k === 3 ? amber : green);
  });

  // console, selector, floor, firewall
  b.add('cabin', profile([[dz + 0.22, 0.2], [i.seat + 0.22, 0.2], [i.seat + 0.22, 0.46], [dz + 0.56, 0.54], [dz + 0.32, cowl - 0.2], [dz + 0.22, cowl - 0.22]], -0.115, 0.115, 0.018), soft);
  b.add('chrome', rod(V(0, 0.52, dz + 0.68), V(0, 0.62, dz + 0.66), 0.012, 0.012), 0xffffff);
  b.add('cabin', new THREE.SphereGeometry(0.03, 16, 10), leather, at(0, 0.64, dz + 0.66));
  for (const x of [-0.05, 0.05]) b.add('chrome', cyl(0.018, 0.018, 0.012, 16), 0xffffff, at(x, 0.56, dz + 0.55, -0.4));
  b.add('matte', plate([[-0.84, dz - 0.05], [0.84, dz - 0.05], [0.84, design.cabin[1] - 0.05], [-0.84, design.cabin[1] - 0.05]], 0.18, 0.025), 0x08080a);
  b.add('matte', box(1.66, cowl - 0.24, 0.03, 0.01), 0x070708, at(0, (cowl - 0.24) / 2 + 0.18, dz - 0.04));

  // two bucket seats with bolsters and harness slots
  for (const x of [-0.36, 0.36]) {
    const s = i.seat;
    const back = [[s - 0.3, 0.3], [s + 0.16, 0.3], [s + 0.3, 0.58], [s + 0.37, 0.96], [s + 0.3, 0.99], [s + 0.2, 0.62], [s + 0.08, 0.43], [s - 0.3, 0.41]];
    b.add('cabin', profile(back, x - 0.17, x + 0.17, 0.02), soft);
    for (const e of [-1, 1]) b.add('cabin', profile(back.map(([z, y]) => [z - 0.035, y + 0.05]), x + e * 0.165, x + e * 0.235, 0.024), leather);
    b.add('cabin', box(0.2, 0.12, 0.07, 0.03), leather, at(x, 1.015, s + 0.35, -0.2));
    for (const e of [-0.06, 0.06]) b.add('cabin', box(0.045, 0.3, 0.012, 0.004), accent, at(x + e, 0.77, s + 0.245, 0.2));
  }
  // door armrests and grab pulls
  for (const s of [-1, 1]) {
    b.add('cabin', box(0.09, 0.055, 0.6, 0.02), soft, at(s * 0.79, 0.62, i.seat - 0.3));
    b.add('chrome', box(0.012, 0.016, 0.16, 0.005), 0xffffff, at(s * 0.765, 0.7, i.seat - 0.42));
    b.add('cabin', box(0.006, 0.008, 0.62, 0.002), accent, at(s * 0.743, 0.648, i.seat - 0.3));
  }
  // rear-view mirror on its stalk
  const [mx, my, mz] = i.rearview;
  b.add('gloss', box(0.16, 0.048, 0.026, 0.012), 0x0c0d0f, at(mx, my, mz));
  b.add('mirror', box(0.142, 0.034, 0.004, 0.002), 0xffffff, at(mx, my, mz + 0.016));
  // the stalk runs back and up into the roof header
  const hz = design.glass.windshield[1] + 0.02;
  const header = V(mx * 0.6, loft.point(hz, 11, 1, V(0, 0, 0)).y - 0.022, hz);
  b.add('gloss', rod(V(mx, my + 0.018, mz - 0.004), header, 0.006, 0.006), 0x0c0d0f);
  b.add('gloss', box(0.07, 0.018, 0.06, 0.008), 0x0c0d0f, at(header.x, header.y, header.z));

  if (i.engine) {
    // mid-mounted V6 under the rear screen
    const z = 0.84;
    b.add('matte', plate([[-0.55, 0.64], [0.55, 0.64], [0.55, 1.12], [-0.55, 1.12]], 0.7, 0.03), 0x070708);
    b.add('alloy', cyl(0.075, 0.075, 0.36, 20), 0x9da2a8, at(0, 0.87, z, Math.PI / 2));
    for (const s of [-1, 1]) {
      b.add('gloss', box(0.13, 0.07, 0.38, 0.03), livery.caliper, at(s * 0.21, 0.79, z, 0, 0, s * 0.35));
      for (let k = 0; k < 3; k++) b.add('alloy', rod(V(s * 0.03, 0.9, z - 0.11 + k * 0.11), V(s * 0.19, 0.83, z - 0.11 + k * 0.11), 0.022, 0.022), 0xb9bec4);
      b.add('matte', cyl(0.05, 0.05, 0.3, 14), 0x101114, at(s * 0.38, 0.8, z + 0.02, Math.PI / 2));
    }
  } else {
    // luggage shelf and a bolted X brace behind the seats
    b.add('cabin', plate([[-0.8, i.seat + 0.55], [0.8, i.seat + 0.55], [0.74, design.cabin[1] - 0.12], [-0.74, design.cabin[1] - 0.12]], 0.84, 0.025), soft);
    const z = i.seat + 0.52;
    for (const s of [-1, 1]) b.add('gloss', rod(V(s * 0.66, 0.35, z), V(-s * 0.56, 1.14, z + 0.04), 0.022, 0.022), livery.accent);
    b.add('gloss', rod(V(-0.6, 1.14, z + 0.04), V(0.6, 1.14, z + 0.04), 0.024, 0.024), livery.accent);
  }
  return b;
}

/** Torso (always drawn) and helmeted head (hidden from the driver's own view). */
function driverParts(design, livery) {
  const body = new Bucket(), head = new Bucket();
  const [ex, ey, ez] = design.interior.eye;
  body.add('cabin', box(0.34, 0.4, 0.21, 0.09, 4), livery.suit, at(ex, ey - 0.43, ez + 0.19, -0.12));
  body.add('cabin', new THREE.CapsuleGeometry(0.075, 0.25, 4, 12), livery.suit, at(ex, ey - 0.27, ez + 0.19, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) body.add('cabin', box(0.05, 0.36, 0.012, 0.004), 0x0b0b0d, at(ex + s * 0.08, ey - 0.38, ez + 0.075, -0.16));
  body.add('cabin', box(0.3, 0.14, 0.4, 0.06, 3), livery.suit, at(ex, 0.42, ez - 0.02));
  const hy = ey + 0.005, hz = ez + 0.085;
  head.add('gloss', new THREE.SphereGeometry(0.128, 28, 20), livery.helmet, at(ex, hy, hz, 0, 0, 0, [1, 0.98, 1.08]));
  head.add('gloss', new THREE.SphereGeometry(0.1315, 28, 10, Math.PI * 1.5 - 1.15, 2.3, 1.14, 0.66), 0x05070a, at(ex, hy, hz, 0, 0, 0, [1, 0.98, 1.08]));
  head.add('gloss', new THREE.SphereGeometry(0.1325, 28, 6, Math.PI * 1.5 - 1.35, 2.7, 1.88, 0.34), livery.accent, at(ex, hy, hz, 0, 0, 0, [1, 0.98, 1.08]));
  head.add('gloss', new THREE.TorusGeometry(0.128, 0.006, 6, 40), livery.accent, at(ex, hy + 0.02, hz, Math.PI / 2, 0, 0, [1, 1.08, 1]));
  head.add('cabin', cyl(0.055, 0.07, 0.1, 12), 0x121214, at(ex, ey - 0.15, ez + 0.1));
  return { body, head };
}

/** The steering wheel in its own frame (z toward the driver), hands included. */
function wheelParts(livery) {
  const b = new Bucket();
  const rim = new THREE.TorusGeometry(WHEEL_RADIUS, 0.019, 14, 56);
  const p = rim.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.116) p.setY(i, -0.116 + (p.getY(i) + 0.116) * 0.22);
  rim.computeVertexNormals();
  b.add('cabin', rim, 0x101113);
  b.add('gloss', box(0.022, 0.012, 0.042, 0.004), livery.accent, at(0, WHEEL_RADIUS, 0));
  for (const s of [-1, 1]) {
    b.add('gloss', box(0.11, 0.03, 0.014, 0.006), 0x17191d, at(s * 0.098, -0.004, -0.004, 0, 0, -s * 0.05));
    b.add('alloy', box(0.04, 0.07, 0.008, 0.003), 0x3d4148, at(s * 0.098, 0.028, -0.038));
    for (let k = 0; k < 2; k++) b.add('gloss', cyl(0.008, 0.008, 0.008, 10), k ? 0x1650a0 : 0xc4121f, at(s * (0.074 + k * 0.022), -0.004, 0.006, Math.PI / 2));
    // glove: palm over the rim, curled fingers, thumb along the spoke, cuff
    const hx = s * WHEEL_RADIUS;
    b.add('cabin', box(0.05, 0.082, 0.056, 0.022, 3), 0x1a1b1f, at(hx, 0.022, 0.006, 0, 0, -s * 0.06));
    for (let k = 0; k < 4; k++) b.add('cabin', new THREE.CapsuleGeometry(0.0095, 0.03, 3, 8), 0x1a1b1f, at(hx - s * 0.016, 0.052 - k * 0.02, 0.03, 0, 0, Math.PI / 2));
    b.add('cabin', new THREE.CapsuleGeometry(0.0105, 0.038, 3, 8), 0x1a1b1f, at(hx - s * 0.03, 0.05, 0.022, 0, 0, s * 0.95));
    b.add('cabin', cyl(0.031, 0.034, 0.038, 14), livery.suit, at(hx + s * 0.004, -0.03, 0.016, 0.25, 0, s * 0.08));
    b.add('cabin', box(0.052, 0.012, 0.058, 0.004), livery.accent, at(hx + s * 0.001, -0.016, 0.01, 0, 0, -s * 0.06));
  }
  b.add('gloss', box(0.028, 0.088, 0.012, 0.005), 0x17191d, at(0, -0.072, -0.006));
  b.add('cabin', box(0.112, 0.074, 0.04, 0.018), 0x151619, at(0, -0.008, -0.002));
  b.add('chrome', new THREE.TorusGeometry(0.018, 0.004, 8, 20), 0xffffff, at(0, -0.008, 0.02));
  b.add('cabin', cyl(0.028, 0.032, 0.18, 12), 0x0e0e10, at(0, -0.01, -0.11, Math.PI / 2));
  return b;
}

/** Fixed cluster face: panel, dial rings and tick marks (cluster frame). */
function clusterFace() {
  const b = new Bucket();
  b.add('matte', box(0.335, 0.118, 0.02, 0.01), 0x040405, at(0, 0, -0.012));
  for (const side of [-1, 1]) {
    const x = side * 0.103;
    b.add('chrome', new THREE.TorusGeometry(0.047, 0.0022, 6, 40), 0xffffff, at(x, 0.002, 0));
    for (let k = 0; k <= 16; k++) {
      const a = ((225 - (270 * k) / 16) * Math.PI) / 180;
      const major = k % 2 === 0;
      const red = side < 0 && k >= 14;
      const r = major ? 0.0375 : 0.0395;
      b.add('display', box(major ? 0.009 : 0.005, major ? 0.0022 : 0.0012, 0.001, 0.0004),
        new THREE.Color().setRGB(red ? 1.6 : 0.85, red ? 0.05 : 0.88, red ? 0.03 : 0.95),
        at(x + Math.cos(a) * r, 0.002 + Math.sin(a) * r, 0.0005, 0, 0, a));
    }
    b.add('chrome', cyl(0.007, 0.007, 0.008, 16), 0xffffff, at(x, 0.002, 0.006, Math.PI / 2));
  }
  return b;
}

const cache = new Map();

export function interiorFor(design, livery, loft) {
  const key = `${design.id}:${livery.id}`;
  let entry = cache.get(key);
  if (!entry) {
    entry = { cabin: cabinParts(design, livery, loft), ...driverParts(design, livery), wheel: wheelParts(livery), face: clusterFace() };
    cache.set(key, entry);
  }
  return entry;
}

/** Live parts of the cluster; one instanced mesh for every lit segment. */
export class Cluster {
  constructor(design, materials) {
    this.group = new THREE.Group();
    this.group.position.set(...design.interior.cluster);
    this.group.rotation.x = CLUSTER_TILT;
    const needle = new Bucket();
    needle.add('display', box(0.0032, 0.042, 0.0015, 0.0006), new THREE.Color().setRGB(2.4, 0.16, 0.04), at(0, 0.017, 0));
    const geometry = needle.merged().get('display');
    this.needles = [-1, 1].map((side) => {
      const m = new THREE.Mesh(geometry, materials.display);
      m.position.set(side * 0.103, 0.002, 0.003);
      this.group.add(m);
      return m;
    });

    // the dark screen the digits are printed on, so unlit segments disappear
    const screen = new Bucket();
    screen.add('display', box(0.11, 0.118, 0.001, 0.0004), new THREE.Color().setRGB(0.0025, 0.003, 0.004), at(0, 0.002, -0.0006));
    this.group.add(new THREE.Mesh(screen.merged().get('display'), materials.display));

    const unit = new Bucket();
    unit.add('display', new THREE.BoxGeometry(1, 1, 1));
    const digits = [{ x: 0, y: 0.025, h: 0.042 }, { x: -0.025, y: -0.018, h: 0.03 }, { x: 0, y: -0.018, h: 0.03 }, { x: 0.025, y: -0.018, h: 0.03 }];
    this.count = digits.length * 7 + 11;
    // its own copy of the material: sharing one with plain meshes would switch programs every draw
    materials.cells ??= materials.display.clone();
    this.mesh = new THREE.InstancedMesh(unit.merged().get('display'), materials.cells, this.count);
    const m = new THREE.Matrix4();
    let n = 0;
    for (const d of digits) {
      const w = d.h * 0.55, t = d.h * 0.13;
      for (const [sx, sy, lx, ly] of SEGMENTS) {
        m.makeScale(lx ? w * 0.86 : t, ly ? d.h * 0.43 : t, 0.001);
        m.setPosition(d.x + sx * w, d.y + sy * d.h, 0.001);
        this.mesh.setMatrixAt(n++, m);
      }
    }
    for (let k = 0; k < 10; k++) {
      m.makeScale(0.0085, 0.008, 0.001);
      m.setPosition(-0.045 + k * 0.01, -0.047, 0.001);
      this.mesh.setMatrixAt(n++, m);
    }
    m.makeScale(0.012, 0.005, 0.001);
    m.setPosition(0, 0.053, 0.001);
    this.mesh.setMatrixAt(n, m);
    this.group.add(this.mesh);
    this.on = new THREE.Color().setRGB(1.7, 1.85, 2.1);
    this.off = new THREE.Color().setRGB(0.0025, 0.003, 0.004);
    this.boost = new THREE.Color().setRGB(0.1, 1.5, 2.6);
    this.redline = new THREE.Color().setRGB(3, 0.15, 0.05);
    this.state = '';
    for (let k = 0; k < this.count; k++) this.mesh.setColorAt(k, this.off);
  }

  update(car) {
    const rev = saturate(car.rpm / car.spec.redline);
    const kmh = Math.round(Math.abs(car.forwardSpeed) * 3.6);
    const top = car.spec.topSpeed * 3.6 + 40;
    this.needles[0].rotation.z = ((135 - 270 * clamp(rev * 0.9, 0, 1)) * Math.PI) / 180;
    this.needles[1].rotation.z = ((135 - 270 * clamp(kmh / top, 0, 1)) * Math.PI) / 180;

    const reversing = car.forwardSpeed < -0.3;
    const lit = Math.round(car.nitro * 10);
    const shift = rev > 0.93;
    const state = `${car.gear}|${reversing}|${kmh}|${lit}|${shift}|${car.nitroActive}`;
    if (state === this.state) return;
    this.state = state;
    const masks = [reversing ? DIGIT_R : DIGITS[car.gear + 1], kmh >= 100 ? DIGITS[Math.floor(kmh / 100) % 10] : 0, kmh >= 10 ? DIGITS[Math.floor(kmh / 10) % 10] : 0, DIGITS[kmh % 10]];
    let n = 0;
    for (const mask of masks) for (let s = 0; s < 7; s++) this.mesh.setColorAt(n++, mask & (1 << s) ? this.on : this.off);
    for (let k = 0; k < 10; k++) this.mesh.setColorAt(n++, k < lit ? (car.nitroActive ? this.on : this.boost) : this.off);
    this.mesh.setColorAt(n, shift ? this.redline : this.off);
    this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Two-bone arms from the shoulders to the hands on the wheel. */
export class Arms {
  constructor(design, livery, materials) {
    const [ex, ey, ez] = design.interior.eye;
    this.group = new THREE.Group();
    const limb = new Bucket();
    const g = new THREE.CylinderGeometry(0.82, 1, 1, 12, 1, false);
    g.translate(0, 0.5, 0);
    limb.add('cabin', g, livery.suit);
    const geometry = limb.merged().get('cabin');
    this.arms = [-1, 1].map((side) => {
      const shoulder = V(ex + side * 0.18, ey - 0.27, ez + 0.19);
      const upper = new THREE.Mesh(geometry, materials.cabin);
      const fore = new THREE.Mesh(geometry, materials.cabin);
      this.group.add(upper, fore);
      return { side, shoulder, upper, fore, elbow: new THREE.Vector3(), hand: new THREE.Vector3() };
    });
    this.wheel = V(...design.interior.wheel);
    this._d = new THREE.Vector3();
    this._up = V(0, 1, 0);
    this._x = V(1, 0, 0);
    this._z = V(0, 0, 1);
    this.angle = null;
  }

  #place(mesh, a, b, radius) {
    this._d.subVectors(b, a);
    const length = this._d.length();
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(this._up, this._d.divideScalar(length));
    mesh.scale.set(radius, length, radius);
  }

  update(angle) {
    if (this.angle !== null && Math.abs(angle - this.angle) < 0.002) return;
    this.angle = angle;
    for (const arm of this.arms) {
      const hand = arm.hand.copy(HANDS[arm.side < 0 ? 0 : 1]);
      hand.y -= 0.042; // wrist sits below the palm
      hand.applyAxisAngle(this._z, angle).applyAxisAngle(this._x, WHEEL_TILT).add(this.wheel);
      // elbow: below the midpoint, pushed outward
      arm.elbow.addVectors(arm.shoulder, hand).multiplyScalar(0.5);
      arm.elbow.x += arm.side * 0.1;
      arm.elbow.y -= 0.12;
      this.#place(arm.upper, arm.shoulder, arm.elbow, 0.058);
      this.#place(arm.fore, arm.elbow, hand, 0.042);
    }
  }
}
