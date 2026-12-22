import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const bench = 'benchmarks/solar-system/';
const pack = bench + 'prompts/orbitarium-v3/';
const read = path => readFileSync(resolve(root, path), 'utf8');
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
const registry = JSON.parse(read(bench + 'RUNS.json'));
const entry = registry.prompts['orbitarium-v3'];
const prompt = readFileSync(resolve(root, pack + 'orbitarium-v3.md'));
const tracked = git('ls-files', pack + 'refs').split('\n').map(path => path.slice((pack + 'refs/').length));
const images = tracked.filter(path => path !== 'CREDITS.md').sort();

test('Orbitarium V3 prompt is byte-exact and matches its registry entry', () => {
  assert.equal(prompt.length, 47821);
  assert.equal(createHash('sha256').update(prompt).digest('hex'),
    '4a204719e1b9ea4c6b621a0ea62fabe08d0c1a60c368fd3ee6b972eebe63bb81');
  assert.equal(entry.path, 'prompts/orbitarium-v3/orbitarium-v3.md');
  assert.equal(entry.sha256, createHash('sha256').update(prompt).digest('hex'));
  assert.equal(entry.bytes, prompt.length);
  assert.equal(entry.lines, prompt.toString('utf8').split('\n').length - 1);
  assert.match(git('check-attr', 'text', '--', pack + 'orbitarium-v3.md'), /: unset$/,
    'line endings must never be converted');
});

test('Orbitarium V3 reference images are pinned, described and credited', () => {
  assert.equal(git('rev-parse', 'HEAD:' + pack + 'refs'), '1017ac74ff3bff1ee91b3b9d9e369fba1826e5b2');
  assert.equal(images.length, 42);
  assert.equal(entry.reference_images, images.length);
  const rows = text => [...text.matchAll(/^\| `((?:inspiration|open|ui)\/[^`]+)` \|/gm)].map(m => m[1]).sort();
  assert.deepEqual(rows(prompt.toString('utf8')), images, 'every image is explained in the prompt');
  assert.deepEqual(rows(read(pack + 'refs/CREDITS.md')), images, 'every image has a credit');
});

test('Orbitarium V3 is discoverable without changing earlier prompt associations', () => {
  for (const [path, prefix] of [
    ['README.md', './' + bench], ['README-PT-BR.md', './' + bench],
    [bench + 'README.md', './'], [bench + 'README-PT-BR.md', './'],
  ]) {
    const text = read(path);
    assert.ok(text.includes(`](${prefix}prompts/orbitarium-v3/orbitarium-v3.md)`), path + ': prompt link');
    assert.ok(text.includes(`](${prefix}prompts/orbitarium-v3/refs/)`), path + ': references link');
    assert.ok(text.includes(`](${prefix}prompts/frontier-v2.md)`), path + ': Frontier V2 link');
  }
  assert.ok(read(bench + 'prompts/README.md').includes(entry.sha256));
  assert.equal(registry.prompts['frontier-v2'].sha256,
    '7c2833a0486938c38671139807bd4a8c16371c3740175376ad02a6c0c3c06d65');
  for (const id of ['gpt-5.6-sun-max-frontier-v2', 'gpt-6-astra-max-frontier-v2', 'grok-4.6-frontier-v2', 'fable-5.1-frontier-v2']) {
    assert.equal(registry.runs.find(run => run.id === id).prompt, 'prompts/frontier-v2.md', id);
  }
});

test('Orbitarium V3 operational addendum is pinned and differs from Racing only by name', () => {
  const text = read(bench + 'EXECUTION-ADDENDUM.md').replace(/\r\n/g, '\n');
  assert.equal(entry.required_attachment, 'EXECUTION-ADDENDUM.md');
  assert.equal(Buffer.byteLength(text), entry.attachment_bytes);
  assert.equal(createHash('sha256').update(text).digest('hex'), entry.attachment_sha256);
  assert.equal(text.replace('Orbitarium-bench', 'Racing-bench'),
    read('benchmarks/racing/EXECUTION-ADDENDUM.md').replace(/\r\n/g, '\n'));
  assert.equal(registry.prompts['frontier-v2'].required_attachment, undefined);
});
