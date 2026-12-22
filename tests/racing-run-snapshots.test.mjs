import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, lstatSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const racing = resolve(root, 'benchmarks/racing');
const registry = JSON.parse(readFileSync(join(racing, 'RUNS.json'), 'utf8'));
const sha256 = b => createHash('sha256').update(b).digest('hex');
const gitBlob = b => createHash('sha1').update(Buffer.from(`blob ${b.length}\0`)).update(b).digest('hex');

function walk(dir, prefix = '') {
  const out = [];
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? prefix + '/' + item.name : item.name;
    const next = join(dir, item.name);
    assert.ok(!item.isSymbolicLink(), 'unexpected archive symlink: ' + rel);
    if (item.isDirectory()) out.push(...walk(next, rel));
    else { assert.ok(item.isFile(), 'unexpected archive file type: ' + rel); out.push(rel); }
  }
  return out.sort();
}

for (const run of registry.runs.filter(run =>
  run.archival_status === 'complete-tracked-git-snapshot-and-full-history-bundle')) {
  test('byte-exact full source and Git-history archive: ' + run.model, () => {
    const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
    assert.equal(manifest.source_commit, run.source_commit);
    assert.equal(manifest.source_tree, run.source_tree);
    assert.equal(manifest.source_repository, run.source_repository);
    assert.equal(manifest.file_count, run.source_file_count);
    assert.equal(manifest.total_bytes, run.source_bytes);
    assert.equal(manifest.files.length, run.source_file_count);
    const sourceDir = resolve(racing, run.archive_path);
    const recordedPaths = new Set();
    let totalBytes = 0;
    for (const file of manifest.files) {
      const rel = file.path;
      assert.match(rel, /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w./+@() -]+$/, 'unsafe or unexpected source path');
      assert.ok(!recordedPaths.has(rel), 'duplicated source path: ' + rel);
      recordedPaths.add(rel);
      const filepath = resolve(sourceDir, ...rel.split('/'));
      assert.ok(filepath.startsWith(sourceDir + requireSeparator()), 'path escaped archive root');
      assert.ok(lstatSync(filepath).isFile(), 'not regular file: ' + rel);
      const bytes = readFileSync(filepath);
      assert.equal(bytes.length, file.bytes, rel);
      assert.equal(sha256(bytes), file.sha256, rel);
      assert.equal(gitBlob(bytes), file.git_blob_sha1, rel);
      assert.equal(file.mode, '100644', 'original file mode changed: ' + rel);
      totalBytes += bytes.length;
    }
    assert.equal(totalBytes, run.source_bytes);
    assert.deepEqual(walk(sourceDir), [...recordedPaths].sort(), 'missing or extra archive files');
    assert.equal(run.git_bundle, run.manifest.replace(/SOURCE-FILES\.json$/, manifest.repository_bundle.path));
    const bundle = readFileSync(resolve(racing, run.git_bundle));
    assert.equal(bundle.length, manifest.repository_bundle.bytes);
    assert.equal(sha256(bundle), manifest.repository_bundle.sha256);
    assert.equal(run.gameplay_verification, 'not-independently-verified');
  });
}

