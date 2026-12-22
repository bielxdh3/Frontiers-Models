// One complete lap on High in the chase camera with the five AI cars: video of
// the game canvas and HUD with live sound (verification/volta.webm) and the
// post-limiter PCM of the master bus (verification/audio-volta.wav), recorded
// in real time after a real key press unlocked Web Audio (spec 13.0.4, 13.2).
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../lib/harness.mjs';
import { waitScreen } from './drive.mjs';

const REQUIRED = {
  'gear shift': (e) => e.type === 'shift',
  'nitro boost': (e) => e.type === 'nitro',
  'tyre slip': (e) => e.type === 'slip',
  impact: (e) => e.type === 'impact',
  'bridge transition': (e) => e.type === 'bridge' && e.enter,
  'AI pass-by': (e) => e.type === 'pass-by'
};
export const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** In the page: record the two canvases (as one picture) and the sound. */
function startRecording() {
  const g = window.__game;
  const view = document.getElementById('view'), hud = document.getElementById('hud');
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d', { alpha: false });
  let live = true, drawn = 0;
  // registered after the game's own frame callback, so it copies the finished frame
  const draw = () => {
    if (!live) return;
    ctx.drawImage(view, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(hud, 0, 0, canvas.width, canvas.height);
    drawn++;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...g.audio.mixer.stream().getAudioTracks()]);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 6e6, audioBitsPerSecond: 192e3 });
  const chunks = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.start(1000);
  const began = performance.now();
  window.__recording = {
    stop: async () => {
      live = false;
      const done = new Promise((resolve) => (recorder.onstop = resolve));
      recorder.stop();
      await done;
      return { blob: new Blob(chunks, { type: 'video/webm' }), seconds: (performance.now() - began) / 1000, fps: drawn / ((performance.now() - began) / 1000) };
    }
  };
}

/** In the page: duration, size and audio of a recorded blob. */
async function probeVideo(blob) {
  const video = document.createElement('video');
  video.muted = true;
  video.src = URL.createObjectURL(blob);
  const once = (name) => new Promise((resolve) => video.addEventListener(name, resolve, { once: true }));
  await once('loadedmetadata');
  if (!Number.isFinite(video.duration)) {
    video.currentTime = 1e9; // a recorder's file learns its length by seeking
    await once('timeupdate');
  }
  const duration = video.duration;
  video.currentTime = 20;
  await once('seeked');
  await video.play();
  await new Promise((r) => setTimeout(r, 1500));
  video.pause();
  return { duration, width: video.videoWidth, height: video.videoHeight, audioBytes: video.webkitAudioDecodedByteCount, videoFrames: video.getVideoPlaybackQuality().totalVideoFrames };
}

async function download(page, expression, name, file) {
  const waiting = page.waitForEvent('download');
  await page.evaluate(({ expression, name }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(window[expression]);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }, { expression, name });
  await (await waiting).saveAs(file);
}

