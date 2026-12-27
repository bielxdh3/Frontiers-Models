import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const base = 'benchmarks/solar-system/';
const registry = JSON.parse(readFileSync(resolve(root, base + 'RUNS.json'), 'utf8'));
const id = 'gpt-6.3-astra-persistent-source';
const run = registry.runs.find(item => item.id === id);
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
const read = path => readFileSync(resolve(root, path), 'utf8');

test('Astra Persistent preserves a curated, byte-exact application snapshot from the pinned source tree', () => {
  assert.ok(run);
  assert.ok(!registry.current_arena.includes(id) && registry.non_frontier_or_outdated.includes(id));
  assert.equal(run.model, 'GPT-6.3 Astra Persistent');
  assert.equal(run.source_commit, '0c94995ee3cff6adfaee38c4cbd5153ad10e6128');
  assert.equal(run.source_tree, 'cf6b3ee37136039b398af5d764f180d847fba2e7');
  assert.equal(run.prompt, null);
  assert.equal(run.live_url, 'https://orbitarium-gpt-6.3-astra-persistent.biel.dev.br/');
  assert.equal(run.target_path, 'runs/gpt-6.3-astra-persistent/source');
  assert.equal(run.status, 'imported');
  assert.equal(run.arena_visibility, 'non-frontier-or-outdated');
  assert.equal(run.archive_status, 'self-contained');
  assert.equal(run.source_file_count, 219);
  assert.equal(run.source_bytes, 28216459);

  const manifest = JSON.parse(read(base + run.manifest));
  assert.equal(Object.hasOwn(manifest, 'source_repository'), false);
  assert.doesNotMatch(read(base + run.provenance), /^\| Source repository \|/m);
  assert.equal(manifest.source_branch, 'main');
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.upstream_file_count, 13331);
  assert.equal(manifest.upstream_total_bytes, 767730526);
  assert.equal(manifest.snapshot_root, 'source/');
  assert.equal(manifest.file_count, 219);
  assert.equal(manifest.total_bytes, 28216459);
  assert.equal(manifest.files.length, manifest.file_count);
  assert.equal(manifest.files.reduce((sum, file) => sum + file.bytes, 0), manifest.total_bytes);
  assert.deepEqual(manifest.excluded_paths.map(path => path.split(' ')[0]), ['.workspace/', 'node_modules/', 'verification/']);
  assert.ok(manifest.files.some(file => file.path === 'Observatorio.html' && file.bytes === 11999291));
  assert.ok(manifest.files.every(file => file.mode === '100644' &&
    /^[a-f0-9]{40}$/.test(file.git_blob_sha1) && /^[a-f0-9]{64}$/.test(file.sha256)));

  const archivePath = base + run.target_path;
  const treeEntries = git('ls-tree', '-r', '-z', 'HEAD:' + archivePath).split('\0').filter(Boolean);
  const sorted = [...manifest.files].sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  assert.deepEqual(manifest.files, sorted);
  assert.deepEqual(treeEntries, manifest.files.map(file =>
    file.mode + ' blob ' + file.git_blob_sha1 + '\t' + file.path));

  for (const file of manifest.files) {
    const bytes = readFileSync(resolve(root, archivePath, file.path));
    assert.equal(bytes.length, file.bytes, file.path + ': byte count');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, file.path + ': SHA-256');
    const blobSha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(blobSha, file.git_blob_sha1, file.path + ': Git blob SHA-1');
  }
  assert.ok(!manifest.files.some(file => file.path.startsWith('.workspace/')));
  assert.ok(!manifest.files.some(file => file.path.startsWith('node_modules/')));
  assert.ok(!manifest.files.some(file => file.path.startsWith('verification/')));
});