test('Non-frontier Gemini 3.8 Flash V3.4: all 188 upstream Git-tracked blobs archived byte-exactly', () => {
  const run = registry.runs.find(run => run.id === 'gemini-3.8-v3.4');
  assert.ok(run, 'archived Gemini V3.4 entry');
  assert.ok(registry.non_frontier_runs.includes(run.id));
  assert.ok(!registry.current_arena.includes(run.id));
  assert.equal(run.archival_status, 'complete-tracked-git-snapshot-lfs-pointer-no-history-bundle');
  const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.source_repository, run.source_repository);
  assert.equal(manifest.file_count, 188);
  assert.equal(manifest.total_bytes, 196549258);
  assert.equal(run.source_file_count, manifest.file_count);
  assert.equal(run.source_bytes, manifest.total_bytes);
  assert.equal(run.git_bundle, null);
  assert.deepEqual(manifest.lfs_pointer_paths, ['verification/volta.webm']);
  const dir = resolve(racing, run.archive_path);
  let bytesTotal = 0;
  const paths = new Set();
  for (const entry of manifest.files) {
    assert.match(entry.path, /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w./+@() -]+$/, entry.path);
    assert.equal(entry.mode, '100644', entry.path);
    assert.ok(!paths.has(entry.path), 'duplicate ' + entry.path);
    paths.add(entry.path);
    const filePath = resolve(dir, ...entry.path.split('/'));
    assert.ok(filePath.startsWith(dir + requireSeparator()));
    assert.ok(lstatSync(filePath).isFile());
    const contents = readFileSync(filePath);
    assert.equal(contents.length, entry.bytes, entry.path);
    assert.equal(sha256(contents), entry.sha256, entry.path);
    assert.equal(gitBlob(contents), entry.git_blob_sha1, entry.path);
    bytesTotal += contents.length;
  }
  assert.equal(paths.size, 188);
  assert.equal(bytesTotal, 196549258);
  const extra = walk(dir).filter(name => !paths.has(name));
  assert.deepEqual(extra, ['verification/.gitattributes'], 'only archive transport override allowed');
  const pointer = readFileSync(resolve(dir, 'verification/volta.webm'), 'utf8');
  assert.match(pointer, /^version https:\/\/git-lfs.github.com\/spec\/v1\n/);
  assert.match(pointer, /size 276400779/);
  assert.match(readFileSync(resolve(dir, 'verification/.gitattributes'), 'utf8'), /volta\.webm -filter/);
});

function requireSeparator() { return process.platform === 'win32' ? '\\' : '/'; }

// This run is a separate V3.4 snapshot; never overwrite the historical GPT-6.1 Sol V2.6 archive.
test('GPT-6.1 Sol V3.4: all 104 upstream Git-tracked blobs archived byte-exactly', () => {
  const run = registry.runs.find(run => run.id === 'gpt-6.1-sol-v3.4');
  assert.ok(run && registry.superseded_runs.includes(run.id) && !registry.current_arena.includes(run.id));
  assert.equal(run.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  assert.equal(run.git_bundle, null);
  assert.equal(run.source_commit, '1ab34b18cbe30145a161b78674ce1b682a9750d0');
  const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.source_repository, run.source_repository);
  assert.equal(manifest.file_count, 104);
  assert.equal(manifest.total_bytes, 142958723);
  assert.equal(run.source_file_count, manifest.file_count);
  assert.equal(run.source_bytes, manifest.total_bytes);
  assert.deepEqual(manifest.lfs_pointer_paths, []);
  const sourceDir = resolve(racing, run.archive_path);
  const paths = new Set();
  let totalBytes = 0;
  for (const entry of manifest.files) {
    assert.match(entry.path, /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w./+@() -]+$/, entry.path);
    assert.equal(entry.mode, '100644', entry.path);
    assert.ok(!paths.has(entry.path), 'duplicate ' + entry.path);
    paths.add(entry.path);
    const filePath = resolve(sourceDir, ...entry.path.split('/'));
    assert.ok(filePath.startsWith(sourceDir + requireSeparator()), entry.path);
    assert.ok(lstatSync(filePath).isFile(), entry.path);
    const bytes = readFileSync(filePath);
    assert.equal(bytes.length, entry.bytes, entry.path);
    assert.equal(sha256(bytes), entry.sha256, entry.path);
    assert.equal(gitBlob(bytes), entry.git_blob_sha1, entry.path);
    totalBytes += bytes.length;
  }
  assert.equal(paths.size, 104);
  assert.equal(totalBytes, 142958723);
  assert.deepEqual(walk(sourceDir), [...paths].sort());
});

