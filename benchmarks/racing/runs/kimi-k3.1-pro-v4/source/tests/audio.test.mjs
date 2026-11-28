import test from 'node:test';
import assert from 'node:assert/strict';
import { EngineBandVoice } from '../src/audio/AudioSystem.js';

class FakeParam {
  constructor() { this.value = 0; this.events = []; }
  setTargetAtTime(value, time, constant) { this.value = value; this.events.push({ value, time, constant }); }
  setValueAtTime(value, time) { this.value = value; this.events.push({ value, time }); }
}
class FakeNode {
  constructor(id) { this.id = id; this.connections = []; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.connections.length = 0; }
}
class FakeSource extends FakeNode {
  constructor(id) { super(id); this.playbackRate = new FakeParam(); this.starts = []; this.stops = []; }
  start(time) { this.starts.push(time); }
  stop(time) { this.stops.push(time); }
}
class FakeContext {
  constructor() { this.sources = []; this.gains = []; this.filters = []; this.currentTime = 4; }
  createBufferSource() { const node = new FakeSource(this.sources.length); this.sources.push(node); return node; }
  createGain() { const node = new FakeNode(this.gains.length); node.gain = new FakeParam(); this.gains.push(node); return node; }
  createBiquadFilter() { const node = new FakeNode(this.filters.length); node.frequency = new FakeParam(); node.Q = new FakeParam(); this.filters.push(node); return node; }
}

function makeVoice() {
  const context = new FakeContext();
  const buffers = [900, 2200, 4000, 6500].map(rpm => ({ rpm, duration: 1, sampleRate: 48000 }));
  const destination = new FakeNode('destination');
  const voice = new EngineBandVoice({ context, destination, buffers, rpms: buffers.map(buffer => buffer.rpm) });
  return { context, voice };
}

test('four stationary RPM bands start once and crossfade/pitch without restart on gear shifts', () => {
  const { context, voice } = makeVoice();
  voice.start(); voice.start();
  assert.equal(context.sources.length, 4);
  assert.ok(context.sources.every(source => source.starts.length === 1 && source.loop));
  voice.update({ rpm: 3900, throttle: 1, speed: 30 });
  const before = context.sources.map(source => source.playbackRate.value);
  voice.update({ rpm: 2300, throttle: 1, speed: 24, shifting: true });
  assert.ok(context.sources.every(source => source.starts.length === 1), 'gear shift must not restart a buffer');
  assert.notDeepEqual(context.sources.map(source => source.playbackRate.value), before);
  assert.ok(voice.stats().activeBands >= 2, 'adjacent bands should crossfade');
  assert.equal(voice.stats().bandCount, 4);
});

test('load and deceleration layers transition smoothly and teardown is idempotent', () => {
  const { context, voice } = makeVoice(); voice.start();
  voice.update({ rpm: 4000, throttle: 1, speed: 30 });
  const loaded = voice.stats().load;
  voice.update({ rpm: 4000, throttle: 0, speed: 30 });
  assert.ok(voice.stats().load < loaded);
  assert.ok(voice.stats().deceleration > 0);
  voice.stop(); voice.stop();
  assert.ok(context.sources.every(source => source.stops.length === 1));
  assert.equal(voice.stats().running, false);
});
