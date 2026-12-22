// How a frame-rate setting is judged on a machine that is shared with other programs.
export const SETTINGS = ['high-golden', 'high-night', 'low-golden', 'low-night'];
/** The n runs with the least outside load speak for a setting, whatever their result: the choice looks at the disturbance, never at the frame rate. */
export function summarize(perf, n = 3) {
  const out = {}; for (const key of SETTINGS) {
    const all = perf.runs.filter(r => `${r.quality}-${r.tod}` === key); if (!all.length) continue; const pick = [...all].sort((a, b) => a.othersCores - b.othersCores).slice(0, n), load = pick.map(r => r.othersCores); pick.sort((a, b) => a.avg - b.avg); const m = pick[pick.length >> 1];
    out[key] = { avg: m.avg, low1: m.low1, best: pick.at(-1).avg, worst: pick[0].avg, slowestOfAll: Math.min(...all.map(r => r.avg)), scriptMs: m.scriptMs ?? null, gpu: perf.gpu?.[key] ?? null, runs: all.length, calm: pick.filter(r => !r.disturbed).length, outside: [Math.min(...load), Math.max(...load)] };
  } return out;
}
