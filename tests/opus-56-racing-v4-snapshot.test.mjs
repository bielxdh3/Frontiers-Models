import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const base = 'benchmarks/racing/runs/opus-5.6-v4/';
const manifest = JSON.parse(readFileSync(base + 'SOURCE-FILES.json', 'utf8'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

test('Opus 5.6 Racing V4 preserves the run folder byte for byte', () => {
  assert.equal(git('rev-parse', 'HEAD:' + base + 'source').trim(), 'f13e212dba9a24bf6ce02327a211bc45f8632787');
  assert.equal(manifest.source_tree, 'f13e212dba9a24bf6ce02327a211bc45f8632787');
  assert.equal(manifest.file_count, 828);
  assert.equal(manifest.total_bytes, 795186701);
  const tree = git('ls-tree', '-r', '-z', 'HEAD:' + base + 'source').split('\0').filter(Boolean);
  assert.deepEqual(tree, manifest.files.map(f => `${f.mode} blob ${f.git_blob_sha1}\t${f.path}`));
});
