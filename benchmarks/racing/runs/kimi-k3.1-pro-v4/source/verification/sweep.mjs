import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const launchOptions = {
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
};

export async function auditCapture(input, label = 'capture') {
  const { entropy } = await sharp(input).stats();
  if (!Number.isFinite(entropy) || entropy <= 0.01) throw new Error(`${label} is a flat render`);
  return { entropy };
}

export async function captureAudited(render, label, onRetry = () => {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const input = await render();
    try {
      return { input, audit: await auditCapture(input, `${label} attempt ${attempt}`), attempts: attempt };
    } catch (error) {
      if (attempt === 3) throw error;
      onRetry(attempt, error);
    }
  }
}

export async function withContextLossRetry(operation, onRetry = () => {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { return await operation(); }
    catch (error) {
      if (error.code !== 'WEBGL_CONTEXT_LOST' || attempt === 3) throw error;
      onRetry(attempt, error);
    }
  }
}

export async function captureTrackSweep(page, path, { url, consoleLog = [], resume = false } = {}) {
  await mkdir(path('./sweep/'), { recursive: true });
  const length = await page.evaluate(() => window.racingDebug.world.track.length);
  const count = Math.ceil(length / 25), entries = [], chunkSize = 12;
  let retries = 0, contextRestarts = 0;
  if (resume) {
    try {
      const previous = JSON.parse(await readFile(path('./sweep/index.json'), 'utf8'));
      if (previous.spacingMeters === 25 && previous.count === count && Array.isArray(previous.entries)) {
        while (entries.length < count) {
          const entry = previous.entries[entries.length];
          if (!entry || entry.index !== entries.length || !entry.files?.High || !entry.files?.Low) break;
          await access(path(`./sweep/${entry.files.High}`)); await access(path(`./sweep/${entry.files.Low}`));
          await auditCapture(path(`./sweep/${entry.files.High}`), `Resume High ${entry.index}`);
          await auditCapture(path(`./sweep/${entry.files.Low}`), `Resume Low ${entry.index}`);
          entries.push(entry);
        }
      }
    } catch {}
  }
  const resumeFrom = entries.length;
  if (resumeFrom) console.log(`SWEEP resume ${resumeFrom}/${count} validated positions`);
  const browserType = page.context().browser().browserType();
  await page.close();

  for (let start = resumeFrom; start < count; start += chunkSize) {
    await withContextLossRetry(async () => {
      const browser = await browserType.launch(launchOptions);
      try {
        const worker = await browser.newPage({ viewport: { width: 960, height: 540 } });
        worker.setDefaultTimeout(120000);
        worker.on('console', message => consoleLog.push(`${message.type()}: ${message.text()}`));
        worker.on('pageerror', error => consoleLog.push(`PAGE ERROR: ${error.stack}`));
        await worker.goto(url, { waitUntil: 'networkidle', timeout: 240000 });
        await worker.waitForFunction(() => window.racingDebug?.ready, null, { timeout: 900000 });
        await worker.evaluate(() => window.racingDebug.setRenderEnabled(false));
        await worker.setViewportSize({ width: 480, height: 270 }); await worker.waitForTimeout(250);
        const end = Math.min(start + chunkSize, count);
        for (let index = start; index < end; index++) {
          const s = Math.min(index * 25, length - 0.001), files = {};
          for (const quality of ['High', 'Low']) {
            const filename = `${quality.toLowerCase()}-${String(index).padStart(3, '0')}.png`;
            let capture;
            const audited = await captureAudited(async () => {
              capture = await worker.evaluate(({ s, quality }) => {
                const d = window.racingDebug; d.setRenderEnabled(false); d.setLighting('Golden Hour'); d.setQuality(quality);
                d.resetCar(s, 0); d.setCameraMode('chase'); d.pipeline.camera.fov = 65; d.ui.setScreen('debug');
                d.setRenderEnabled(true); d.step(0);
                const gl = d.renderer.getContext();
                if (gl.isContextLost()) { d.setRenderEnabled(false); return { contextLost: true }; }
                const image = d.renderer.domElement.toDataURL('image/png'); d.setRenderEnabled(false);
                return { zone: d.world.track.frameAt(s).zone, image, contextLost: false };
              }, { s, quality });
              if (capture.contextLost) { const error = new Error(`WebGL context lost at sweep ${index} ${quality}`); error.code = 'WEBGL_CONTEXT_LOST'; throw error; }
              return Buffer.from(capture.image.split(',')[1], 'base64');
            }, `${quality} sweep ${index}`, attempt => { retries++; consoleLog.push(`CAPTURE RETRY ${quality} ${index} attempt ${attempt}`); });
            await writeFile(path(`./sweep/${filename}`), audited.input);
            files[quality] = filename; entries[index] ||= { index, s, zone: capture.zone, files };
          }
          if (index % 20 === 0 || index === count - 1) console.log(`SWEEP ${index + 1}/${count} at ${s.toFixed(0)} m`);
        }
        await writeFile(path('./sweep/index.json'), JSON.stringify({ spacingMeters: 25, count, complete: false, entries }, null, 2));
      } finally {
        await browser.close();
      }
    }, attempt => { contextRestarts++; consoleLog.push(`CHUNK CONTEXT RESTART ${start} attempt ${attempt}`); });
  }

  await writeFile(path('./sweep/index.json'), JSON.stringify({ spacingMeters: 25, count, complete: true, entries }, null, 2));
  const columns = 5, tileWidth = 320, tileHeight = 112, composites = [];
  for (const entry of entries) {
    const left = (entry.index % columns) * tileWidth, top = Math.floor(entry.index / columns) * tileHeight;
    const [high, low] = await Promise.all([
      sharp(path(`./sweep/${entry.files.High}`)).resize(160, 90).png().toBuffer(),
      sharp(path(`./sweep/${entry.files.Low}`)).resize(160, 90).png().toBuffer(),
    ]);
    composites.push({ input: high, left, top: top + 22 }, { input: low, left: left + 160, top: top + 22 });
    const label = `<svg width="${tileWidth}" height="22"><rect width="100%" height="100%" fill="#07141c"/><text x="7" y="15" fill="#f4d7a1" font-family="Arial" font-size="12">${String(entry.index).padStart(3, '0')} · ${entry.s.toFixed(0)} m · ${entry.zone}</text><text x="157" y="15" fill="#9fc6d8" font-family="Arial" font-size="10">HIGH / LOW</text></svg>`;
    composites.push({ input: Buffer.from(label), left, top });
  }
  await sharp({ create: { width: columns * tileWidth, height: Math.ceil(count / columns) * tileHeight, channels: 3, background: '#07141c' } })
    .composite(composites).png().toFile(path('./sweep-sheet.png'));
  return { spacingMeters: 25, count, files: count * 2, auditedFiles: count * 2, invalidFrames: 0, retries, contextRestarts, chunkSize, resumeFrom, sheet: 'sweep-sheet.png', entries };
}
