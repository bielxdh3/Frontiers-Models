// Everything loaded before the first frame, with honest progress.
import type { Gpu } from '../gpu/kit.ts';
import type { Renderer } from './renderer.ts';
import { TextureLoader, type TexKind } from './textures.ts';

type Slot = [name: string, kind: TexKind | 'height', radius?: number, zero?: number] | null;
// A colour, H relief, B, C, D extra layers
const SETS: Record<string, [Slot, Slot, Slot, Slot, Slot]> = {
  earth: [['earth_day', 'srgb'], ['earth_h', 'height', 6371008], ['earth_clouds', 'mask'], ['earth_night', 'mask'], ['earth_sea', 'mask']],
  moon: [['moon', 'srgb'], ['moon_h', 'height', 1737400], null, null, null],
  mercury: [['mercury', 'srgb'], ['mercury_h', 'height', 2439400], null, null, null],
  mars: [['mars', 'srgb'], ['mars_h', 'height', 3389500], ['valles', 'srgb'], ['valles_h', 'height', 3389500], null],
  venus: [['venus', 'srgb'], null, null, null, null], jupiter: [['jupiter', 'srgb'], null, null, null, null], saturn: [['saturn', 'srgb'], null, null, null, null], neptune: [['neptune', 'srgb'], null, null, null, null],
  io: [['io', 'srgb'], null, null, null, null], europa: [['europa', 'srgb'], null, null, null, null], ganymede: [['ganymede', 'srgb'], null, null, null, null], callisto: [['callisto', 'srgb'], null, null, null, null],
  enceladus: [['enceladus', 'srgb'], null, null, null, null], triton: [['triton', 'srgb'], null, null, null, null], pluto: [['pluto', 'srgb'], null, null, null, null], charon: [['charon', 'srgb'], null, null, null, null],
  vesta: [['vesta', 'srgb'], ['vesta_h', 'height', 261400, 261400], null, null, null], ceres: [null, ['ceres_h', 'height', 469700], null, null, null],
};
export const ASSET_COUNT = Object.values(SETS).flat().filter(Boolean).length + 3;

export async function loadAssets(gpu: Gpu, r: Renderer, step: () => void): Promise<{ bytes: number }> {
  const T = new TextureLoader(gpu); await T.init();
  const white = T.flat([1, 1, 1, 1]), black = T.flat([0, 0, 0, 1]), flatH = T.flat([0, 0, 0, 0], 'r16float');
  r.addTextures('none', [white, flatH, black, black, black, black]);
  const ring = await T.strip('saturn_ring'); step(); r.setRing(ring);
  const sky = T.image('milkyway', 'srgb').then((t) => { step(); return t; });
  const stars = fetch('./data/stars.bin').then((x) => x.arrayBuffer()).then((b) => { step(); return packStars(new Int16Array(b)); });
  // a few at a time: decoding is parallel, but memory for full-size bitmaps is not free
  const jobs = Object.entries(SETS); let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const [name, slots] = jobs[next++];
      const t = await Promise.all(slots.map(async (s, i) => {
        if (!s) return i === 0 ? white : i === 1 ? flatH : black;
        const x = s[1] === 'height' ? await T.height(s[0], s[2]!, s[3] ?? 0) : await T.image(s[0], s[1]); step(); return x;
      }));
      r.addTextures(name, [...t, ring]);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  r.setSky(await sky, await stars);
  T.dispose();
  return { bytes: T.bytes };
}

/** Yale Bright Star Catalogue: real directions, brightness and colour of every star visible to the eye. */
function packStars(s: Int16Array): Float32Array {
  const n = s.length / 4, out: number[] = [], c = 0.91748206, e = 0.39777716;
  for (let i = 0; i < n; i++) {
    const ra = (s[i * 4] / 32767) * Math.PI + Math.PI, de = (s[i * 4 + 1] / 32767) * (Math.PI / 2), mag = s[i * 4 + 2] / 1000, bv = s[i * 4 + 3] / 1000;
    const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de);
    // brightness compressed a little: the eye does the same, and faint stars stay visible without the bright ones shouting
    const flux = 2.1 * Math.pow(10, -0.4 * 0.74 * (mag - 1.2));
    out.push(x, y * c + z * e, -y * e + z * c, Math.floor(Math.min(flux, 30) * 1024) + Math.min(0.999, Math.max(0, (bv + 0.45) / 2.6)));
  }
  return new Float32Array(out);
}
