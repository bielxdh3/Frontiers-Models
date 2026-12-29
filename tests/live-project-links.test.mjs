import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = path => readFileSync(resolve(root, path), 'utf8');
const orbitarium = JSON.parse(read('benchmarks/solar-system/RUNS.json')).runs;
const racing = JSON.parse(read('benchmarks/racing/RUNS.json'));

const orbitariumSites = new Map([
  ['gpt-5.6-sun-max-frontier-v2', 'https://orbitarium-gpt-5.6-sol-v2.biel.dev.br'],
  ['gpt-6-astra-max-frontier-v2', 'https://orbitarium-gpt-6-astra.biel.dev.br'],
  ['gpt-6.1-sol-source', 'https://orbitarium-gpt-6.1-sol.biel.dev.br'],
  ['grok-4.7-v3-source', 'https://orbitarium-grok-4.7.biel.dev.br'],
  ['gemini-4-argon-source', 'https://orbitarium-gemini-4-argon.biel.dev.br'],
  ['fable-5.2-source', 'https://orbitarium-fable-5.2.biel.dev.br/'],
  ['opus-5.6-source', 'https://orbitarium-opus-5.6.biel.dev.br/'],
  ['sonnet-5.6-source', 'https://orbitarium-sonnet-5.6.biel.dev.br/'],
  ['gpt-6.3-astra-max-v3-source', 'https://orbitarium-gpt-astra-6.3-v3.biel.dev.br/'],
  ['gpt-6.3-astra-max-source', 'https://orbitarium-gpt-6.3-astra-max.biel.dev.br/'],
  ['gpt-6.3-astra-persistent-v3-source', 'https://orbitarium-astra-6.3-persistent.biel.dev.br/'],
  ['gpt-6.3-astra-persistent-source', 'https://orbitarium-gpt-6.3-astra-persistent.biel.dev.br/']
]);

test('all twelve indexed Orbitarium sites retain their owner-provided links', () => {
  for (const [id, url] of orbitariumSites) {
    const run = orbitarium.find(run => run.id === id);
    assert.equal(run?.live_url, url, id);
    if (['fable-5.2-source', 'gpt-6.3-astra-max-source', 'gpt-6.3-astra-persistent-source'].includes(id)) {
      assert.equal(run?.site_status, 'owner-provided-url-reachability-not-independently-verified', id);
    }
  }
  for (const id of ['gpt-5.6-sun-max-original', 'gpt-5.6-luna-max-orbitario', 'gemini-3.8-flash-high-frontier-v2']) {
    const run = orbitarium.find(x => x.id === id);
    assert.equal(run?.live_url, null, id);
    assert.equal(run?.site_status, 'owner-reported-deleted-2026-11-16', id);
  }
});

test('the deleted Grok 4.7 V2 site is no longer linked', () => {
  const run = orbitarium.find(x => x.id === 'grok-4.7-solar-source');
  assert.equal(run?.live_url, null);
  assert.equal(run?.site_status, 'owner-reported-deleted-2026-12-26');
});

test('new Racing V4 sites are registered and linked from all four homepages', () => {
  const sites = new Map([
    ['opus-5.6-v4', 'https://racing-opus-5.6.biel.dev.br/'],
    ['sonnet-5.6-v4', 'https://racing-sonnet-5.6.biel.dev.br/'],
    ['fable-5.2-v4', 'https://racing-fable-5.2-v4.biel.dev.br/'],
    ['gpt-6.3-astra-persistent-v4', 'https://racing-gpt-6.3-astra-persistent.biel.dev.br/'],
    ['gpt-6.3-astra-max-v4', 'https://racing-gpt-6.3-astra-max.biel.dev.br/']
  ]);
  for (const [id, url] of sites) {
    const run = racing.runs.find(run => run.id === id);
    assert.equal(run?.live_url, url, id);
    assert.equal(run?.site_url, url, id);
    assert.equal(run?.site_status, 'owner-provided-url-reachability-not-independently-verified', id);
    for (const path of ['README.md', 'README-PT-BR.md',
      'benchmarks/racing/README.md', 'benchmarks/racing/README-PT-BR.md']) {
      assert.ok(read(path).includes('](' + url + ')'), path + ': ' + id);
    }
  }
});

