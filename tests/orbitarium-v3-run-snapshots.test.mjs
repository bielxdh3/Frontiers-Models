import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26 });

for (const [id, tree, count, bytes] of [
  ['sonnet-5.6', '2ed57ff81f98d3d793ee4ff31e647a6e17669bab', 343, 541420870],
  ['opus-5.6', '302bef8b978701da137d25cf4a60bb9a9dd4a3f8', 217, 355448208],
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
