// Builds the car geometry off the main thread while textures load.
import { buildCarGeo } from './carGeo.ts';
self.onmessage = (e: MessageEvent) => { const g = buildCarGeo(e.data), T = new Set<ArrayBufferLike>(); const walk = (o: any) => { if (!o || typeof o !== 'object') return; if (ArrayBuffer.isView(o)) { T.add(o.buffer); return; } for (const k of Object.values(o)) walk(k); }; walk(g); (self as any).postMessage(g, [...T]); };