test('Racing V3.4 includes Argon and Sonnet with archived source and owner-provided URLs', () => {
  assert.equal(racing.current_prompt, 'racing-v4');
  assert.deepEqual(racing.current_arena, ['opus-5.6-v4', 'sonnet-5.6-v4', 'fable-5.2-v4', 'gpt-6.2-sol-v3.5', 'gemini-4-neon-v3.5', 'gpt-6.3-astra-persistent-v4', 'gpt-6.3-astra-max-v4']);
  assert.deepEqual(racing.superseded_runs, ['opus-5.5-v3.4', 'fable-5.2-v3.4.1', 'gpt-astra-6.2-v3.4.1', 'gpt-6-astra-v3.4', 'gpt-6.1-sol-v3.4', 'gemini-4-argon-v3.4', 'gemini-4-hydrogen-v3.4']);
  const fableV4 = racing.runs.find(run => run.id === 'fable-5.2-v4');
  assert.equal(fableV4.display_label, 'Fable 5.2');
  assert.equal(fableV4.source_repository, null);
  assert.equal(fableV4.source_commit, '1db47a636648411a0bc7d4f540bb4a7ff1c7a9c2');
  assert.equal(fableV4.live_url, 'https://racing-fable-5.2-v4.biel.dev.br/');
  assert.equal(fableV4.site_url, fableV4.live_url);
  assert.equal(fableV4.site_status, 'owner-provided-url-reachability-not-independently-verified');
  const fableV341 = racing.runs.find(run => run.id === 'fable-5.2-v3.4.1');
  assert.equal(fableV341.display_status, 'superseded-archived-source-site-owner-provided');
  assert.ok(!racing.current_arena.includes(fableV341.id));
  assert.deepEqual(racing.legacy_runs, ['gpt-6.1-sol', 'gemini-3.8-flash', 'gpt-6-astra']);
  assert.deepEqual(racing.non_frontier_runs, ['gemini-3.8-v3.4', 'sonnet-5.5-v3.4', 'muse-ember-1.1-v4', 'gemini-4-helium-v4']);
  assert.deepEqual(racing.open_weight_leader_runs, ['kimi-k3.1-pro-v4']);
  const current = racing.runs.find(run => run.id === 'gemini-3.8-v3.4');
  assert.equal(current.model, 'Gemini 3.8 Flash');
  assert.equal(current.role, 'non-frontier-run');
  assert.equal(current.display_status, 'non-frontier-archived-source-site-deleted');
  assert.ok(!racing.current_arena.includes(current.id));
  assert.equal(current.source_commit, '8f1992b88c3771edae825f7ecc52f1499844cb0b');
  assert.equal(current.source_repository, 'https://github.com/bielxdh3/gemini-3.8');
  assert.equal(current.site_url, null);
  assert.match(current.site_status, /owner-reported-deleted-2026-11-16/);
  assert.equal(current.live_url, null);
  const sol = racing.runs.find(run => run.id === 'gpt-6.1-sol-v3.4');
  assert.equal(sol.model, 'GPT-6.1 Sol');
  assert.equal(sol.source_repository, 'https://github.com/bielxdh3/6.1racinsol');
  assert.equal(sol.source_commit, '1ab34b18cbe30145a161b78674ce1b682a9750d0');
  assert.equal(sol.live_url, 'https://racing-gpt-6.1-sol.biel.dev.br/');
  assert.equal(sol.site_url, sol.live_url);
  assert.match(sol.site_status, /not-independently-verified/);
  const astra = racing.runs.find(run => run.id === 'gpt-6-astra-v3.4');
  assert.equal(astra.source_repository, 'https://github.com/bielxdh3/6-astra');
  assert.equal(astra.source_commit, 'daf0099699a0e8201b8bc4f1dca6909f92700b3b');
  assert.equal(astra.source_tree, 'b115486c104e25041bf2116865de91b6c4a31132');
  assert.equal(astra.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  assert.equal(astra.live_url, 'https://racing-gpt-6-astra.biel.dev.br/');
  assert.equal(astra.site_url, astra.live_url);
  assert.match(astra.site_status, /owner-provided-url-http-404-on-2026-11-05/);
  assert.match(astra.site_status, /gameplay-not-independently-verified/);
  assert.equal(astra.reported_verification.integral_benchmark, 'failed');
  assert.equal(astra.reported_verification.passed, 33);
  assert.equal(astra.reported_verification.total, 34);
  const opus = racing.runs.find(run => run.id === 'opus-5.5-v3.4');
  assert.equal(opus.model, 'Opus 5.5');
  assert.equal(opus.source_repository, 'https://github.com/bielxdh3/opus55');
  assert.equal(opus.source_commit, 'e75f298d49bb1324aec329690dc56f53ed0ee643');
  assert.equal(opus.source_tree, 'ca06e6d07ea2e567597ead65726e1d6fe777630f');
  assert.equal(opus.live_url, 'https://racing-opus-5.5.biel.dev.br/');
  assert.equal(opus.site_url, opus.live_url);
  assert.match(opus.site_status, /owner-provided-url-http-404-on-2026-11-05/);
  assert.match(opus.site_status, /gameplay-not-independently-verified/);
  assert.equal(opus.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  const argon = racing.runs.find(run => run.id === 'gemini-4-argon-v3.4');
  assert.equal(argon.model, 'Gemini 4 Argon');
  assert.equal(argon.source_repository, null, 'never link the source repository for new runs');
  assert.equal(argon.source_commit, '88632a836928ac314ab0e26b492d5360382b980f');
  assert.equal(argon.source_file_count, 450);
  assert.equal(argon.live_url, 'https://racing-gemini-4-argon.biel.dev.br/');
  assert.equal(argon.site_url, argon.live_url);
  assert.equal(argon.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  const sonnet = racing.runs.find(run => run.id === 'sonnet-5.5-v3.4');
  assert.equal(sonnet.model, 'Sonnet 5.5');
  assert.equal(sonnet.source_repository, null);
  assert.equal(sonnet.source_commit, 'f2400ade4bb8485c768adfa379fd1b4f0d958807');
  assert.equal(sonnet.source_tree, 'de894f9787d161fd35e96f0dd993eab3984ca453');
  assert.equal(sonnet.source_file_count, 2085);
  assert.equal(sonnet.source_bytes, 460836454);
  assert.equal(sonnet.git_bundle, null);
  assert.equal(sonnet.live_url, 'https://racing-sonnet-5.5.biel.dev.br/');
  assert.equal(sonnet.site_url, sonnet.live_url);
  assert.equal(sonnet.archival_status, 'complete-tracked-git-snapshot-no-history-bundle');
  const hydrogen = racing.runs.find(run => run.id === 'gemini-4-hydrogen-v3.4');
  assert.equal(hydrogen.model, 'Gemini 4 Hydrogen');
  assert.equal(hydrogen.source_commit, 'dd66f1157269126af067faacef0e7f1725d3c7d6');
  assert.equal(hydrogen.source_tree, '40ed6333751c590955985b1b197175ee5aa984aa');
  assert.equal(hydrogen.source_file_count, 319);
  assert.equal(hydrogen.source_bytes, 379164707);
  assert.equal(hydrogen.source_repository, null);
  assert.equal(hydrogen.live_url, 'https://racing-gemini-4-hydrogen.biel.dev.br/');
  assert.equal(hydrogen.site_url, hydrogen.live_url);
  assert.equal(hydrogen.site_status, 'owner-provided-url-reachability-not-independently-verified');
  assert.equal(hydrogen.git_bundle, null);
  for (const run of racing.runs.filter(run => racing.legacy_runs.includes(run.id))) {
    assert.equal(run.live_url, null);
    assert.equal(run.display_status, 'legacy-archived');
  }
  for (const path of ['README.md', 'README-PT-BR.md',
    'benchmarks/racing/README.md', 'benchmarks/racing/README-PT-BR.md']) {
    const s = read(path);
    assert.match(s, /racing-v3\.1\.md/);
    if (path.startsWith('benchmarks/')) assert.match(s, /racing-v3\.4/);
    assert.doesNotMatch(s, /racing-gemini-3\.8-flash\.biel\.dev\.br/);
    assert.ok(s.includes('**Gemini 3.8 Flash (V3.4)**'));
    assert.ok(s.includes(' | Deleted | '));
    const localGemini = path.startsWith('benchmarks/racing/')
      ? './runs/gemini-3.8-v3.4/source/'
      : './benchmarks/racing/runs/gemini-3.8-v3.4/source/';
    assert.ok(s.includes('[Code](' + localGemini + ')') || s.includes('[Código](' + localGemini + ')'), path + ' must use the archived Gemini Non-frontier source');
    assert.ok(s.includes('Non-frontier') || s.includes('Não frontier'), path + ' must classify Gemini as Non-frontier');
    const localSolSource = path.startsWith('benchmarks/racing/')
      ? './runs/gpt-6.1-sol-v3.4/source/'
      : './benchmarks/racing/runs/gpt-6.1-sol-v3.4/source/';
    assert.ok(s.includes('[GPT-6.1 Sol](' + localSolSource + ')'), path + ' must label Sol source by model');
    const localAstraSource = path.startsWith('benchmarks/racing/')
      ? './runs/gpt-6-astra-v3.4/source/'
      : './benchmarks/racing/runs/gpt-6-astra-v3.4/source/';
    assert.ok(s.includes('[GPT-6 Astra](' + localAstraSource + ')'), path + ' must label Astra source by model');
    const localOpusSource = path.startsWith('benchmarks/racing/')
      ? './runs/opus-5.5-v3.4/source/'
      : './benchmarks/racing/runs/opus-5.5-v3.4/source/';
    assert.ok(s.includes('[Opus 5.5](' + localOpusSource + ')'), path + ' must label Opus source by model');
    const localArgon = path.startsWith('benchmarks/racing/')
      ? './runs/gemini-4-argon-v3.4/source/'
      : './benchmarks/racing/runs/gemini-4-argon-v3.4/source/';
    assert.ok(s.includes('[Gemini 4 Argon](' + localArgon + ')'), 'Argon must link archived source only');
    assert.ok(s.includes('https://racing-gemini-4-argon.biel.dev.br/'), 'Argon must link owner-provided live URL');
    const localHydrogen = path.startsWith('benchmarks/racing/')
      ? './runs/gemini-4-hydrogen-v3.4/source/'
      : './benchmarks/racing/runs/gemini-4-hydrogen-v3.4/source/';
    assert.ok(s.includes('[Gemini 4 Hydrogen](' + localHydrogen + ')'), 'Hydrogen source must be archived and model-named');
    assert.ok(s.includes('](https://racing-gemini-4-hydrogen.biel.dev.br/)'), 'Hydrogen live URL must match owner-provided URL');
    assert.ok(!s.includes('https://github.com/bielxdh3/gemini-mvp'), 'no deleted-repository dependency');
    assert.ok(!s.includes('https://github.com/bielxdh3/4argon'), 'never link original Argon repository');
    const localSonnet = path.startsWith('benchmarks/racing/')
      ? './runs/sonnet-5.5-v3.4/source/'
      : './benchmarks/racing/runs/sonnet-5.5-v3.4/source/';
    assert.ok(s.includes('[Sonnet 5.5](' + localSonnet + ')'), 'Sonnet source must be archived here');
    assert.ok(s.includes('https://racing-sonnet-5.5.biel.dev.br/'));
    assert.ok(!s.includes(['https://github.com/', 'bielxdh3/', 'sonnet55'].join('')));
    assert.ok(s.includes('](https://racing-opus-5.5.biel.dev.br/)'), path + ' must contain owner-provided Opus URL');
    assert.ok(s.includes('](https://racing-gpt-6-astra.biel.dev.br/)'), path + ' Astra site link');
    assert.doesNotMatch(s, /HTTP 404|Source — archived here|Código — arquivado aqui|Source — gemini-3\.8/, path + ' must present clean links without status annotations or generic source labels');
    assert.doesNotMatch(s, /https:\/\/github\.com\/bielxdh3\/6\.1racinsol/);
    for (const run of racing.runs) assert.ok(s.includes(run.model));
  }
});

test('Orbitarium homepage retains active links and labels the deleted sites', () => {
  for (const path of ['README.md', 'README-PT-BR.md',
    'benchmarks/solar-system/README.md', 'benchmarks/solar-system/README-PT-BR.md']) {
    const s = read(path);
    for (const [id, url] of orbitariumSites) assert.ok(s.includes('](' + url + ')'), path + ': ' + id);
    assert.doesNotMatch(s, /orbitarium-gpt-5\.6-sol\.v1\.biel\.dev\.br/);
    for (const model of ['GPT-5.6 Sol (V1)', 'GPT-5.6 Luna (V2)', 'Gemini 3.8 Flash (V2)', 'Grok 4.7 (V2)']) {
      const row = s.split('\n').filter(line => line.includes('**' + model + '**')).at(-1);
      assert.ok(row?.includes(' | Deleted | '), path + ': ' + model);
    }
    assert.doesNotMatch(s, /orbitarium-gpt-5\.6-luna\.biel\.dev\.br|orbitarium-gemini-3\.8-flash\.biel\.dev\.br/);
  }
  assert.equal(orbitarium.find(run => run.id === 'gpt-5.6-sun-max-original')?.live_url, null);
});