test('GPT-6 Astra V3.4: all 1,183 upstream Git blobs archived with byte-exact provenance', () => {
  const run = registry.runs.find(run => run.id === 'gpt-6-astra-v3.4');
  assert.ok(run && registry.superseded_runs.includes(run.id) && !registry.current_arena.includes(run.id));
  assert.equal(run.source_commit, 'daf0099699a0e8201b8bc4f1dca6909f92700b3b');
  assert.equal(run.source_tree, 'b115486c104e25041bf2116865de91b6c4a31132');
  assert.equal(run.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  assert.equal(run.git_bundle, null);
  const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.source_repository, run.source_repository);
  assert.equal(manifest.file_count, 1183);
  assert.equal(manifest.total_bytes, 432577165);
  assert.equal(run.source_file_count, manifest.file_count);
  assert.equal(run.source_bytes, manifest.total_bytes);
  assert.deepEqual(manifest.lfs_pointer_paths, []);
  const sourceDir = resolve(racing, run.archive_path);
  let totalBytes = 0;
  const paths = new Set();
  for (const entry of manifest.files) {
    assert.match(entry.path, /^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w./+@() -]+$/, entry.path);
    assert.ok(['100644', '100755'].includes(entry.mode), entry.path);
    assert.ok(!paths.has(entry.path), 'duplicate path: ' + entry.path);
    paths.add(entry.path);
    const filePath = resolve(sourceDir, ...entry.path.split('/'));
    assert.ok(filePath.startsWith(sourceDir + requireSeparator()), entry.path);
    assert.ok(lstatSync(filePath).isFile(), entry.path);
    const bytes = readFileSync(filePath);
    assert.equal(bytes.length, entry.bytes, entry.path);
    assert.equal(sha256(bytes), entry.sha256, entry.path);
    assert.equal(gitBlob(bytes), entry.git_blob_sha1, entry.path);
    totalBytes += bytes.length;
  }
  assert.equal(paths.size, 1183);
  assert.equal(totalBytes, 432577165);
  assert.deepEqual(walk(sourceDir), [...paths].sort());
  const report = readFileSync(resolve(sourceDir, 'verification/REPORT.md'), 'utf8');
  assert.match(report, /Resultado integral do benchmark: FAIL/);
  assert.match(report, /33\/34/);
});

test('Opus 5.5 V3.4: all 2,100 upstream Git blobs archived byte-exactly with owner-provided site', () => {
  const run = registry.runs.find(run => run.id === 'opus-5.5-v3.4');
  assert.ok(run && registry.superseded_runs.includes(run.id) && !registry.current_arena.includes(run.id));
  assert.equal(run.model, 'Opus 5.5');
  assert.equal(run.live_url, 'https://racing-opus-5.5.biel.dev.br/');
  assert.equal(run.site_url, run.live_url);
  assert.match(run.site_status, /owner-provided-url-http-404-on-2026-11-05/);
  assert.equal(run.source_commit, 'e75f298d49bb1324aec329690dc56f53ed0ee643');
  assert.equal(run.source_tree, 'ca06e6d07ea2e567597ead65726e1d6fe777630f');
  assert.equal(run.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  assert.equal(run.git_bundle, null);
  const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.source_repository, 'https://github.com/bielxdh3/opus55');
  assert.equal(manifest.file_count, 2100);
  assert.equal(manifest.total_bytes, 285683675);
  assert.equal(manifest.file_count, run.source_file_count);
  assert.equal(manifest.total_bytes, run.source_bytes);
  assert.deepEqual(manifest.lfs_pointer_paths, []);
  assert.equal(manifest.repository_bundle, null);
  const sourceDir = resolve(racing, run.archive_path);
  const paths = new Set();
  let totalBytes = 0;
  for (const entry of manifest.files) {
    assert.ok(!entry.path.startsWith('/') && !entry.path.includes('\\') &&
      entry.path.split('/').every(part => part !== '' && part !== '.' && part !== '..'),
      'unsafe source path: ' + entry.path);
    assert.ok(!paths.has(entry.path), 'duplicate source path: ' + entry.path);
    paths.add(entry.path);
    assert.ok(['100644', '100755'].includes(entry.mode), entry.path);
    const filePath = resolve(sourceDir, ...entry.path.split('/'));
    assert.ok(filePath.startsWith(sourceDir + requireSeparator()), entry.path);
    assert.ok(lstatSync(filePath).isFile(), entry.path);
    const bytes = readFileSync(filePath);
    assert.equal(bytes.length, entry.bytes, entry.path);
    assert.equal(sha256(bytes), entry.sha256, entry.path);
    assert.equal(gitBlob(bytes), entry.git_blob_sha1, entry.path);
    totalBytes += bytes.length;
  }
  assert.equal(paths.size, 2100);
  assert.equal(totalBytes, 285683675);
  assert.deepEqual(walk(sourceDir), [...paths].sort());
  const report = readFileSync(resolve(sourceDir, 'verification/REPORT.md'), 'utf8');
  assert.match(report, /Nenhum teste automatizado falhou nesta execução/);
  assert.match(report, /134\.9/);
  assert.match(report, /não medida/);
});

