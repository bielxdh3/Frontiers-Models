// Library of scanned PBR materials for everything that is built out of parts (kerbs, walls, houses, props, bark ...).
import * as THREE from 'three';
import { Assets } from '../core/assets.ts';
import { PBR_TILE } from '../world/tiles.ts';
import { lit } from './shared.ts';
import type { LitOpts } from './shared.ts';

export const PBR_NAMES = ['boulder', 'plasterA', 'plasterB', 'plasterC', 'plasterStone', 'stoneCream', 'stoneBlock', 'stoneDry', 'roofTile', 'paving', 'cobble', 'concrete', 'woodPaint', 'woodRaw', 'metalPaint', 'fabric', 'barkPine', 'barkOlive', 'barkPalm', 'barkCypress', 'leather', 'suede'];
export interface MatOpts { tint?: boolean; /** multiply albedo towards the vertex colour: albedo / mean * colour */ side?: THREE.Side; metal?: number; rough?: number; normal?: number; grime?: boolean; envI?: number; key?: string; lit?: LitOpts; bright?: number; /** enlarges the scan */ scale?: number }
export class Materials {
  maps: Record<string, { map: THREE.Texture; normalMap: THREE.Texture; arm: THREE.Texture }> = {}; means: Record<string, number[]> = {}; private lib = new Map<string, THREE.MeshStandardMaterial>();
  async load(a: Assets) { this.means = await a.json('assets/tex/means.json'); await Promise.all(PBR_NAMES.map(async n => { this.maps[n] = await a.pbr(n); })); }
  /** UVs of all authored geometry are in metres; the scan's physical size turns them into texture coordinates. */
  get(name: string, o: MatOpts = {}) {
    const key = `${name}${o.scale ?? ''}|${o.tint ? 1 : 0}${o.grime ? 1 : 0}|${o.side ?? 0}|${o.metal ?? 'n'}|${o.rough ?? 1}|${o.normal ?? 1}|${o.bright ?? 1}|${o.key ?? ''}`; let m = this.lib.get(key); if (m) return m; const t = this.maps[name], mean = this.means[name] ?? [0.4, 0.4, 0.4];
    m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.arm, aoMap: t.arm, metalnessMap: o.metal === undefined ? null : t.arm, metalness: o.metal ?? 0, roughness: o.rough ?? 1, side: o.side ?? THREE.FrontSide, vertexColors: !!o.tint }); m.normalScale.setScalar(o.normal ?? 1); m.name = name + (o.key ? ':' + o.key : '');
    const k = 1 / PBR_TILE[name] / (o.scale ?? 1), frag: [string, string][] = [...(o.lit?.frag ?? [])]; if (o.tint) frag.push(['#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb * vec3( ${mean.map(v => (1 / Math.max(v, 0.02)).toFixed(4)).join(', ')} );`]); else if (o.bright) frag.push(['#include <color_fragment>', `diffuseColor.rgb *= ${o.bright.toFixed(3)};`]);
    if (o.grime) frag.push(['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 wg = wposFromView( - vViewPosition ); float n1 = texture2D( aoMap, wg.xz * 0.11 + wg.y * 0.07 ).g, n2 = texture2D( map, vec2( wg.x + wg.z, wg.y * 0.35 ) * 0.09 ).g / ${Math.max(mean[1], 0.05).toFixed(3)}; float g = smoothstep( 1.25, 0.0, vGrime + ( n1 - 0.6 ) * 0.9 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.52, 0.47, 0.40 ), g * 0.85 ); diffuseColor.rgb *= mix( 1.0, 0.72 + 0.28 * n2, 0.6 ); roughnessFactor = mix( roughnessFactor, 0.95, g ); }`]);
    const vert: [string, string][] = [['#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = uv * ${k.toFixed(5)};\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv = uv * ${k.toFixed(5)};\n#endif\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv = uv * ${k.toFixed(5)};\n#endif\n#ifdef USE_AOMAP\nvAoMapUv = uv * ${k.toFixed(5)};\n#endif\n#ifdef USE_METALNESSMAP\nvMetalnessMapUv = uv * ${k.toFixed(5)};\n#endif`], ...(o.lit?.vert ?? [])]; if (o.grime) { vert.push(['#include <common>', '#include <common>\nattribute float grime; varying float vGrime;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvGrime = grime;']); frag.unshift(['#include <common>', '#include <common>\nvarying float vGrime;']); }
    lit(m, { ...o.lit, key: 'pbr' + key, vert, frag, defines: { ...(o.lit?.defines || {}), ...(['paving', 'concrete', 'cobble', 'stoneCream'].includes(name) ? { CAR_AO: '', HEAD_GAIN: '2.6' } : {}) } }); this.lib.set(key, m); return m;
  }
  all() { return [...this.lib.values()]; }
}
