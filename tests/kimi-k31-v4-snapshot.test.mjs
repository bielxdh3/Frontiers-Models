import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const base = 'benchmarks/racing/';
const registry = JSON.parse(readFileSync(base + 'RUNS.json', 'utf8'));
const run = registry.runs.find(r => r.id === 'kimi-k3.1-pro-v4');
const manifest = JSON.parse(readFileSync(base + run.manifest, 'utf8'));
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();

test('Kimi K3.1 Pro V4 is the archived open-weight leader of Racing with exact archived tree', () => {
  assert.ok(!registry.current_arena.includes(run.id));
  assert.deepEqual(registry.open_weight_leader_runs, [run.id]);
  assert.ok(!registry.non_frontier_runs.includes(run.id));
  assert.equal(run.role, 'open-weight-leader-run');
  assert.equal(registry.current_prompt, 'racing-v4');
  assert.equal(run.model, 'Kimi K3.1 Pro');
  assert.equal(run.display_label, 'Kimi K3.1 Pro');
  assert.equal(run.source_repository, null);
  assert.equal(run.source_commit, '9bf6c93c9ad6bd1b3819dc408ffcba5b43674561');
  assert.equal(run.source_tree, '0d707e213d401f307f3c1bae15bd68a61ed1e123');
  assert.equal(git('rev-parse', 'HEAD:' + base + run.archive_path), run.source_tree);
  assert.equal(run.source_file_count, 502);
  assert.equal(run.source_bytes, 326703131);
  assert.equal(manifest.files.length, 502);
  assert.equal(manifest.files.reduce((n, f) => n + f.bytes, 0), 326703131);
  assert.deepEqual(manifest.lfs_pointer_paths, ['verification/audio-volta.wav']);
});

test('Racing V4 prompt and 14 references are pinned', () => {
  const p = registry.prompts['racing-v4'];
  const raw = readFileSync(base + p.path);
  const canonical = Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
  assert.equal(canonical.length, 45194);
  assert.equal(createHash('sha256').update(canonical).digest('hex'), 'f4385b4bd8d7ed53f218afcc7f8fd6164dd710827219e6d94962b907b7ca9c8c');
  assert.equal(p.reference_images, 14);
  assert.equal(git('ls-tree','-r','HEAD',base + p.reference_directory).split('\n').filter(Boolean).length,14);
});

test('showcase links the archived Kimi source and owner-provided live site', () => {
  assert.equal(run.live_url, 'https://racing-kimi-k3.1-pro.biel.dev.br/');
  assert.equal(run.site_url, run.live_url);
  assert.equal(run.site_status, 'owner-provided-url');
  assert.doesNotMatch(readFileSync(base + run.provenance, 'utf8'), /HTTP 404|propagation/i);
  assert.equal(run.execution_integrity, 'owner-reported-compromised');
  for (const p of ['README.md','README-PT-BR.md',base+'README.md',base+'README-PT-BR.md']) {
    const s = readFileSync(p,'utf8');
    const row = s.split('\n').find(l => l.startsWith('|') && l.includes('**Kimi K3.1 Pro**'));
    assert.ok(row, p);
    assert.match(row, /kimi-k3\.1-pro-v4\/source\//);
    assert.ok(row.includes('](' + run.live_url + ')'), p);
    assert.match(row, / \| (?:Open-weight leader|Líder de pesos abertos) \| /, p);
    assert.doesNotMatch(row, /github\.com\/bielxdh3\/Kimi-K3\.1-Pro-racing-v4/i);
  }
});
