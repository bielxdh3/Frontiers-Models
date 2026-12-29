import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

for (const [id, tree, count, bytes] of [
  ['sonnet-5.6', '2ed57ff81f98d3d793ee4ff31e647a6e17669bab', 343, 541420870],
  ['opus-5.6', '302bef8b978701da137d25cf4a60bb9a9dd4a3f8', 217, 355448208],
  ['gpt-6.3-astra-max-v3', 'b7d8110e4882e0900c414cc2b2288073940c38bb', 469, 1204447887],
  ['gpt-6.3-astra-persistent-v3', 'b9d0142dc3e44887452b8eaa7061d8fd1c888283', 589, 1211654848],
])
  test(id + ' Orbitarium V3 preserves the complete run folder byte for byte', () => {
    const base = 'benchmarks/solar-system/runs/' + id + '/';
    const manifest = JSON.parse(readFileSync(base + 'SOURCE-FILES.json', 'utf8'));
    assert.equal(git('rev-parse', 'HEAD:' + base + 'source').trim(), tree);
    assert.equal(manifest.source_tree, tree);
    assert.equal(manifest.file_count, count);
    assert.equal(manifest.total_bytes, bytes);
    const listed = git('ls-tree', '-r', '-z', 'HEAD:' + base + 'source').split('\0').filter(Boolean);
    assert.deepEqual(listed, manifest.files.map(f => `${f.mode} blob ${f.git_blob_sha1}\t${f.path}`));
  });

for (const [id, name, en, pt, expected] of [
  ['gpt-6.3-astra-max-v3', 'GPT-6.3 Astra MAX', '78,229,275', '78.229.275', /78[.,]23.*1h 30m/],
  ['gpt-6.3-astra-persistent-v3', 'GPT-6.3 Astra Persistent', '95,525,151', '95.525.151', /95[.,]53.*2h 02m/],
]) test(name + ' metrics count the build turns once and stay consistent in both languages', () => {
  const base = 'benchmarks/solar-system/';
  const { runs, current_arena } = JSON.parse(readFileSync(base + 'RUNS.json', 'utf8'));
  assert.ok(current_arena.includes(id + '-source'));
  const m = runs.find(r => r.id === id + '-source').execution_metrics;
  const { total, ...parts } = m.tokens;
  assert.equal(Object.values(parts).reduce((a, b) => a + b, 0), total);
  assert.equal(m.tokens.input_uncached + m.tokens.cache_read, m.input_total_including_cache);
  assert.equal(Math.round(m.turn_duration_seconds.reduce((a, b) => a + b, 0) * 1000), Math.round(m.project_elapsed_seconds * 1000));
  const metrics = readFileSync(base + 'EXECUTION-METRICS.md', 'utf8');
  assert.ok(metrics.includes(en) && metrics.includes(pt));
  for (const p of ['README.md', 'README-PT-BR.md', base + 'README.md', base + 'README-PT-BR.md']) {
    const row = readFileSync(p, 'utf8').split('\n').find(l => l.includes('**' + name + '**') && l.includes('runs/' + id + '/source/'));
    assert.ok(row.includes('runs/' + id + '/source/'), p);
    assert.match(row, expected, p);
  }
});
