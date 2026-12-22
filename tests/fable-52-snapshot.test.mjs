import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const base = 'benchmarks/racing/';
const registry = JSON.parse(readFileSync(resolve(root, base + 'RUNS.json'), 'utf8'));
const v4 = registry.runs.find(run => run.id === 'fable-5.2-v4');
const v341 = registry.runs.find(run => run.id === 'fable-5.2-v3.4.1');
const manifest = JSON.parse(readFileSync(resolve(root, base + v4.manifest), 'utf8'));
const gitBlob = bytes => createHash('sha1').update(Buffer.from('blob ' + bytes.length + '\0')).update(bytes).digest('hex');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function walk(dir, prefix = '') {
  const result = [];
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + item.name : item.name;
    const path = join(dir, item.name);
    assert.ok(!item.isSymbolicLink(), 'archive symlink: ' + rel);
    if (item.isDirectory()) result.push(...walk(path, rel));
    else {
      assert.ok(item.isFile(), 'unexpected file type: ' + rel);
      result.push(rel);
    }
  }
  return result.sort();
}

test('Fable 5.2 V4.0 is current and V3.4.1 remains archived as superseded', () => {
  assert.ok(v4, 'V4.0 registry entry exists');
  assert.ok(v341, 'V3.4.1 registry entry remains');
  assert.deepEqual(registry.current_arena, [
    'opus-5.6-v4', 'sonnet-5.6-v4', 'fable-5.2-v4',
    'gpt-6.2-sol-v3.5',
    'gemini-4-neon-v3.5', 'kimi-k3.1-pro-v4', 'gpt-6.3-astra-persistent-v4', 'gpt-6.3-astra-max-v4'
  ]);
  assert.deepEqual(registry.superseded_runs, ['opus-5.5-v3.4', 'fable-5.2-v3.4.1', 'gpt-astra-6.2-v3.4.1', 'gpt-6-astra-v3.4', 'gpt-6.1-sol-v3.4', 'gemini-4-argon-v3.4', 'gemini-4-hydrogen-v3.4']);
  assert.ok(!registry.current_arena.includes(v341.id));
  assert.equal(v4.display_label, 'Fable 5.2');
  assert.equal(v4.source_repository, null);
  assert.equal(v4.source_branch, 'main');
  assert.equal(v4.source_commit, '1db47a636648411a0bc7d4f540bb4a7ff1c7a9c2');
  assert.equal(v4.source_tree, '662105ef13b8471d2b768b2899a46031f7a3a531');
  assert.equal(v4.prompt, 'prompts/racing-v4/racing-v4.md');
  assert.equal(v4.live_url, 'https://racing-fable-5.2-v4.biel.dev.br/');
  assert.equal(v4.site_url, v4.live_url);
  assert.equal(v4.site_status, 'owner-provided-url-reachability-not-independently-verified');
  assert.equal(v4.archive_path, 'runs/fable-5.2-v4/source');
  assert.equal(v4.source_file_count, 604);
  assert.equal(v4.source_bytes, 409522860);
  assert.equal(v4.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  assert.equal(v4.git_bundle, null);
  assert.equal(v4.gameplay_verification, 'not-independently-verified');
  assert.equal(v4.reported_verification.checks_passed, 77);
  assert.equal(v4.reported_verification.checks_total, 77);
  assert.equal(v4.reported_verification.independent_reproduction, false);
  assert.equal(v341.display_label, 'Fable 5.2 (V3.4.1)');
  assert.equal(v341.display_status, 'superseded-archived-source-site-owner-provided');
  assert.equal(v341.source_commit, '6de1bddaae4b66868e0004098a5bce4132a6ee14');
  assert.equal(v341.source_tree, 'fb67cb8a19667dd68abdae4cb800b6f8a66b7ab4');
  assert.equal(v341.source_file_count, 487);
  const oldManifest = JSON.parse(readFileSync(resolve(root, base + v341.manifest), 'utf8'));
  assert.equal(oldManifest.file_count, 487);
  assert.equal(oldManifest.source_tree, v341.source_tree);
  assert.equal(v341.archive_path, 'runs/fable-5.2-v3.4.1/source');
  assert.match(execFileSync('git', ['-C', root, 'ls-tree', 'HEAD', base + v341.archive_path], { encoding: 'utf8' }), /^040000 tree /, 'V3.4.1 source tree remains in Git');
  assert.ok(readFileSync(resolve(root, base + v341.provenance), 'utf8').includes('superseded by Fable 5.2 (V4.0)'));
});

test('V4.0 source archive matches the complete manifest inventory and byte sizes', () => {
  assert.ok(v4, 'V4.0 registry entry exists');
  const sourceDir = resolve(root, base + v4.archive_path);
  assert.equal(manifest.format, 'git-blob-byte-exact-v1');
  assert.equal(manifest.model, 'Fable 5.2 (V4.0)');
  assert.equal(manifest.source_repository, null);
  assert.equal(manifest.source_commit, v4.source_commit);
  assert.equal(manifest.source_tree, v4.source_tree);
  assert.equal(manifest.snapshot_root, 'source/');
  assert.equal(manifest.file_count, 604);
  assert.equal(manifest.files.length, 604);
  assert.equal(manifest.total_bytes, 409522860);
  assert.equal(manifest.repository_bundle, null);
  assert.deepEqual(manifest.lfs_pointer_paths, []);
  const recorded = manifest.files.map(file => file.path).sort();
  assert.deepEqual(walk(sourceDir), recorded, 'snapshot has no missing or extra files');
  let totalBytes = 0;
  for (const file of manifest.files) {
    assert.equal(file.mode, '100644', file.path);
    assert.ok(file.path && !file.path.startsWith('/') && !file.path.includes('\\') &&
      file.path.split('/').every(part => part && part !== '.' && part !== '..'), 'unsafe path: ' + file.path);
    const bytes = readFileSync(resolve(sourceDir, ...file.path.split('/')));
    assert.equal(bytes.length, file.bytes, file.path);
    assert.equal(sha256(bytes), file.sha256, file.path);
    assert.equal(gitBlob(bytes), file.git_blob_sha1, file.path);
    totalBytes += bytes.length;
  }
  assert.equal(totalBytes, manifest.total_bytes);
});

test('catalog, READMEs and SVG promote V4.0 and keep V3.4.1 only as superseded', () => {
  const svg = readFileSync(resolve(root, 'assets/frontier-models-hero-v7.svg'), 'utf8');
  assert.ok(svg.includes('data-model="fable-5.2-v4"'));
  assert.ok(!svg.includes('data-model="fable-5.2-v3.4.1"'));
  assert.ok(svg.includes('>Fable 5.2</text>'));
  for (const file of ['README.md', 'README-PT-BR.md', base + 'README.md', base + 'README-PT-BR.md']) {
    const content = readFileSync(resolve(root, file), 'utf8').replace(/\r\n/g, '\n');
    const currentHeading = file.endsWith('README-PT-BR.md') ? '| Modelo atual |' : '| Current model |';
    const start = content.indexOf(currentHeading);
    assert.ok(start >= 0, file + ': current table exists');
    const end = content.indexOf('\n\n', start);
    const current = content.slice(start, end);
    const currentSource = file.startsWith('benchmarks/racing/') ? './runs/fable-5.2-v4/source/' : './benchmarks/racing/runs/fable-5.2-v4/source/';
    const oldSource = file.startsWith('benchmarks/racing/') ? './runs/fable-5.2-v3.4.1/source/' : './benchmarks/racing/runs/fable-5.2-v3.4.1/source/';
    assert.ok(current.includes('[Fable 5.2](' + currentSource + ')'), file + ': V4.0 current link');
    assert.ok(!current.includes('Fable 5.2 (V3.4.1)'), file + ': old version not current');
    const supersededHeading = file.endsWith('README-PT-BR.md') ? '## Racing desatualizado / arquivado' : '## Outdated / Archived Racing';
    const supersededStart = content.indexOf(supersededHeading);
    assert.ok(supersededStart > end, file + ': superseded section follows current table');
    const superseded = content.slice(supersededStart).split('\n\n## ')[0];
    assert.ok(superseded.includes('[Fable 5.2 (V3.4.1)](' + oldSource + ')'), file + ': old local archive link');
    assert.doesNotMatch(content, /https:\/\/github\.com\/bielxdh3\/(?:5\.2-fable-4|crAUdete)/i, file + ': source repo is not linked');
  }
  const metrics = readFileSync(resolve(root, base + 'SOURCE-METRICS.md'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(metrics.includes('| Fable 5.2 (V4.0) | **3,699** | **80,506** | 604 |'));
  assert.ok(metrics.includes('| Fable 5.2 (V4.0) | **3.699** | **80.506** | 604 |'));
  const prompt = resolve(root, base + v4.prompt);
  assert.ok(readFileSync(prompt, 'utf8').length > 0);
  const refs = resolve(root, base + 'prompts/racing-v4/refs');
  assert.equal(readdirSync(refs).filter(name => name.endsWith('.jpg')).length, 14);
  const sourceInputs = new Map(manifest.files.filter(file => file.path.startsWith('_brief/racing-v4/'))
    .map(file => [file.path.slice('_brief/racing-v4/'.length), file.git_blob_sha1]));
  assert.equal(sourceInputs.size, 15);
  const promptBytes = Buffer.from(readFileSync(prompt, 'utf8').replace(/\r\n/g, '\n'), 'utf8');
  assert.equal(gitBlob(promptBytes), sourceInputs.get('racing-v4.md'), 'prompt matches the source Git blob');
  for (const name of readdirSync(refs).filter(name => name.endsWith('.jpg'))) {
    assert.equal(gitBlob(readFileSync(resolve(refs, name))), sourceInputs.get('refs/' + name), name + ' matches the source Git blob');
  }
  for (const file of [
    base + 'RUNS.json',
    base + 'RUN-PROVENANCE.md',
    base + v4.manifest,
    base + v4.provenance
  ]) {
    const content = readFileSync(resolve(root, file), 'utf8');
    assert.doesNotMatch(content, /https:\/\/github\.com\/bielxdh3\/(?:5\.2-fable-4|crAUdete)/i, file + ': source repo is not linked');
  }
});
