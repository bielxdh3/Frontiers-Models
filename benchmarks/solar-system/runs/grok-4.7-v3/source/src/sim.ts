import { AU, CATALOG, DAY, G, catalogById, type BodyKind, type CatalogBody, type Material } from "./catalog";

export interface Body {
  id: string;
  nameId: string;
  kind: BodyKind;
  material: Material;
  radius: number;
  mass: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  tilt: number;
  spin: number; // rad/s
  angle: number;
  alive: boolean;
  particles: boolean;
  map: string;
  normal?: string;
  atmosphere?: [number, number, number];
  clouds: boolean;
  night: boolean;
  rings: boolean;
  selectable: boolean;
  parent?: string;
  scar: number;
  heat: number;
  color: [number, number, number];
  restRms?: number;
  deformed?: boolean;
  opened?: boolean;
}

export type ScaleMode = "exploration" | "proportional";
export type AppMode = "observation" | "sandbox";

export const KIND_COLOR: Record<string, [number, number, number]> = {
  sun: [1.0, 0.86, 0.55],
  mercury: [0.62, 0.60, 0.56],
  venus: [0.86, 0.76, 0.52],
  earth: [0.25, 0.42, 0.72],
  moon: [0.62, 0.62, 0.60],
  mars: [0.72, 0.38, 0.22],
  jupiter: [0.76, 0.64, 0.48],
  io: [0.82, 0.74, 0.28],
  europa: [0.78, 0.80, 0.82],
  ganymede: [0.55, 0.50, 0.44],
  callisto: [0.38, 0.34, 0.30],
  saturn: [0.82, 0.74, 0.52],
  titan: [0.78, 0.58, 0.28],
  enceladus: [0.86, 0.90, 0.94],
  uranus: [0.55, 0.80, 0.82],
  neptune: [0.32, 0.46, 0.78],
  triton: [0.72, 0.68, 0.62],
  pluto: [0.70, 0.58, 0.46],
  charon: [0.55, 0.54, 0.54],
  vesta: [0.55, 0.52, 0.48],
  comet: [0.70, 0.78, 0.86],
};

function materialOf(kind: BodyKind): Material {
  if (kind === "gas" || kind === "haze") return "gas";
  if (kind === "ice") return "ice";
  return "rock";
}

function kepler(parentMass: number, a: number, ecc: number, incDeg: number, phase: number, periodHint?: number) {
  const mu = G * parentMass;
  const n = periodHint ? (Math.PI * 2) / periodHint : Math.sqrt(mu / (a * a * a));
  const M = phase;
  let E = M;
  for (let i = 0; i < 8; i++) E = M + ecc * Math.sin(E);
  const xv = a * (Math.cos(E) - ecc);
  const yv = a * Math.sqrt(1 - ecc * ecc) * Math.sin(E);
  const r = a * (1 - ecc * Math.cos(E));
  const vfac = Math.sqrt(mu * a) / r;
  const vxv = -vfac * Math.sin(E);
  const vyv = vfac * Math.sqrt(1 - ecc * ecc) * Math.cos(E);
  const inc = (incDeg * Math.PI) / 180;
  const ci = Math.cos(inc), si = Math.sin(inc);
  return {
    x: xv,
    y: yv * si,
    z: yv * ci,
    vx: vxv,
    vy: vyv * si,
    vz: vyv * ci,
    n,
  };
}

export function makeBody(cat: CatalogBody, parent?: Body): Body {
  const b: Body = {
    id: cat.id,
    nameId: cat.id,
    kind: cat.kind,
    material: materialOf(cat.kind),
    radius: cat.radius,
    mass: cat.mass,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    tilt: (cat.tilt * Math.PI) / 180,
    spin: cat.spinHours === 0 ? 0 : (Math.PI * 2) / (cat.spinHours * 3600),
    angle: cat.phase,
    alive: true,
    particles: false,
    map: cat.map,
    normal: cat.normal,
    atmosphere: cat.atmosphere,
    clouds: !!cat.clouds,
    night: !!cat.night,
    rings: !!cat.rings,
    selectable: cat.selectable,
    parent: cat.parent,
    scar: 0,
    heat: 0,
    color: KIND_COLOR[cat.id] ?? [0.7, 0.7, 0.7],
  };
  if (!parent) return b;
  const a = cat.orbitKm ?? (cat.orbitAU ?? 1) * AU;
  const k = kepler(parent.mass, a, cat.ecc, cat.inc, cat.phase, cat.periodDays * DAY);
  b.x = parent.x + k.x;
  b.y = parent.y + k.y;
  b.z = parent.z + k.z;
  b.vx = parent.vx + k.vx;
  b.vy = parent.vy + k.vy;
  b.vz = parent.vz + k.vz;
  return b;
}

export function createSolarSystem(): Body[] {
  const bodies: Body[] = [];
  const byId = new Map<string, Body>();
  for (const cat of CATALOG) {
    const parent = cat.parent ? byId.get(cat.parent) : undefined;
    const body = makeBody(cat, parent);
    bodies.push(body);
    byId.set(body.id, body);
  }
  return bodies;
}

