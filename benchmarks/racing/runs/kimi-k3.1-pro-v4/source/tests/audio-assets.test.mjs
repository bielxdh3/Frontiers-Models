import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../verification/audio-research/loops.json', import.meta.url), 'utf8'));

test('both cars have four locally bundled, non-silent recorded PCM RPM loops', async () => {
  assert.equal(manifest.length, 8);
  for (const car of ['gt', 'roadster']) assert.equal(manifest.filter(loop => loop.car === car).length, 4);
  for (const loop of manifest) {
    const bytes = await readFile(new URL(`../public/assets/audio/${loop.name}`, import.meta.url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', loop.name);
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE', loop.name);
    assert.equal(bytes.readUInt16LE(22), 2, loop.name);
    assert.equal(bytes.readUInt32LE(24), 48000, loop.name);
    assert.ok(loop.frames / loop.sampleRate >= 0.75, loop.name);
    assert.ok(loop.rmsBeforeGain > 0.005 && loop.gain > 0, loop.name);
    let nonZero = 0;
    for (let i = 44; i < bytes.length; i += 2) if (bytes.readInt16LE(i) !== 0) nonZero++;
    assert.ok(nonZero > loop.frames, `${loop.name} is unexpectedly silent`);
  }
});

test('engine loop seams are click-free within one 16-bit PCM quantum', () => {
  for (const loop of manifest) {
    assert.ok(loop.boundaryDelta <= 1 / 32767, `${loop.name} boundary delta ${loop.boundaryDelta}`);
  }
});

test('contact and ambience effects contain finite non-silent PCM and seamless loops', async () => {
  const effects = JSON.parse(await readFile(new URL('../verification/audio-research/effects.json', import.meta.url), 'utf8'));
  assert.equal(effects.length, 12);
  for (const effect of effects) {
    assert.ok(Number.isFinite(effect.boundaryDelta) && effect.boundaryDelta <= 1 / 32767, `${effect.name} boundary ${effect.boundaryDelta}`);
    assert.ok(Number.isFinite(effect.rmsBeforeGain) && effect.rmsBeforeGain > 0.0001, effect.name);
    const bytes = await readFile(new URL(`../public/assets/audio/${effect.name}`, import.meta.url));
    let peak = 0;
    for (let i = 44; i < bytes.length; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
    assert.ok(peak > 100, `${effect.name} is silent or corrupted`);
  }
});
