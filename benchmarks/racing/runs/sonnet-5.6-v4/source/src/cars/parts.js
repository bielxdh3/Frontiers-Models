// Small geometry helpers shared by the bodywork, wheels and cockpit: every part
// is baked into one geometry per material so each car stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export class Bucket {
  constructor() { this.parts = new Map(); }

  /** Add a geometry under a material name, tinted with `color` (vertex colours). */
  add(material, geometry, color = 0xffffff, matrix = null) {
    const g = normalise(geometry, color);
    if (matrix) g.applyMatrix4(matrix);
    let list = this.parts.get(material);
    if (!list) this.parts.set(material, (list = []));
    list.push(g);
    return g;
  }

  /** One geometry per material name (merged once, then reused by clones of the car). */
  merged() {
    if (this._merged) return this._merged;
    this._merged = new Map();
    for (const [name, list] of this.parts) {
      const geometry = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!geometry) throw new Error(`could not merge parts for ${name}`);
      this._merged.set(name, geometry);
    }
    return this._merged;
  }

  /** Meshes for every material, added to `parent`. */
  build(parent, materials, { shadows = [] } = {}) {
    const meshes = {};
    for (const [name, geometry] of this.merged()) {
      const material = materials[name];
      if (!material) throw new Error(`no car material ${name}`);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.castShadow = shadows.includes(name);
      mesh.receiveShadow = name !== 'glass' && name !== 'display';
      if (name === 'glass') mesh.renderOrder = 3;
      parent.add(mesh);
      meshes[name] = mesh;
    }
    return meshes;
  }
}

/** Same attribute set (position, normal, uv, color, index) on every part. */
function normalise(source, color) {
  const g = source.clone();
  g.clearGroups();
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i));
  const c = color.isColor ? color : new THREE.Color(color);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
  return g;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
export function at(x, y, z, rx = 0, ry = 0, rz = 0, scale = null) {
  return M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), scale ? new THREE.Vector3(...scale) : ONE).clone();
}

export const box = (w, h, d, r = 0.01, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);

/** Cylinder between two points (arms, stalks, struts). */
export function rod(a, b, r0, r1 = r0, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, length, seg, 1, false);
  g.translate(0, length / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

/** Extrude a 2D outline [[x, y]...] by `depth` along +z, lightly bevelled. */
export function slab(points, depth, bevel = 0.006) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, bevel);
  return g;
}

/** Side profile [[z, y]...] extruded across the width from x0 to x1. */
export function profile(points, x0, x1, bevel = 0.012) {
  const g = slab(points.map(([z, y]) => [z, y]), Math.abs(x1 - x0), bevel);
  g.rotateY(-Math.PI / 2); // shape x -> z, depth -> -x
  g.translate(Math.max(x0, x1), 0, 0);
  return g;
}

/** Plan outline [[x, z]...] extruded upward from y by `thickness`. */
export function plate(points, y, thickness, bevel = 0.004) {
  const g = slab(points.map(([x, z]) => [x, -z]), thickness, bevel);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
