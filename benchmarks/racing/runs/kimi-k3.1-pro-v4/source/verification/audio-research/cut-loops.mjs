import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4191', '--force'], { cwd: root, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch('http://127.0.0.1:4191')).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:4191/verification/audio-research/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const jobs = [
      { source: 'peugeot-3008-gt-revving.mp3', car: 'gt', sourceId: '865222', segments: [[6.65, 1.35, 900], [30.25, 1.25, 1800], [43.40, 0.90, 2800], [13.65, 0.95, 4000]] },
      { source: 'ford-ranger-rpm-variations.mp3', car: 'roadster', sourceId: '779214', segments: [[4.75, 1.75, 900], [77.50, 1.00, 1800], [108.25, 2.00, 2800], [153.00, 2.25, 4000]] },
    ];
    const context = new OfflineAudioContext(1, 1, 48000);
    const loops = [];
    for (const job of jobs) {
      const encoded = await fetch(`/verification/audio-research/${job.source}`).then(response => response.arrayBuffer());
      const buffer = await context.decodeAudioData(encoded);
      for (const [start, duration, rpm] of job.segments) {
        const sampleRate = buffer.sampleRate, fade = Math.floor(sampleRate * 0.05);
        const offset = Math.floor(start * sampleRate), length = Math.floor(duration * sampleRate);
        const channels = [];
        for (let channel = 0; channel < Math.min(2, buffer.numberOfChannels); channel++) {
          const input = buffer.getChannelData(channel), output = new Float32Array(length);
          for (let i = 0; i < length; i++) {
            if (i < fade) {
              const t = i / fade;
              output[i] = input[offset + length + i] * (1 - t) + input[offset + i] * t;
            } else output[i] = input[offset + i];
          }
          channels.push(output);
        }
        let square = 0, peak = 0, deltaSum = 0;
        for (let i = 0; i < length; i++) for (const channel of channels) { const sample = channel[i]; square += sample * sample; peak = Math.max(peak, Math.abs(sample)); if (i) deltaSum += Math.abs(sample - channel[i - 1]); }
        const rms = Math.sqrt(square / (length * channels.length));
        const gain = Math.min(0.89 / Math.max(peak, 0.0001), 0.12 / Math.max(rms, 0.0001));
        for (const channel of channels) {
          for (let i = 0; i < length; i++) channel[i] *= gain;
          const seam = Math.min(240, length - 1), correction = channel[0] - channel[length - 1];
          for (let i = 1; i <= seam; i++) channel[length - seam - 1 + i] += correction * (i / seam);
        }
        let boundaryDelta = 0;
        for (const channel of channels) boundaryDelta = Math.max(boundaryDelta, Math.abs(channel[0] - channel[length - 1]));
        const meanDelta = deltaSum / Math.max(1, (length - 1) * channels.length);
        const frames = length, dataSize = frames * channels.length * 2, bytes = new Uint8Array(44 + dataSize), view = new DataView(bytes.buffer);
        const text = (at, value) => { for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i); };
        text(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
        view.setUint16(22, channels.length, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels.length * 2, true);
        view.setUint16(32, channels.length * 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, dataSize, true);
        let at = 44;
        for (let i = 0; i < frames; i++) for (const channel of channels) { view.setInt16(at, Math.max(-32768, Math.min(32767, Math.round(channel[i] * 32767))), true); at += 2; }
        const name = `${job.car}-rpm-${String(rpm).padStart(4, '0')}.wav`;
        loops.push({ name, bytes: Array.from(bytes), metadata: { name, car: job.car, sourceId: job.sourceId, source: job.source, sourceStart: start, sourceDuration: duration, rpm, sampleRate, channels: channels.length, frames: length, rmsBeforeGain: rms, gain, boundaryDelta, meanDelta } });
      }
    }
    return loops;
  });
  const output = new URL('../../public/assets/audio/', import.meta.url);
  await mkdir(output, { recursive: true });
  const manifest = [];
  for (const loop of result) {
    await writeFile(new URL(loop.name, output), Buffer.from(loop.bytes));
    manifest.push(loop.metadata);
    console.log(loop.name, `${(loop.bytes.length / 1024).toFixed(1)} KiB`, `boundary/mean ${(loop.metadata.boundaryDelta / loop.metadata.meanDelta).toFixed(2)}`);
  }
  await writeFile(new URL('./loops.json', import.meta.url), JSON.stringify(manifest, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
