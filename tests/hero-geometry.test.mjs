import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const svg = readFileSync(resolve(root, 'assets/frontier-models-hero-v7.svg'), 'utf8');
const renderer = readFileSync(resolve(root, 'scripts/render-benchmark-assets.mjs'), 'utf8');
const orbit = JSON.parse(readFileSync(resolve(root, 'benchmarks/solar-system/RUNS.json'), 'utf8'));
const racing = JSON.parse(readFileSync(resolve(root, 'benchmarks/racing/RUNS.json'), 'utf8'));
const orbitById = new Map(orbit.runs.map(run => [run.id, run]));
const models = benchmark => [...svg.matchAll(new RegExp('<g data-role="run" data-benchmark="' + benchmark + '" data-model="([^"]+)"', 'g'))].map(([, id]) => id);

test('hero presents two benchmarks and one accurate featured-run total without an orbital diagram', () => {
  assert.match(svg, /<title id="title">Frontier Models — Racing and Orbitarium benchmark collection<\/title>/);
  assert.match(svg, /viewBox="0 0 1440 650"/);
  assert.doesNotMatch(svg, /BENCHMARK COLLECTION|02 CURRENT RUNS|05 CURRENT REFERENCES|OPEN PROJECT ARCHIVE|<text[^>]*>CURRENT<\/text>/);
  assert.doesNotMatch(svg, /BENCHMARK 002|BENCHMARK 001|GAMEPLAY ENGINEERING|PRODUCT &amp; SIMULATION|data-role="collection-counts"|HISTORICAL \/ NON-FRONTIER/);
  const featuredRacing = racing.current_arena;
  const count = featuredRacing.length + orbit.current_arena.length;
  assert.equal(count, 13);
  assert.match(svg, /data-role="current-run-count"/);
  assert.match(svg, new RegExp('>' + String(count).padStart(2, '0') + '<\\/text>'));
  assert.match(svg, new RegExp('>' + featuredRacing.length + ' Racing · ' + orbit.current_arena.length + ' Orbitarium<\\/text>'));
  assert.match(svg, /FEATURED RUNS<\/text>/);
  assert.match(svg, /aria-label="13 featured runs: 7 Racing and 6 Orbitarium"/);
  assert.match(readFileSync(resolve(root, 'README.md'), 'utf8'), /current%20runs-13-DB2777/);
  assert.match(readFileSync(resolve(root, 'README-PT-BR.md'), 'utf8'), /atuais-13-DB2777/);
  assert.match(svg, />FRONTIER<\/text>/);
  assert.match(svg, />MODELS<\/text>/);
  assert.doesNotMatch(svg, /data-role="orbit"|data-role="planet"|data-role="sun"|<ellipse\b/);
  assert.doesNotMatch(renderer, /orbitSpecs|orbitRings|orbitCenter/);
});

test('Racing first: seven current runs exclude the outdated Racing Astra', () => {
  assert.deepEqual(models('racing'), racing.current_arena);
  assert.ok(racing.superseded_runs.includes('gpt-6-astra-v3.4'));
  assert.ok(!racing.current_arena.includes('gpt-6-astra-v3.4'));
  assert.deepEqual(models('racing'), ['opus-5.6-v4', 'sonnet-5.6-v4', 'fable-5.2-v4', 'gpt-6.2-sol-v3.5', 'gemini-4-neon-v3.5', 'gpt-6.3-astra-persistent-v4', 'gpt-6.3-astra-max-v4']);
  const entries = racing.runs;
  for (const id of models('racing')) {
    const run = entries.find(run => run.id === id);
    assert.ok(run);
    assert.ok(run.display_status.startsWith('current-'));
    assert.match(svg, new RegExp('>' + run.model.replace(/[.*+?^$()|[\]{}]/g, '\\$&') + '<'));
  }
  for (const id of [...racing.legacy_runs, ...racing.superseded_runs, ...racing.open_weight_leader_runs, ...racing.non_frontier_runs]) assert.ok(!models('racing').includes(id));
  assert.ok(svg.indexOf('<g data-benchmark="racing">') < svg.indexOf('<g data-benchmark="orbitarium">'));
  assert.match(svg, /FEATURED RUNS/);
  assert.match(svg, />Racing-bench<\/text>/);
});