test('Gemini 4 Argon V3.4: 450 exact source blobs archived locally without original repository link', () => {
  const run = registry.runs.find(x => x.id === 'gemini-4-argon-v3.4');
  assert.ok(run && registry.superseded_runs.includes(run.id) && !registry.current_arena.includes(run.id));
  assert.equal(run.source_commit, '88632a836928ac314ab0e26b492d5360382b980f');
  assert.equal(run.source_tree, '22f7d5a2fae93ea3e92d67a37a4ea23d0bb6e5d8');
  assert.equal(run.source_repository, null);
  assert.equal(run.source_file_count, 450);
  assert.equal(run.source_bytes, 382941704);
  assert.equal(run.git_bundle, null);
  assert.equal(run.live_url, 'https://racing-gemini-4-argon.biel.dev.br/');
  const manifest = JSON.parse(readFileSync(resolve(racing, run.manifest), 'utf8'));
  assert.equal(manifest.source_commit, run.source_commit);
  assert.equal(manifest.source_tree, run.source_tree);
  assert.equal(manifest.source_repository, null);
  assert.equal(manifest.file_count, 450);
  assert.equal(manifest.total_bytes, 382941704);
  assert.equal(manifest.files.length, 450);
  assert.deepEqual(manifest.lfs_pointer_paths, []);
  assert.equal(manifest.repository_bundle, null);
  const dir = resolve(racing, run.archive_path);
  const paths = new Set();
  let total = 0;
  for (const entry of manifest.files) {
    assert.ok(!entry.path.startsWith('/') && !entry.path.includes('\\') &&
      entry.path.split('/').every(part => part !== '' && part !== '.' && part !== '..'),
      'unsafe source path: ' + entry.path);
    assert.ok(!paths.has(entry.path), 'duplicate source path: ' + entry.path);
    paths.add(entry.path);
    assert.ok(['100644', '100755'].includes(entry.mode), entry.path);
    const p = resolve(dir, ...entry.path.split('/'));
    assert.ok(p.startsWith(dir + requireSeparator()), entry.path);
    assert.ok(lstatSync(p).isFile(), entry.path);
    const data = readFileSync(p);
    assert.equal(data.length, entry.bytes, entry.path);
    assert.equal(sha256(data), entry.sha256, entry.path);
    assert.equal(gitBlob(data), entry.git_blob_sha1, entry.path);
    total += data.length;
  }
  assert.equal(total, 382941704);
  assert.deepEqual(walk(dir), [...paths].sort());
  const provenance = readFileSync(resolve(racing, run.provenance), 'utf8');
  assert.ok(!provenance.includes('github.com/bielxdh3/4argon'));
  assert.ok(provenance.includes('[Gemini 4 Argon source](./source/)'));
});
