// Frame rate on the real GPU: the game's own animation loop, vsync off, five AI
// around the player through the village (and the woods, for comparison).
import os from 'node:os';
import path from 'node:path';
import { gpuName, open, ROOT } from '../lib/harness.mjs';

const UNCAPPED = ['--disable-frame-rate-limit', '--disable-gpu-vsync'];
// long runs with vsync on, as a player sees the game: how often a frame is dropped
const STEADY = [{ name: 'golden', quality: 'high', time: 'golden', s: 1570 }, { name: 'night', quality: 'high', time: 'night', s: 1570 }];
const RIVALS = [{ ds: 7, d: 2 }, { ds: 15, d: -2 }, { ds: 24, d: 1.5 }, { ds: -8, d: 2.2 }, { ds: -15, d: -1.8 }];
export const RUNS = [
  { name: 'high golden, village', quality: 'high', time: 'golden', s: 1570, target: 60 },
  { name: 'high night, village', quality: 'high', time: 'night', s: 1570, target: 60 },
  { name: 'high golden, woods', quality: 'high', time: 'golden', s: 2400, target: 60 },
  { name: 'low golden, village', quality: 'low', time: 'golden', s: 1570, target: 60 }
];

async function sample(page, run, seconds) {
  return page.evaluate(async ({ run, rivals, seconds }) => {
    const P = window.__pose, g = window.__game;
    P.race({ player: { s: run.s, d: 0, speed: 22 }, rivals, time: run.time });
    g.state.manual = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(1500);
    const frames = [];
    let calls = 0, triangles = 0;
    await new Promise((resolve) => {
      let last = performance.now();
      const start = last;
      const tick = (now) => {
        frames.push(now - last);
        last = now;
        calls = Math.max(calls, g.renderer.info.render.calls);
        triangles = Math.max(triangles, g.renderer.info.render.triangles);
        if (now - start < seconds * 1000) requestAnimationFrame(tick); else resolve();
      };
      requestAnimationFrame(tick);
    });
    g.state.manual = true;
    return { frames: frames.slice(1), calls, triangles, end: Math.round(g.race.player.car.s) };
  }, { run, rivals: RIVALS, seconds });
}

export function summarise(frames) {
  const sorted = [...frames].sort((a, b) => b - a);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  return {
    fps: +(1000 / mean(frames)).toFixed(1),
    low1: +(1000 / mean(sorted.slice(0, Math.max(1, Math.ceil(frames.length * 0.01))))).toFixed(1),
    worstMs: +sorted[0].toFixed(1),
    frames: frames.length
  };
}

export async function perfSuite(suite, { seconds = 15, repeats = 2 } = {}) {
  const results = [];
  for (const run of RUNS) {
    const session = await open({ query: `?quality=${run.quality}&time=${run.time}`, extraArgs: UNCAPPED });
    try {
      await session.page.addScriptTag({ path: path.join(ROOT, 'tools', 'lib', 'pose-page.js') });
      if (!suite.data.machine) {
        suite.data.machine = {
          gpu: await gpuName(session.page), cpu: os.cpus()[0].model.trim(), browser: `Chromium ${session.browser.version()} (headless)`,
          resolution: '1920x1080'
        };
        suite.log(JSON.stringify(suite.data.machine));
      }
      // repeated, because whatever else the machine is doing shows up in the numbers
      const passes = [];
      for (let k = 0; k < repeats; k++) {
        const raw = await sample(session.page, run, seconds);
        passes.push({ ...summarise(raw.frames), drawCalls: raw.calls, triangles: raw.triangles, endS: raw.end });
      }
      const stats = { name: run.name, ...passes.reduce((a, b) => (b.fps < a.fps ? b : a)), passes };
      results.push(stats);
      suite.check(`${run.name}: average at least ${run.target} FPS`, stats.fps >= run.target,
        `slower of ${repeats} passes: ${stats.fps} FPS avg, ${stats.low1} FPS 1% low, worst frame ${stats.worstMs} ms (passes ${passes.map((p) => `${p.fps}/${p.low1}`).join(', ')}), ${stats.drawCalls} draw calls, ${(stats.triangles / 1e6).toFixed(2)} M triangles`);
      for (const p of session.problems) suite.log(`  ${p}`);
    } finally {
      await session.close();
    }
  }
  suite.data.fps = results;

  // reported, not pass/fail: other programs on the machine show up here
  suite.data.steady = [];
  for (const run of STEADY) {
    const session = await open({ query: `?quality=${run.quality}&time=${run.time}` });
    try {
      await session.page.addScriptTag({ path: path.join(ROOT, 'tools', 'lib', 'pose-page.js') });
      const raw = await sample(session.page, run, 40);
      const stats = { name: run.name, seconds: 40, frames: raw.frames.length, dropped: raw.frames.filter((f) => f > 25).length, over50: raw.frames.filter((f) => f > 50).length, worstMs: +Math.max(...raw.frames).toFixed(1) };
      suite.data.steady.push(stats);
      suite.log(`vsync on, ${run.name}: ${stats.dropped} of ${stats.frames} frames late, ${stats.over50} over 50 ms, worst ${stats.worstMs} ms`);
    } finally {
      await session.close();
    }
  }
}
