// Equal-angle cube-sphere meshes at several resolutions, plus the ring annulus.

export interface Mesh {
  vertex: GPUBuffer;
  index: GPUBuffer;
  count: number;
}

const FACES: [number[], number[], number[]][] = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[-1, 0, 0], [0, -1, 0], [0, 0, 1]],
  [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
  [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];

export function upload(device: GPUDevice, data: Float32Array | Uint32Array, usage: number): GPUBuffer {
  const b = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(b, 0, data.buffer as ArrayBuffer, data.byteOffset, data.byteLength);
  return b;
}

export function cubeSphere(device: GPUDevice, n: number): Mesh {
  const { verts, idx } = cubeSphereData(n);
  return { vertex: upload(device, verts, GPUBufferUsage.VERTEX), index: upload(device, idx, GPUBufferUsage.INDEX), count: idx.length };
}

/** Unit directions and triangle indices of the equal-angle cube-sphere. */
export function cubeSphereData(n: number): { verts: Float32Array; idx: Uint32Array } {
  const verts = new Float32Array(6 * (n + 1) * (n + 1) * 3);
  const idx = new Uint32Array(6 * n * n * 6);
  let v = 0, k = 0;
  for (let f = 0; f < 6; f++) {
    const [normal, a, b] = FACES[f];
    const base = v / 3;
    for (let j = 0; j <= n; j++) {
      const tb = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4));
      for (let i = 0; i <= n; i++) {
        const ta = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4));
        const x = normal[0] + a[0] * ta + b[0] * tb;
        const y = normal[1] + a[1] * ta + b[1] * tb;
        const z = normal[2] + a[2] * ta + b[2] * tb;
        const l = Math.hypot(x, y, z);
        verts[v++] = x / l;
        verts[v++] = y / l;
        verts[v++] = z / l;
      }
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const p = base + j * (n + 1) + i;
        idx[k++] = p;
        idx[k++] = p + 1;
        idx[k++] = p + n + 2;
        idx[k++] = p;
        idx[k++] = p + n + 2;
        idx[k++] = p + n + 1;
      }
    }
  }
  return { verts, idx };
}

/** Annulus with vertex (angle, radial fraction). */
export function annulus(device: GPUDevice, segments: number, rings: number): Mesh {
  const verts = new Float32Array((segments + 1) * (rings + 1) * 2);
  const idx = new Uint32Array(segments * rings * 6);
  let v = 0, k = 0;
  for (let r = 0; r <= rings; r++) {
    for (let s = 0; s <= segments; s++) {
      verts[v++] = (s / segments) * Math.PI * 2;
      verts[v++] = r / rings;
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const p = r * (segments + 1) + s;
      idx[k++] = p;
      idx[k++] = p + 1;
      idx[k++] = p + segments + 2;
      idx[k++] = p;
      idx[k++] = p + segments + 2;
      idx[k++] = p + segments + 1;
    }
  }
  return { vertex: upload(device, verts, GPUBufferUsage.VERTEX), index: upload(device, idx, GPUBufferUsage.INDEX), count: idx.length };
}
