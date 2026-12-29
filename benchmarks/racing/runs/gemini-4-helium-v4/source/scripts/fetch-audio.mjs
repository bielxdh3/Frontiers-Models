import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, 'public', 'assets', 'audio');
const TMP_DIR = path.join(ROOT, '.tmp-assets');
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const items = [
  // Engine loops (6 constant-RPM seamless WAV loops by domasx2, CC0)
  { url: 'https://opengameart.org/sites/default/files/loop_0.wav', dest: 'engine_a_0.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 0 (idle)' },
  { url: 'https://opengameart.org/sites/default/files/loop_1_0.wav', dest: 'engine_a_1.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 1 (low)' },
  { url: 'https://opengameart.org/sites/default/files/loop_2_0.wav', dest: 'engine_a_2.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 2 (low-mid)' },
  { url: 'https://opengameart.org/sites/default/files/loop_3_0.wav', dest: 'engine_a_3.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 3 (mid)' },
  { url: 'https://opengameart.org/sites/default/files/loop_4_0.wav', dest: 'engine_a_4.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 4 (high)' },
  { url: 'https://opengameart.org/sites/default/files/loop_5_0.wav', dest: 'engine_a_5.wav', src: 'OpenGameArt (racing-car-engine-sound-loops by domasx2)', page: 'https://opengameart.org/content/racing-car-engine-sound-loops', note: 'Stationary RPM engine loop band 5 (redline)' },
  // Ambience & SFX (all CC0)
  { url: 'https://opengameart.org/sites/default/files/wind1.wav', dest: 'wind.wav', src: 'OpenGameArt (wind1 by Luke.RUSTLTD)', page: 'https://opengameart.org/content/wind1', note: 'Coastal wind ambience & speed rush' },
  { url: 'https://opengameart.org/sites/default/files/wind%20woosh%20loop.ogg', dest: 'whoosh_loop.ogg', src: 'OpenGameArt (wind whoosh loop)', page: 'https://opengameart.org/content/wind-whoosh-loop', note: 'High-speed wind / nitro induction whoosh loop' },
  { url: 'https://opengameart.org/sites/default/files/crickets_1.mp3', dest: 'crickets.mp3', src: 'OpenGameArt (Crickets Ambient Noise by Wolfgang)', page: 'https://opengameart.org/content/crickets-ambient-noise-loopable', note: 'Night ambience crickets loop' },
  { url: 'https://opengameart.org/sites/default/files/wave_01_cc0-18363__jasinski__alkaibeach.flac', dest: 'ocean_waves.flac', src: 'OpenGameArt (Beach Ocean Waves / Freesound 18363 jasinski)', page: 'https://opengameart.org/content/beach-ocean-waves', note: 'Z1 ocean surf ambience' },
  { url: 'https://opengameart.org/sites/default/files/birds-isaiah658_0.ogg', dest: 'birds.ogg', src: 'OpenGameArt (Ambient Bird Sounds by isaiah658)', page: 'https://opengameart.org/content/ambient-bird-sounds', note: 'Z4 daytime forest birds ambience' },
  { url: 'https://opengameart.org/sites/default/files/qubodup-crash.ogg', dest: 'crash.ogg', src: 'OpenGameArt (Crash Collision by qubodup)', page: 'https://opengameart.org/content/crash-collision', note: 'Car/barrier collision impact' },
  { url: 'https://opengameart.org/sites/default/files/countdown.ogg', dest: 'countdown.ogg', src: 'OpenGameArt (Race Start Countdown)', page: 'https://opengameart.org/content/race-start-countdown', note: 'Race start countdown audio' },
  { url: 'https://opengameart.org/sites/default/files/deep_rumble.ogg', dest: 'rumble.ogg', src: 'OpenGameArt (underwater or space engine rumble)', page: 'https://opengameart.org/content/underwater-or-space-engine-rumble', note: 'Rolling resonance / sub-rumble / bridge layer' },
  // Inspect zips
  { url: 'https://opengameart.org/sites/default/files/car_sound_effects_pack.zip', dest: null, tmp: 'car_pack.zip', src: 'OpenGameArt (Car Sound Effects Pack)', page: 'https://opengameart.org/content/car-sound-effects-pack-low-quality', note: 'Extra CC0 car SFX inspection' },
  { url: 'https://opengameart.org/sites/default/files/scrapes.zip', dest: null, tmp: 'scrapes.zip', src: 'OpenGameArt (Scrapes)', page: 'https://opengameart.org/content/scrapes', note: 'Guardrail scrape SFX inspection' },
];

const licenses = [];

for (const it of items) {
  const out = it.dest ? path.join(AUDIO_DIR, it.dest) : path.join(TMP_DIR, it.tmp);
  if (!fs.existsSync(out) || fs.statSync(out).size < 500) {
    const r = await fetch(it.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) {
      console.log(`FAIL ${it.url}: HTTP ${r.status}`);
      continue;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(out, buf);
    console.log(`  downloaded ${path.relative(ROOT, out)} (${(buf.length / 1024).toFixed(0)} KB)`);
  }
  if (it.dest) {
    licenses.push({
      file: `assets/audio/${it.dest}`,
      source: it.src,
      url: it.page,
      license: 'CC0 1.0 Universal',
      usage: it.note,
    });
  }
}

for (const z of ['car_pack.zip', 'scrapes.zip']) {
  const zp = path.join(TMP_DIR, z);
  const ed = path.join(TMP_DIR, z.replace('.zip', ''));
  if (fs.existsSync(zp) && !fs.existsSync(ed)) {
    fs.mkdirSync(ed, { recursive: true });
    execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Path '${zp}' -DestinationPath '${ed}' -Force`]);
  }
  if (fs.existsSync(ed)) {
    const list = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else list.push(path.relative(ed, p) + ` (${Math.round(fs.statSync(p).size / 1024)}KB)`);
      }
    };
    walk(ed);
    console.log(`ZIP ${z}:`, list.join(', '));
  }
}

fs.writeFileSync(path.join(ROOT, 'scripts', 'audio-licenses.json'), JSON.stringify(licenses, null, 2));
console.log('DONE audio fetch!');