test('Orbitarium second: all six current references preserved in registry order', () => {
  assert.deepEqual(models('orbitarium'), orbit.current_arena);
  assert.equal(models('orbitarium').length, 6);
  assert.ok(models('orbitarium').includes('gemini-4-argon-source'));
  assert.ok(!models('orbitarium').includes('gemini-3.8-flash-high-frontier-v2'));
  for (const id of orbit.current_arena) {
    const name = orbitById.get(id)?.model;
    assert.ok(name);
    assert.ok(svg.includes('>' + name + '</text>'), name);
  }
});

test('all thirteen visible run badges stay inside their benchmark panels, without overlap', () => {
  const racingBadges = [...svg.matchAll(/<g data-role="run" data-benchmark="racing" data-model="[^"]+">\s*<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="56"/g)]
    .map(([, x, y, w]) => ({ x: Number(x), y: Number(y), w: Number(w) }));
  const orbitBadges = [...svg.matchAll(/<g data-role="run" data-benchmark="orbitarium" data-model="[^"]+">\s*<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="56"/g)]
    .map(([, x, y, w]) => ({ x: Number(x), y: Number(y), w: Number(w) }));
  assert.equal(racingBadges.length, 7);
  assert.equal(orbitBadges.length, 6);
  assert.ok(orbitBadges.slice(0,3).every(b => b.y === 455));
  assert.ok(orbitBadges.slice(3,6).every(b => b.y === 517));
  assert.ok(orbitBadges.slice(6).every(b => b.y === 579));
  for (const b of racingBadges) {
    assert.ok(b.x >= 613 && b.x + b.w <= 1388 && b.y >= 51 && b.y + 56 <= 331);
  }
  assert.ok(racingBadges.slice(0,3).every(b => b.y === racingBadges[0].y));
  assert.ok(racingBadges.slice(3,6).every(b => b.y === racingBadges[3].y));
  assert.ok(racingBadges.slice(6).every(b => b.y === racingBadges[6].y));
  assert.ok(racingBadges[3].y >= racingBadges[0].y + 56);
  assert.ok(racingBadges[6].y >= racingBadges[3].y + 56);
  assert.ok(!svg.includes('Gemini 3.8 Flash'));
  for (let i=0;i<racingBadges.length;i++) {
    for (let j=i+1;j<racingBadges.length;j++) {
      const a=racingBadges[i],b=racingBadges[j];
      assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+56<=b.y || b.y+56<=a.y,
        'Racing badges must not overlap');
    }
  }
  for (let i=0;i<orbitBadges.length;i++) {
    for (let j=i+1;j<orbitBadges.length;j++) {
      const a=orbitBadges[i],b=orbitBadges[j];
      assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+56<=b.y || b.y+56<=a.y, 'Orbitarium badges must not overlap');
    }
  }
  for (const b of orbitBadges) {
    assert.ok(b.x >= 613 && b.x + b.w <= 1388 && b.y >= 345 && b.y + 56 <= 615);
  }
});

test('current-run SVG does not include Orbitarium historical/non-frontier IDs', () => {
  const current = new Set(orbit.current_arena);
  const orbitariumIds = models('orbitarium');
  for (const run of orbit.runs) {
    if (current.has(run.id)) continue;
    assert.ok(!orbitariumIds.includes(run.id), 'non-frontier run in current SVG: ' + run.id);
  }
  assert.equal(models('orbitarium').length + models('racing').length, 13);
});

test('hero is deterministic, source-driven and free of AI rankings', () => {
  assert.match(renderer, /orbitarium\.current_arena/);
  assert.match(renderer, /racing\.current_arena\.map/);
  assert.doesNotMatch(svg, /RANK|RATING|SCORE|BENCHMARK WINNER/i);
});
