import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4190', '--force'], { cwd: root, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 120; i++) { try { if ((await fetch('http://127.0.0.1:4190')).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:4190/verification/audio-research/', { waitUntil: 'domcontentloaded' });
  const results = await page.evaluate(async () => {
    const context = new OfflineAudioContext(1, 1, 48000);
    const output = [];
    for (const name of ['peugeot-3008-gt-revving.mp3', 'ford-ranger-rpm-variations.mp3']) {
      const encoded = await fetch(`/verification/audio-research/${name}`).then(response => response.arrayBuffer());
      const buffer = await context.decodeAudioData(encoded);
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
      const sampleRate = buffer.sampleRate, size = Math.floor(sampleRate * 0.5), hop = Math.floor(sampleRate * 0.25);
      const windows = [];
      for (let start = 0; start + size < buffer.length; start += hop) {
        let square = 0, crossings = 0, previous = 0;
        for (let i = 0; i < size; i++) {
          let sample = 0;
          for (const channel of channels) sample += channel[start + i] / channels.length;
          square += sample * sample;
          if (i && ((sample >= 0) !== (previous >= 0))) crossings++;
          previous = sample;
        }
        windows.push({ time: start / sampleRate, rms: Math.sqrt(square / size), zcr: crossings / 0.5 });
      }
      const candidates = [];
      let run = null;
      const flush = () => {
        if (!run) return;
        const duration = run.end - run.start;
        if (duration >= 1.25 && run.values.length >= 4) {
          const mean = key => run.values.reduce((sum, item) => sum + item[key], 0) / run.values.length;
          candidates.push({ start: run.start, end: run.end, duration, meanRms: mean('rms'), meanZcr: mean('zcr') });
        }
        run = null;
      };
      for (let i = 2; i < windows.length; i++) {
        const current = windows[i];
        const stable = windows.slice(i - 2, i + 1).every(item => Math.abs(item.zcr - current.zcr) < Math.max(35, current.zcr * 0.035) && Math.abs(item.rms - current.rms) < Math.max(0.006, current.rms * 0.35));
        if (stable) {
          if (!run) run = { start: windows[i - 2].time, end: current.time + 0.5, values: windows.slice(i - 2, i + 1) };
          else { run.end = current.time + 0.5; run.values.push(current); }
        } else flush();
      }
      flush();
      output.push({ name, duration: buffer.duration, sampleRate, channels: buffer.numberOfChannels, candidates, windows });
    }
    return output;
  });
  await writeFile(new URL('./analysis.json', import.meta.url), JSON.stringify(results, null, 2));
  for (const result of results) {
    console.log(`\n${result.name}: ${result.duration.toFixed(3)} s, ${result.sampleRate} Hz, ${result.channels} channels`);
    console.table(result.candidates.map(item => ({ start: item.start.toFixed(2), end: item.end.toFixed(2), duration: item.duration.toFixed(2), rms: item.meanRms.toFixed(4), zcr: item.meanZcr.toFixed(1) })));
  }
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