export function cloneBodies(src: Body[]): Body[] {
  return src.map((b) => ({ ...b, color: [...b.color] as [number, number, number], atmosphere: b.atmosphere ? [...b.atmosphere] as [number, number, number] : undefined }));
}

export function nbodyStep(bodies: Body[], dt: number, gravityScale: number): void {
  const live = bodies.filter((b) => b.alive && !b.particles);
  const acc = live.map(() => ({ x: 0, y: 0, z: 0 }));
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const r2 = dx * dx + dy * dy + dz * dz + 1;
      const r = Math.sqrt(r2);
      const f = (G * gravityScale) / (r2 * r);
      acc[i].x += dx * f * b.mass;
      acc[i].y += dy * f * b.mass;
      acc[i].z += dz * f * b.mass;
      acc[j].x -= dx * f * a.mass;
      acc[j].y -= dy * f * a.mass;
      acc[j].z -= dz * f * a.mass;
    }
  }
  for (let i = 0; i < live.length; i++) {
    const b = live[i];
    b.vx += acc[i].x * dt;
    b.vy += acc[i].y * dt;
    b.vz += acc[i].z * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.angle += b.spin * dt;
  }
}

export function resolveContacts(bodies: Body[]): void {
  const live = bodies.filter((b) => b.alive && !b.particles);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const r = Math.hypot(dx, dy, dz) || 1e-6;
      const min = a.radius + b.radius;
      if (r >= min) continue;
      // Soft bodies and stars convert; until then keep them from passing through.
      if (a.kind === "star" || b.kind === "star" || a.kind === "blackhole" || b.kind === "blackhole") continue;
      const nx = dx / r, ny = dy / r, nz = dz / r;
      const overlap = min - r;
      const ma = a.mass, mb = b.mass;
      const inv = 1 / (ma + mb);
      a.x -= nx * overlap * mb * inv;
      a.y -= ny * overlap * mb * inv;
      a.z -= nz * overlap * mb * inv;
      b.x += nx * overlap * ma * inv;
      b.y += ny * overlap * ma * inv;
      b.z += nz * overlap * ma * inv;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy, rvz = b.vz - a.vz;
      const vn = rvx * nx + rvy * ny + rvz * nz;
      if (vn < 0) {
        const jimp = (-(1.05) * vn) / (1 / ma + 1 / mb);
        a.vx -= (jimp * nx) / ma;
        a.vy -= (jimp * ny) / ma;
        a.vz -= (jimp * nz) / ma;
        b.vx += (jimp * nx) / mb;
        b.vy += (jimp * ny) / mb;
        b.vz += (jimp * nz) / mb;
      }
    }
  }
}

export function dominantBody(bodies: Body[], x: number, y: number, z: number, ignore?: string): Body | undefined {
  let best: Body | undefined;
  let bestA = 0;
  for (const b of bodies) {
    if (!b.alive || b.id === ignore) continue;
    const r = Math.hypot(b.x - x, b.y - y, b.z - z) || 1;
    const a = b.mass / (r * r);
    if (a > bestA) {
      bestA = a;
      best = b;
    }
  }
  return best;
}

export function circularSpeed(mass: number, r: number): number {
  return Math.sqrt((G * mass) / Math.max(r, 1));
}

export function escapeSpeed(m1: number, m2: number, r: number): number {
  return Math.sqrt((2 * G * (m1 + m2)) / Math.max(r, 1));
}

export class Clock {
  paused = false;
  userPicked = false;
  requested = 86400; // sim seconds per real second
  achieved = 86400;
  simTime = 0;
  autoOverview = 86400 * 2;
  autoClose = 600;

  setRequested(v: number, user = true): void {
    this.requested = Math.max(1, v);
    if (user) this.userPicked = true;
  }

  suggest(close: boolean): void {
    if (this.userPicked) return;
    this.requested = close ? this.autoClose : this.autoOverview;
  }
}

export function visualFactors(opts: {
  mode: ScaleMode;
  camDist: number;
  nearestRadius: number;
  contact: boolean;
}): { dist: number; radius: number; star: number } {
  if (opts.mode === "proportional") return { dist: 1, radius: 1, star: 1 };
  // Contact eases toward true proportion only as the camera is already close.
  // A distant overview must stay in exploration scale even while moons orbit their parents.
  const near = Math.max(opts.nearestRadius * 6, 18000);
  const far = Math.max(opts.nearestRadius * 90, 8e7);
  const t = smoothstep(near, far, opts.camDist);
  // Far away the system is compressed and worlds are enlarged so they can be seen and reached.
  const dist = lerp(1, 1.6e-8, t);
  const radius = lerp(1, 3400, t);
  const star = lerp(1, 220, t);
  return { dist, radius, star };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function bodyById(bodies: Body[], id: string): Body | undefined {
  return bodies.find((b) => b.id === id && b.alive);
}

export { catalogById };
