import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const base = 'benchmarks/racing/runs/sonnet-5.6-v4/';
const manifest = JSON.parse(readFileSync(base + 'SOURCE-FILES.json', 'utf8'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

test('Sonnet 5.6 Racing V4 preserves the complete run folder byte for byte', () => {
  assert.equal(git('rev-parse', 'HEAD:' + base + 'source').trim(), 'bc1dfd3f2419aec2679c74cd5ada7437bf801e8d');
  assert.equal(manifest.source_tree, 'bc1dfd3f2419aec2679c74cd5ada7437bf801e8d');
  assert.equal(manifest.file_count, 1158);
  assert.equal(manifest.total_bytes, 928558355);
  const tree = git('ls-tree', '-r', '-z', 'HEAD:' + base + 'source').split('\0').filter(Boolean);
  assert.deepEqual(tree, manifest.files.map(f => `${f.mode} blob ${f.git_blob_sha1}\t${f.path}`));
});
