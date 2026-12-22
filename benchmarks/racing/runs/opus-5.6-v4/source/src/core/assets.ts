// Loads the bundled KTX2 textures. Everything is local; nothing is fetched from another host.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

export const BASE = (import.meta as any).env?.BASE_URL ?? './';
export class Assets {
  ktx: KTX2Loader; aniso: number; total = 0; done = 0; onProgress: (p: number, label: string) => void = () => {}; means: Record<string, number[]> = {}; files: { name: string; width: number; height: number; format: number }[] = []; private cache = new Map<string, Promise<THREE.Texture>>();
  constructor(r: THREE.WebGLRenderer) { this.ktx = new KTX2Loader().setTranscoderPath(BASE + 'basis/').setWorkerLimit(6).detectSupport(r); this.aniso = Math.min(16, r.capabilities.getMaxAnisotropy()); }
  private track<T>(p: Promise<T>, label: string) { this.total++; return p.then(v => { this.done++; this.onProgress(this.done / this.total, label); return v; }); }
  async json(path: string) { const r = await fetch(BASE + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); }
  private async raw(path: string) { const t = await this.ktx.loadAsync(BASE + path) as THREE.CompressedTexture; this.files.push({ name: path, width: t.image.width, height: t.image.height, format: t.format as number }); return t; }
  tex(path: string, srgb = false, repeat = true): Promise<THREE.Texture> {
    let p = this.cache.get(path); if (!p) { p = this.track(this.raw(`assets/tex/${path}.ktx2`), path).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = this.aniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.name = path; t.userData = { file: path }; t.needsUpdate = true; return t; }); this.cache.set(path, p); } return p;
  }
  /** Albedo, normal and AO/roughness/metal maps of one scanned material. */
  async pbr(name: string) { const [map, normalMap, arm] = await Promise.all([this.tex(name + '_c', true), this.tex(name + '_n'), this.tex(name + '_a')]); return { map, normalMap, arm }; }
  /** Stacks equally sized textures into one array texture. */
  async array(paths: string[], srgb: boolean, size = 0) {
    const L = await Promise.all(paths.map(p => this.track(this.raw(`assets/tex/${p}.ktx2`), p))), a = L[0], S = size || a.image.width, off = L.map(t => Math.round(Math.log2(t.image.width / S))), levels = Math.min(...L.map((t, i) => t.mipmaps.length - off[i])), mips: any[] = []; if (L.some(t => t.format !== a.format)) throw new Error('array layers use different formats: ' + paths.join(', '));
    for (let l = 0; l < levels; l++) { const d = L.map((t, i) => t.mipmaps[l + off[i]].data as any), n = d.reduce((s: number, x: any) => s + x.byteLength, 0), o = new Uint8Array(n); let k = 0; for (const x of d) { o.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), k); k += x.byteLength; } mips.push({ data: o, width: Math.max(1, S >> l), height: Math.max(1, S >> l) }); }
    const t = new THREE.CompressedArrayTexture(mips, S, S, L.length, a.format as any, a.type); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, this.aniso); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.name = paths[0].split('/')[0] + '[]'; t.userData = { file: paths.join(' + ') }; t.needsUpdate = true; for (const x of L) x.dispose(); return t;
  }
  /** The 8K skies are stored as vertical strips; their blocks are interleaved back into one texture. */
  async sky(name: string) {
    const m = await this.json(`assets/sky/${name}.json`), mips: any[] = []; let fmt = 0, type = 0;
    for (let l = 0; l < m.levels; l++) {
      const S = await Promise.all(Array.from({ length: m.tiles }, (_, i) => this.track(this.raw(`assets/sky/${name}_${l}_${i}.ktx2`), 'sky'))), W = m.width >> l, H = m.height >> l, tw = W / m.tiles, comp = (S[0] as any).isCompressedTexture; fmt = S[0].format as number; type = S[0].type;
      const src = S.map(t => { const d = (comp ? t.mipmaps[0].data : (t.image as any).data) as any; return new Uint8Array(d.buffer, d.byteOffset, d.byteLength); }), rows = comp ? Math.ceil(H / 4) : H, rb = src[0].byteLength / rows, out = new Uint8Array(src[0].byteLength * m.tiles); for (let y = 0; y < rows; y++) for (let i = 0; i < m.tiles; i++) out.set(src[i].subarray(y * rb, (y + 1) * rb), (y * m.tiles + i) * rb);
      mips.push({ data: comp ? out : new Uint16Array(out.buffer), width: W, height: H }); void tw; for (const t of S) t.dispose();
    }
    const t = new THREE.CompressedTexture(mips, m.width, m.height, fmt as any, type as any); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.name = 'sky_' + name; t.needsUpdate = true; return { texture: t, below: m.below as number };
  }
}
