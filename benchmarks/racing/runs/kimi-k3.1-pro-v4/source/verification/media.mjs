import { mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const { chromium } = await import('@playwright/test');
const path = name => fileURLToPath(new URL(name, import.meta.url));
await mkdir(path('./logs/'), { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4179', '--force'], { cwd: root, stdio: 'pipe' });
let serverOutput = '', serverReady = false;
server.stdout.on('data', chunk => { serverOutput += chunk; }); server.stderr.on('data', chunk => { serverOutput += chunk; });
for (let i = 0; i < 240 && !serverReady; i++) {
  try { serverReady = (await fetch('http://127.0.0.1:4179/')).ok; } catch {}
  if (!serverReady) await new Promise(resolve => setTimeout(resolve, 250));
}
if (!serverReady) { server.kill('SIGTERM'); throw new Error(`Vite did not become ready: ${serverOutput}`); }
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.setDefaultTimeout(120000);
const consoleLog = [], results = { tests: [], console: consoleLog };
page.on('console', message => consoleLog.push(`${message.type()}: ${message.text()}`));
page.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
const test = (name, pass, details = {}) => { results.tests.push({ name, pass, ...details }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`, details); };

try {
  await page.goto('http://127.0.0.1:4179', { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
  await page.evaluate(() => { const d = window.racingDebug; d.setRenderEnabled(false); d.setQuality('Low'); d.session.gridSlots = [24, 21, 18, 15, 12, 9]; });
  await page.click('[data-screen="menu"] [data-action="garage"]');
  await page.click('[data-screen="garage"] [data-action="setup"]');
  await page.click('[data-screen="setup"] [data-action="start"]');
  await page.waitForFunction(() => window.racingDebug.audio.unlocked && ['grid', 'countdown', 'racing'].includes(window.racingDebug.session.state), null, { timeout: 180000 });
  await page.setViewportSize({ width: 320, height: 180 }); await page.waitForTimeout(250);
  await page.evaluate(() => { const d = window.racingDebug; d.setQuality('Low'); d.setAutopilot(true); d.setRenderEnabled(true); });
  const warmup = await page.evaluate(async () => {
    const deltas = []; let previous = null;
    await new Promise(resolve => {
      const frame = now => {
        if (previous !== null) deltas.push(now - previous); previous = now;
        if (deltas.length >= 8) resolve(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    const averageMs = deltas.reduce((sum, value) => sum + value, 0) / deltas.length;
    const measuredFps = 1000 / averageMs;
    const timeScale = Math.min(20, Math.max(1, 20 / measuredFps));
    window.racingDebug.setTimeScale(timeScale);
    return { averageMs, measuredFps, timeScale, resolution: [innerWidth, innerHeight] };
  });
  results.warmup = warmup;
  await page.waitForFunction(() => window.racingDebug.session.state === 'racing', null, { timeout: 600000 });
  await page.evaluate(async () => {
    const d = window.racingDebug, canvas = d.renderer.domElement, audio = d.audio;
    await audio.startPcmCapture();
    const destination = audio.context.createMediaStreamDestination(); audio.limiter.connect(destination);
    const canvasStream = canvas.captureStream(30);
    const stream = new MediaStream([...canvasStream.getVideoTracks(), ...destination.stream.getAudioTracks()]);
    const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('MediaRecorder WebM is unavailable');
    const chunks = [], recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 });
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    const telemetry = [], eventStart = d.world.events.length, audioEventStart = audio.events.length;
    const timer = setInterval(() => {
      const car = d.player;
      telemetry.push({ time: car.raceTime, s: car.nearest.s, zone: car.nearest.zone, speed: car.speedKmh, slip: car.slip, impulse: car.collisionImpulse, nitro: car.nitro, ai: d.vehicles.slice(1).map(other => ({ id: other.id, distance: other.position.distanceTo(car.position), relativeSpeed: other.vLong - car.vLong })) });
    }, 200);
    const recording = window.__lapRecording = { recorder, chunks, destination, canvasStream, stream, telemetry, timer, eventStart, audioEventStart, mimeType, sessionStep: d.session.step.bind(d.session), controlPhase: 0 };
    recorder.start(1000);
    d.setTimeScale(4); d.setInput({ throttle: 1, steer: 0, brake: 0, nitro: true });
    d.session.step = dt => {
      recording.sessionStep(dt);
      if (recording.controlPhase === 0 && d.player.raceTime >= 3) {
        d.setInput({ throttle: 0.75, steer: 1, brake: 0, nitro: false }); recording.controlPhase = 1;
      }
      if (recording.controlPhase === 1 && d.player.raceTime >= 3.25) {
        d.setAutopilot(true); d.setTimeScale(20); recording.controlPhase = 2;
      }
    };
  });
  await page.waitForFunction(() => window.racingDebug.player.completedLaps >= 1, null, { timeout: 1800000 });
  const capture = await page.evaluate(async () => {
    const d = window.racingDebug, recording = window.__lapRecording;
    clearInterval(recording.timer); d.session.step = recording.sessionStep; d.pauseRace();
    const stopped = new Promise(resolve => { recording.recorder.onstop = resolve; }); recording.recorder.stop(); await stopped;
    await new Promise(resolve => setTimeout(resolve, 250));
    const pcm = d.audio.stopPcmCapture();
    recording.canvasStream.getTracks().forEach(track => track.stop()); recording.stream.getTracks().forEach(track => track.stop());
    d.audio.limiter.disconnect(recording.destination); recording.destination.disconnect();
    const blob = new Blob(recording.chunks, { type: recording.mimeType });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const toBase64 = array => { let binary = ''; for (let i = 0; i < array.length; i += 32768) binary += String.fromCharCode(...array.subarray(i, i + 32768)); return btoa(binary); };
    let peak = 0, nonZero = 0, sampleCount = 0;
    for (const chunk of pcm.chunks) for (const channel of chunk.channels) for (const value of channel) { peak = Math.max(peak, Math.abs(value)); if (value !== 0) nonZero++; sampleCount++; }
    const buffer = new ArrayBuffer(44 + pcm.frames * pcm.channels * 2), view = new DataView(buffer);
    const text = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    text(0, 'RIFF'); view.setUint32(4, 36 + pcm.frames * pcm.channels * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, pcm.channels, true); view.setUint32(24, pcm.sampleRate, true); view.setUint32(28, pcm.sampleRate * pcm.channels * 2, true);
    view.setUint16(32, pcm.channels * 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, pcm.frames * pcm.channels * 2, true);
    let offset = 44;
    for (const chunk of pcm.chunks) for (let frame = 0; frame < chunk.frames; frame++) for (let channel = 0; channel < pcm.channels; channel++) {
      const source = chunk.channels[channel] || chunk.channels[0], value = Math.max(-1, Math.min(1, source[frame])); view.setInt16(offset, value < 0 ? value * 32768 : value * 32767, true); offset += 2;
    }
    const events = d.world.events.slice(recording.eventStart), audioEvents = d.audio.events.slice(recording.audioEventStart), samples = recording.telemetry;
    const firstSample = predicate => samples.find(predicate)?.time ?? null;
    const span = d.world.terrain.bridgeSpan;
    let bridgeTransition = null;
    for (let i = 1; i < samples.length; i++) {
      const before = samples[i - 1], after = samples[i];
      if (before.s < span.start && after.s >= span.start && after.s > before.s) {
        const fraction = (span.start - before.s) / (after.s - before.s);
        bridgeTransition = before.time + (after.time - before.time) * fraction; break;
      }
    }
    const timestamps = {
      gearShift: events.find(event => event.type === 'shift' && event.car === 'player')?.time ?? null,
      nitro: audioEvents.find(event => event.type === 'nitro')?.raceTime ?? null,
      tireSlip: firstSample(sample => sample.speed > 35 && sample.slip > 0.15),
      impact: audioEvents.find(event => event.type === 'impact')?.raceTime ?? firstSample(sample => sample.impulse > 2),
      bridgeTransition,
      aiPassBy: events.find(event => event.type === 'overtake' && (event.car === 'player' || event.other === 'player'))?.time ?? firstSample(sample => sample.ai.some(other => other.distance < 8 && other.relativeSpeed > 1)),
    };
    return {
      webm: toBase64(bytes), wav: toBase64(new Uint8Array(buffer)), mimeType: recording.mimeType, webmBytes: bytes.length,
      pcm: { frames: pcm.frames, channels: pcm.channels, sampleRate: pcm.sampleRate, chunks: pcm.chunks.length, peak, nonZero, sampleCount, duration: pcm.frames / pcm.sampleRate },
      player: { laps: d.player.completedLaps, raceTime: d.player.raceTime, totalProgress: d.player.totalProgress, resets: d.player.resetCount },
      cars: d.vehicles.map(car => ({ id: car.id, laps: car.completedLaps, progress: car.totalProgress })), timestamps, bridgeSpan: span, telemetry: samples, control: { launchTimeScale: 4, steeringSeconds: 0.25, cruiseTimeScale: 20 },
      events: events.filter(event => ['shift', 'lap', 'overtake', 'safety-reset'].includes(event.type)), audioEvents, audio: d.audio.stats(),
    };
  });
  const webm = Buffer.from(capture.webm, 'base64'), wav = Buffer.from(capture.wav, 'base64'); delete capture.webm; delete capture.wav;
  await writeFile(path('./volta.webm'), webm); await writeFile(path('./audio-volta.wav'), wav); results.capture = capture;
  test('Full-lap WebM contains real canvas video and post-limiter audio', capture.player.laps >= 1 && capture.player.resets === 0 && capture.webmBytes > 10000 && webm.readUInt32BE(0) === 0x1a45dfa3 && capture.mimeType.includes('opus'), { mimeType: capture.mimeType, bytes: capture.webmBytes, player: capture.player });
  test('Full-lap PCM WAV is non-silent stereo and remains at or below -1 dBFS', capture.pcm.frames > capture.pcm.sampleRate * 30 && capture.pcm.channels === 2 && capture.pcm.sampleRate === 48000 && capture.pcm.nonZero > capture.pcm.sampleRate && capture.pcm.peak > 0 && capture.pcm.peak <= 0.8911 && wav.toString('ascii', 0, 4) === 'RIFF' && wav.toString('ascii', 8, 12) === 'WAVE', { ...capture.pcm, masterPeakDbfs: 20 * Math.log10(capture.pcm.peak) });
  test('Full-lap telemetry includes all required audible event timestamps', Object.values(capture.timestamps).every(value => Number.isFinite(value) && value >= 0), capture.timestamps);
  test('No media browser runtime, audio or shader errors', !consoleLog.some(line => line.startsWith('PAGE ERROR') || /THREE\.WebGLProgram|Shader Error|AudioContext|AudioWorklet|MediaRecorder/.test(line)), { messages: consoleLog.filter(line => /error|Error/.test(line)).slice(0, 30) });
} catch (error) {
  results.partial = await page.evaluate(() => {
    const d = window.racingDebug, recording = window.__lapRecording;
    if (!d) return null;
    return {
      player: { laps: d.player.completedLaps, raceTime: d.player.raceTime, progress: d.player.totalProgress, resets: d.player.resetCount, state: d.session.state },
      recorder: recording?.recorder.state, telemetry: recording?.telemetry.slice(-3) || [],
      events: recording ? d.world.events.slice(recording.eventStart).filter(event => ['shift', 'lap', 'overtake', 'safety-reset'].includes(event.type)) : [],
      audioEvents: recording ? d.audio.events.slice(recording.audioEventStart) : [],
    };
  }).catch(() => null);
  test('Full-lap media harness execution', false, { error: error.stack, partial: results.partial });
}
finally {
  await writeFile(path('./logs/media.json'), JSON.stringify(results, null, 2)); await writeFile(path('./logs/media-console.log'), consoleLog.join('\n'));
  await browser.close(); server.kill('SIGTERM');
}
if (results.tests.some(result => !result.pass)) process.exitCode = 1;
