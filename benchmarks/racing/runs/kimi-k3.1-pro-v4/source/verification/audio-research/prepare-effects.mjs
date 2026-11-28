import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4192', '--force'], { cwd: root, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch('http://127.0.0.1:4192')).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  browser = await chromium.launch({ headless: true }); const page = await browser.newPage();
  await page.goto('http://127.0.0.1:4192/verification/audio-research/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const jobs = [
      ['wind', 862367, 'CVLTIV8R', 'wind_loop', 0, 4.8, true],
      ['tire', 71736, 'audible-edge', 'Chrysler LHS tire squeal 01', 2, 3, true],
      ['impact', 545692, 'Feed_', 'crash', 0, null, false],
      ['ocean', 813422, 'Luisa_Sanchez', 'Surf.', 0, 6, true],
      ['bells', 826902, 'bruno.auzet', 'Rostrenen bells market day', 2, 12, true],
      ['asphalt', 591079, 'orlandorizo', 'Car rolling on asphalt', 10, 5, true],
      ['gravel', 341069, 'seth-m', 'gravel road', 0.5, 5, true],
      ['sand', 539175, 'bruno.auzet', 'footsteps in wet coarse sand', 5, 4, true],
      ['dirt', 218301, 'SpliceSound', 'Bike tire on dirt road', 3, 5, true],
      ['forest', 462137, 'sama66', 'forest-bird (1)', 2, 8, true],
      ['night', 516927, 'mariethompson', 'swamp at night with crickets and cicadas', 2, 8, true],
      ['nitro', 522222, 'Nox_Sound', 'Vehicle_Car_Passby_Exterior_Mono', 0, null, false],
    ];
    const context = new OfflineAudioContext(1, 1, 48000), output = [];
    for (const [name, sourceId, author, title, start, requestedDuration, loop] of jobs) {
      const encoded = await fetch(`/verification/audio-research/effects/${name}.mp3`).then(response => response.arrayBuffer());
      const buffer = await context.decodeAudioData(encoded), sampleRate = buffer.sampleRate;
      const duration = requestedDuration ?? buffer.duration - start - 0.02, fade = Math.floor(sampleRate * (loop ? 0.08 : 0.01));
      const offset = Math.floor(start * sampleRate), length = Math.floor(duration * sampleRate), channels = [];
      for (let channel = 0; channel < Math.min(2, buffer.numberOfChannels); channel++) {
        const input = buffer.getChannelData(channel), pcm = new Float32Array(length);
        for (let i = 0; i < length; i++) {
          if (loop && i < fade) { const t = i / fade; pcm[i] = input[offset + length + i] * (1 - t) + input[offset + i] * t; }
          else pcm[i] = input[offset + i];
        }
        channels.push(pcm);
      }
      let square = 0, peak = 0;
      for (const channel of channels) for (const sample of channel) { square += sample * sample; peak = Math.max(peak, Math.abs(sample)); }
      const rms = Math.sqrt(square / (length * channels.length)), gain = Math.min(0.89 / Math.max(peak, 0.0001), 0.14 / Math.max(rms, 0.0001), 4);
      for (const channel of channels) {
        for (let i = 0; i < length; i++) channel[i] *= gain;
        if (loop) {
          const correction = channel[0] - channel[length - 1];
          for (let i = 1; i <= fade; i++) channel[length - fade - 1 + i] += correction * (i / fade);
        } else {
          for (let i = 0; i < fade; i++) { channel[i] *= i / fade; channel[length - 1 - i] *= i / fade; }
        }
      }
      let boundaryDelta = 0;
      for (const channel of channels) boundaryDelta = Math.max(boundaryDelta, Math.abs(channel[0] - channel[length - 1]));
      const dataSize = length * channels.length * 2, bytes = new Uint8Array(44 + dataSize), view = new DataView(bytes.buffer);
      const text = (at, value) => { for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i); };
      text(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
      view.setUint16(22, channels.length, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels.length * 2, true);
      view.setUint16(32, channels.length * 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, dataSize, true);
      let at = 44;
      for (let i = 0; i < length; i++) for (const channel of channels) { view.setInt16(at, Math.max(-32768, Math.min(32767, Math.round(channel[i] * 32767))), true); at += 2; }
      const filename = `effect-${name}.wav`;
      output.push({ filename, bytes: Array.from(bytes), metadata: { name: filename, id: name, sourceId, author, title, sourceStart: start, sourceDuration: duration, loop, sampleRate, channels: channels.length, frames: length, rmsBeforeGain: rms, gain, boundaryDelta } });
    }
    return output;
  });
  const destination = new URL('../../public/assets/audio/', import.meta.url); await mkdir(destination, { recursive: true });
  const manifest = [];
  for (const effect of result) {
    await writeFile(new URL(effect.filename, destination), Buffer.from(effect.bytes)); manifest.push(effect.metadata);
    console.log(effect.filename, `${(effect.bytes.length / 1024).toFixed(1)} KiB`, `seam ${effect.metadata.boundaryDelta.toFixed(6)}`);
  }
  await writeFile(new URL('./effects.json', import.meta.url), JSON.stringify(manifest, null, 2));
} finally { if (browser) await browser.close(); server.kill('SIGTERM'); }