test('Astra-only consumption preserves exact token arithmetic, both durations and quota windows', () => {
  assert.ok(run);
  const metrics = run.execution_metrics;
  assert.equal(metrics.status, 'owner-reported-not-independently-verified');
  assert.equal(metrics.scope, 'GPT-6.3 Astra only; no Luna tokens included.');
  assert.equal(metrics.model_id, 'gpt-6.3-astra');
  assert.equal(metrics.reasoning_effort, 'persistent');
  assert.deepEqual(metrics.tokens, {
    input_uncached: 1236479,
    cache_read: 144843264,
    cache_write: 0,
    output: 314170,
    total: 146393913
  });
  assert.equal(metrics.input_total_including_cache, 146079743);
  assert.equal(metrics.tokens.input_uncached + metrics.tokens.cache_read + metrics.tokens.cache_write,
    metrics.input_total_including_cache);
  assert.equal(metrics.tokens.input_uncached + metrics.tokens.cache_read + metrics.tokens.cache_write + metrics.tokens.output,
    metrics.tokens.total);
  assert.equal(metrics.reasoning_tokens_included_in_output, 51893);
  assert.equal(metrics.first_execution_duration_seconds, 6894.299);
  assert.equal(metrics.second_execution_duration_seconds, 3325.039);
  assert.equal(metrics.project_elapsed_seconds, 10219.338);
  assert.equal(metrics.first_execution_duration_seconds + metrics.second_execution_duration_seconds,
    metrics.project_elapsed_seconds);
  assert.equal(metrics.primary_time_metric, 'project_elapsed_seconds');
  assert.equal(metrics.active_minutes_estimate, null);
  assert.equal(metrics.quota_plan, undefined);
  assert.equal(metrics.quota_normalization, undefined);
  assert.deepEqual(metrics.quota_readings.five_hour, [
    { execution: 1, initial_percent: 64, final_percent: 100, delta_percentage_points: 36 },
    { execution: 2, initial_percent: 0, final_percent: 89, delta_percentage_points: 89 }
  ]);
  assert.deepEqual(metrics.quota_readings.weekly, [
    { execution: 1, initial_percent: 20, final_percent: 39, delta_percentage_points: 19 },
    { execution: 2, initial_percent: 39, final_percent: 53, delta_percentage_points: 14 }
  ]);

  const report = read(base + 'EXECUTION-METRICS.md');
  for (const value of ['146,393,913', '146,079,743', '144,843,264', '1,236,479', '314,170', '51,893',
    '2h 50m 19.338s', '1h 54m 54.299s', '55m 25.039s', '64% → 100%', '0% → 89%', '20% → 39%', '39% → 53%']) {
    assert.ok(report.includes(value), 'missing execution metric ' + value);
  }
});

test('both homepages list the local Astra Persistent source with the owner-provided live site', () => {
  for (const path of ['README.md', 'README-PT-BR.md', base + 'README.md', base + 'README-PT-BR.md']) {
    const row = read(path).split('\n').find(line => line.startsWith('|') &&
      line.includes('**GPT-6.3 Astra Persistent (V2)**') &&
      line.includes('runs/gpt-6.3-astra-persistent/source/'));
    assert.ok(row, path + ': outdated Astra Persistent row');
    assert.ok(row.includes('](' + run.live_url + ')'), path + ': owner-provided live URL');
    assert.match(row, /Outdated|Desatualizado/, path + ': classification');
    assert.ok(!row.includes('chatgpt.site'), path + ': custom domain is primary');
  }

  const provenance = read(base + 'RUN-PROVENANCE.md');
  assert.match(provenance, /GPT-6\.3 Astra Persistent.*0c94995ee3/);
  const sourceProvenance = read(base + run.provenance);
  assert.match(sourceProvenance, /219 files, 28,216,459 bytes/);
  const publicMetadata = [read('README.md'), read('README-PT-BR.md'), read(base + 'RUNS.json'),
    read(base + 'EXECUTION-METRICS.md'), provenance, sourceProvenance, read(base + run.manifest)].join('\n');
  assert.doesNotMatch(publicMetadata, /https:\/\/github\.com\//i);
});
