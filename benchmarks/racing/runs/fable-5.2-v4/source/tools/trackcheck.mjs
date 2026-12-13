import fs from 'node:fs'; import { buildTrack, trackMetrics } from '../src/track.js';
const T = buildTrack(JSON.parse(fs.readFileSync('track.json', 'utf8')));
console.log(JSON.stringify(trackMetrics(T), null, 1));
// tight corners list
let inC = false, st = 0, mr = 1e9;
for (let i = 0; i < T.N; i++) { const r = 1 / Math.max(1e-6, Math.abs(T.curv[i])); if (r < 120) { if (!inC) { inC = true; st = i; mr = r; } mr = Math.min(mr, r); } else if (inC) { inC = false; console.log(`corner ${st}-${i} zone ${T.zone[st]} minR ${mr.toFixed(0)} dir ${T.curv[st + 2] > 0 ? 'R' : 'L'} p=${T.param[st].toFixed(1)}`); } }
// min distance between non-adjacent parts
let md = 1e9, pair = null; for (let i = 0; i < T.N; i += 4) for (let j = i + 150; j < T.N; j += 4) { if (i + T.N - j < 150) continue; const d = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]); if (d < md) { md = d; pair = [i, j]; } }
console.log('min self distance', md.toFixed(1), pair);
