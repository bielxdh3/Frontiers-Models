import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = path => readFileSync(resolve(root, path), 'utf8');
const registry = JSON.parse(read('benchmarks/solar-system/RUNS.json'));

test('Orbitarium-bench is the canonical public benchmark name', () => {
  assert.equal(registry.benchmark, 'orbitarium-bench');
  for (const path of ['README.md', 'README-PT-BR.md']) {
    assert.match(read(path), /^## Benchmark 001 — Orbitarium-bench$/m);
    assert.match(read(path), /Orbitarium-bench/);
  }
  for (const path of ['benchmarks/solar-system/README.md', 'benchmarks/solar-system/README-PT-BR.md']) {
    assert.match(read(path), /^# Orbitarium-bench$/m);
  }
  const hero = read('assets/frontier-models-hero-v7.svg');
  assert.match(hero, /Racing-bench/);
  assert.match(hero, /Orbitarium-bench/);
  assert.ok(hero.indexOf('Racing-bench') < hero.indexOf('Orbitarium-bench'));
  assert.doesNotMatch(hero, /BENCHMARK ARCHIVE · ORBITARIUM-BENCH/);
});

test('legacy archive paths and exact prompt integrity remain unchanged', () => {
  const promptPath = 'benchmarks/solar-system/prompts/frontier-v2.md';
  assert.ok(existsSync(resolve(root, promptPath)));
  assert.ok(existsSync(resolve(root, 'benchmarks/solar-system/runs')) ||
    /^040000 tree /m.test(execFileSync('git', ['-C', root, 'ls-tree', 'HEAD', 'benchmarks/solar-system/runs'], { encoding: 'utf8' })),
    'Orbitarium archived source tree exists in the tracked Git snapshot');
  const digest = createHash('sha256').update(read(promptPath).replace(/\r\n/g, '\n')).digest('hex');
  assert.equal(digest, registry.prompts['frontier-v2'].sha256);
});

test('Racing current section excludes Gemini 3.8 while its archive remains discoverable', () => {
  for (const path of ['README.md', 'README-PT-BR.md']) {
    const s = read(path);
    const first = s.indexOf('### Racing-bench V4.0');
    const second = s.indexOf('### Orbitarium-bench — ');
    assert.ok(first >= 0 && first < second);
    const section = s.slice(first, second);
    assert.match(section, /racing-v3\.4\.md/);
    assert.doesNotMatch(section, /gemini-3\.8-v3\.4/);
    assert.doesNotMatch(section, /https:\/\/racing-gemini-3\.8-flash\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /gemini-3\.8-v3\.4\/source\//);
    assert.doesNotMatch(section, /https:\/\/racing-gpt-6-astra\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /https:\/\/racing-gpt-6\.1-sol\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /gpt-6-astra-v3\.4\/source\//);
    assert.doesNotMatch(section, /opus-5\.5-v3\.4\/source\//);
    assert.match(section, /opus-5\.6-v4\/source\//);
    assert.match(section, /sonnet-5\.6-v4\/source\//);
    assert.doesNotMatch(section, /https:\/\/racing-opus-5\.5\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /https:\/\/racing-gemini-4-argon\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /gemini-4-argon-v3\.4\/source\//);
    assert.match(section, /fable-5\.2-v4\/source\//);
    assert.doesNotMatch(section, /fable-5\.2-v3\.4\.1\/source\//);
    assert.doesNotMatch(section, /racing-sonnet-5\.5\.biel\.dev\.br\//);
    assert.doesNotMatch(section, /HTTP 404|Source — archived here|Código — arquivado aqui|Source — gemini-3\.8/);
    assert.doesNotMatch(section, /33\/34/, 'QA annotations belong in run reports, not README');
    assert.doesNotMatch(section, /https:\/\/racing-gemini-3\.8-flash-old\.biel/);
    for (const name of ['GPT-6.2 Sol', 'Opus 5.6', 'Sonnet 5.6', 'Fable 5.2']) assert.ok(section.includes(name));
    assert.ok(s.indexOf('## Benchmark 002 — Racing-bench') < s.indexOf('## Benchmark 001 — Orbitarium-bench'));
  }
});

test('all current Orbitarium references remain displayed; Astra Persistent has a local source and its owner-provided site', () => {
  for (const path of ['README.md', 'README-PT-BR.md']) {
    const s = read(path);
    const a = s.indexOf('### Orbitarium-bench — ');
    const b = s.indexOf(path === 'README.md' ? '## How it fits together' : '## Como se organiza', a);
    const section = s.slice(a, b);
    for (const id of registry.current_arena) {
      const run = registry.runs.find(r => r.id === id);
      if (run.live_url === null) assert.ok(section.includes('**'+(run.display_label ?? run.model)+'** | — |'), id);
      else assert.ok(section.includes('](' + run.live_url + ')'), id);
    }
    assert.match(section, /\*\*GPT-6\.3 Astra Persistent \(V3\)\*\* \| [^\n]*95[.,]53/);
    assert.match(section, /GPT-6\.3 Astra Persistent \(V3\)[^\n]*2h 02/);
  }
});