export async function captureSuite(suite, { out }) {
  const video = path.join(out, 'volta.webm'), wav = path.join(out, 'audio-volta.wav');
  fs.rmSync(video, { force: true });
  fs.rmSync(wav, { force: true });
  const session = await open({ query: '?quality=high&time=golden', gesture: true });
  const { page } = session;
  try {
    await waitScreen(page, 'menu');
    await page.keyboard.press('ArrowDown'); // real gestures: unlock Web Audio
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(() => window.__game.audio.stats().state === 'running', null, { timeout: 15000 });
    // the longest straight after the woods start: where the player will slip up
    const straight = await page.evaluate(() => {
      const track = window.__game.world.track, z4 = track.zones[3];
      let best = { s: z4.s0, length: 0 }, run = null;
      for (let k = 0; k < track.deltaS(z4.s0, z4.s1); k += 2) {
        const s = track.wrapS(z4.s0 + k);
        if (Math.abs(track.at(s).curv) < 0.004) {
          run ||= { s, length: 0 };
          run.length += 2;
          if (run.length > best.length) best = { ...run };
        } else run = null;
      }
      return best;
    });
    await page.evaluate(async () => {
      const g = window.__game;
      g.state.autopilot = true;
      g.game.startRace({ intro: false });
      await g.audio.startCapture();
    });
    await page.evaluate(startRecording);

    let mistake = false;
    const deadline = Date.now() + 360000;
    for (;;) {
      const now = await page.evaluate(() => {
        const g = window.__game, me = g.race.player;
        return { laps: me.lapTimes.length, lap: me.lap, s: me.car.s, t: g.race.time, v: me.car.speed };
      });
      if (now.laps >= 1) break;
      if (Date.now() > deadline) throw new Error(`no full lap after 6 minutes (${JSON.stringify(now)})`);
      const ahead = await page.evaluate(({ from, s }) => window.__game.world.track.deltaS(from, s), { from: straight.s, s: now.s });
      if (!mistake && now.lap === 1 && ahead >= 0 && ahead < 20) {
        mistake = true;
        await page.evaluate(() => { window.__game.state.autopilot = false; });
        await page.keyboard.down('KeyW');
        await page.keyboard.down('KeyD');
        await page.waitForTimeout(700);
        await page.keyboard.up('KeyD');
        await page.keyboard.down('KeyA');
        await page.waitForTimeout(600);
        await page.keyboard.up('KeyA');
        await page.keyboard.up('KeyW');
        await page.evaluate(() => { window.__game.state.autopilot = true; });
        suite.log(`scripted slip on the straight at s ${straight.s.toFixed(0)} (${now.t.toFixed(1)} s race time)`);
      }
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(2000);

    const race = await page.evaluate(() => ({ lap: window.__game.race.player.lapTimes[0], position: window.__game.race.player.position, mode: window.__game.chase.mode }));
    const sound = await page.evaluate(async () => {
      const result = await window.__game.audio.stopCapture();
      window.__wav = result.blob;
      return { peakDb: result.peakDb, seconds: result.seconds, events: result.events, stats: window.__game.audio.stats() };
    });
    const clip = await page.evaluate(async () => {
      const r = await window.__recording.stop();
      window.__video = r.blob;
      return { seconds: r.seconds, fps: r.fps, bytes: r.blob.size };
    });
    const probe = await page.evaluate(probeVideo, await page.evaluateHandle(() => window.__video));
    await download(page, '__video', 'volta.webm', video);
    await download(page, '__wav', 'audio-volta.wav', wav);

    const first = {};
    for (const [label, match] of Object.entries(REQUIRED)) {
      const e = sound.events.find(match);
      first[label] = e ? clock(e.at) : null;
    }
    suite.data = {
      lapSeconds: +race.lap.toFixed(2), position: race.position, camera: race.mode,
      video: { ...probe, recordedSeconds: +clip.seconds.toFixed(1), drawnFps: +clip.fps.toFixed(1), mb: +(clip.bytes / 1048576).toFixed(1) },
      audio: { peakDb: +sound.peakDb.toFixed(2), seconds: +sound.seconds.toFixed(1), peakVoices: sound.stats.peakVoices, events: sound.events.length, first }
    };
    suite.check('video holds a complete lap with five AI cars, chase camera, with sound', race.mode === 'chase' && probe.duration >= race.lap && probe.audioBytes > 0 && probe.width === 1280,
      `lap ${race.lap.toFixed(2)} s, video ${probe.duration.toFixed(1)} s at ${probe.width}x${probe.height}, ${(clip.bytes / 1048576).toFixed(0)} MB`);
    suite.check('master audio captured from the live graph', sound.seconds >= race.lap && fs.statSync(wav).size > 44 + 48000 * 4 * race.lap * 0.9, `${sound.seconds.toFixed(1)} s, ${(fs.statSync(wav).size / 1048576).toFixed(1)} MB WAV`);
    suite.check('master peak at or below -1.0 dBFS', sound.peakDb <= -1 && sound.peakDb > -30, `${sound.peakDb.toFixed(2)} dBFS`);
    const missing = Object.entries(first).filter(([, t]) => !t).map(([k]) => k);
    suite.check('the lap holds shift, nitro, slip, impact, bridge and pass-by', !missing.length, missing.length ? `missing ${missing.join(', ')}` : Object.entries(first).map(([k, t]) => `${k} ${t}`).join(', '));
    suite.check('no console errors and no external requests', !session.problems.length && !session.external.length, [...session.problems, ...session.external].slice(0, 4).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
