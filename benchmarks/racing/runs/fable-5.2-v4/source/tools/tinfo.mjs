import fs from 'node:fs'; import { buildTrack } from '../src/track.js';
const T = buildTrack(JSON.parse(fs.readFileSync('track.json', 'utf8'))); let b0 = -1, b1 = -1; for (let i = 0; i < T.N; i++) if (T.bridge[i] > 0.5) { if (b0 < 0) b0 = i; b1 = i; }
console.log(JSON.stringify({ N: T.N, ds: T.ds, start: T.startIndex, zones: T.zoneRanges, bridge: [b0, b1], plaza: T.plaza.i, plazaSide: T.plaza.side, village: T.villageRange, cps: T.checkpoints.length }));
let tight = []; for (let i = 0; i < T.N; i += 20) if (Math.abs(T.curv[i]) > 1 / 45) tight.push(i + (T.curv[i] > 0 ? 'R' : 'L')); console.log(tight.join(' '));
