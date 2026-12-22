// Builds the whole world in the order demanded by the single source of truth:
// spline -> road meshes + collider -> terrain -> exclusion zone -> barriers -> objects grounded on the terrain.
import { mod } from '../core/math.ts';
import { Batch } from './batch.ts';
import { Flora } from './flora.ts';
import { Trackside } from './trackside.ts';
import { buildBridge } from './bridge.ts';
import { buildCliffs } from './cliff.ts';
import type { RockSheet } from './cliff.ts';
import { Village } from './village.ts';
import type { Species } from '../render/treeGeo.ts';
import { Barriers, TriGrid } from './collider.ts';
import type { WallKind } from './collider.ts';
import { placeRocks, ravineBed } from './rocks.ts';
import type { Rock, Stream } from './rocks.ts';
import { Road } from './road.ts';
import type { MeshData } from './road.ts';
import { Terrain } from './terrain.ts';
import { Track } from './track.ts';
import type { TrackJson } from './track.ts';

/** Everything that stands on the ground is registered here so validateWorld() can check it. */
export interface WorldObject {
  kind: 'building' | 'tree' | 'shrub' | 'boulder' | 'prop' | 'wall' | 'plant'; name: string; x: number; z: number; y: number; // y = base height
  r: number; box?: [number, number][]; // footprint: circle or polygon
  rigid: boolean; sunk?: boolean; zone: string; s: number; t: number; arch?: string; layer?: number; species?: string;
}
export interface Checkpoint { i: number; s: number }

export class World {
  track: Track; terrain: Terrain; road: Road; tris = new TriGrid(); bars = new Barriers(); objects: WorldObject[] = []; meshes: MeshData[] = []; checkpoints: Checkpoint[] = []; rocks: Rock[] = []; stream: Stream[] = []; cliffs: RockSheet[] = []; flora!: Flora; batch: Batch; side!: Trackside; village!: Village; /** trees asked for by the village, planted before the wild growth */ grove: [Species, number, number, number][] = []; /** plants that sit on walls, pots and window boxes */ sprigs: { kind: 'climber' | 'ivy' | 'flowers' | 'greens'; x: number; y: number; z: number; s: number; rot: number }[] = []; /** roof outlines for the sky-visibility map */ roofs: { box: [number, number][]; y: number }[] = []; private solid = new Map<number, { x: number; z: number; r: number; box?: [number, number][] }[]>(); timings: Record<string, number> = {};
  constructor(json: TrackJson) { this.track = new Track(json); this.terrain = new Terrain(this.track); this.road = new Road(this.track, this.terrain, this.tris); this.batch = new Batch((x, z, coarse) => { const p = this.track.project(x, z); return coarse ? Math.floor(p.s / 240) : Math.floor(p.s / 60) * 3 + (p.d < 23 ? 0 : p.t < 0 ? 1 : 2); }); }
  *build(): Generator<{ p: number; label: string }> {
    const t = (k: string, f: () => void) => { const a = performance.now(); f(); this.timings[k] = Math.round(performance.now() - a); };
    let a = performance.now(); for (const p of this.terrain.bake()) yield { p: p * 0.6, label: 'Shaping the coastline' }; this.timings.terrain = Math.round(performance.now() - a);
    t('road', () => this.road.build()); this.meshes.push(...this.road.meshes); yield { p: 0.7, label: 'Laying asphalt' };
    t('checkpoints', () => { const n = this.track.json.checkpoints; for (let i = 0; i < n; i++) this.checkpoints.push({ i, s: mod(this.track.startS + this.track.length * i / n, this.track.length) }); });
    t('cliffs', () => { this.cliffs = buildCliffs(this); }); yield { p: 0.76, label: 'Cutting the cliff road' };
    t('trackside', () => { this.side = new Trackside(this, this.batch); this.side.waterfront(); this.side.barriers(); this.side.countryside(); }); yield { p: 0.82, label: 'Dressing the seafront' };
    t('village', () => { this.village = new Village(this, this.batch, this.side); this.village.build(); }); yield { p: 0.83, label: 'Building the village' };
    t('bridge', () => buildBridge(this)); t('rocks', () => { this.rocks = placeRocks(this); }); yield { p: 0.85, label: 'Placing rocks' };
    { this.flora = new Flora(this); a = performance.now(); for (const p of this.flora.grow()) yield { p: 0.85 + p * 0.15, label: 'Growing the woods' }; this.timings.flora = Math.round(performance.now() - a); } this.stream = ravineBed(this); for (const r of this.rocks) if (!r.small) this.bars.addPost(r.x, r.z, r.s * 0.82, r.y - 0.5, r.y + r.s * r.sy * 1.35, 'rock'); this.bars.cores();
    yield { p: 1, label: 'World ready' };
  }
  /** Drops an object onto the ground by raycast and registers it. */
  place(o: Omit<WorldObject, 'y' | 's' | 't' | 'zone'> & { y?: number }): WorldObject { const p = this.track.project(o.x, o.z), y = o.y ?? this.groundY(o.x, o.z), r: WorldObject = { ...o, y, s: p.s, t: p.t, zone: this.track.zoneAt(p.s) }; this.objects.push(r); if (o.kind !== 'tree' && o.kind !== 'shrub' && o.kind !== 'plant') { const R = o.r + 1, x0 = Math.floor((o.x - R) / 10), x1 = Math.floor((o.x + R) / 10), z0 = Math.floor((o.z - R) / 10), z1 = Math.floor((o.z + R) / 10); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 8192 + j; (this.solid.get(k) ?? this.solid.set(k, []).get(k)!).push(o); } } return r; }
  /** True when something solid already occupies the spot. */
  blocked(x: number, z: number, r: number) { for (const o of this.solid.get(Math.floor(x / 10) * 8192 + Math.floor(z / 10)) ?? []) { if (o.box) { let d = -Infinity; const P = o.box; let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - a[1] * b[0]; } for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); d = Math.max(d, ((x - a[0]) * ez - (z - a[1]) * ex) / l * Math.sign(A)); } if (d < r) return true; } else if (Math.hypot(o.x - x, o.z - z) < o.r + r) return true; } return false; }
  private pavedCells = new Set<number>(); /** Marks ground covered by paving; nothing sprouts through it. */
  pave(x: number, z: number) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) this.pavedCells.add((Math.floor(x + i) + 4096) * 8192 + Math.floor(z + j) + 4096); }
  paved(x: number, z: number) { return this.pavedCells.has((Math.floor(x) + 4096) * 8192 + Math.floor(z) + 4096); }
  /** Built-up ground where wild vegetation does not grow. */
  inVillage(x: number, z: number) { const p = this.track.project(x, z), v = this.track.zones.find(q => q.id === 'Z3')!; return p.d < 58 && this.track.rangeDist(p.s, v) < 6; }
  groundY(x: number, z: number) { return Math.max(this.terrain.height(x, z), this.tris.height(x, z, 1e9)); }
  /** Distance from the asphalt edge (negative on the road). */
  clearance(x: number, z: number) { const p = this.track.project(x, z); return Math.max(Math.abs(p.t), p.d) - p.f.hw; }
  wall(pts: [number, number][], y0: (i: number) => number, h: number, kind: WallKind) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], p = this.track.project((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); const y = Math.min(y0(i), y0(i + 1)); this.bars.addWall(a[0], a[1], b[0], b[1], y - 1, Math.max(y0(i), y0(i + 1)) + h, kind, p.f.x, p.f.z); } }
}
