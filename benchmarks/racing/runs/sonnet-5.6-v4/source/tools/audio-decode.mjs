// Decodes recordings to mono Float32 PCM with Chromium's own audio decoder, so
// the build needs no ffmpeg. Used by build-audio.mjs.
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

export const RATE = 44100;

export async function createDecoder(root) {
  const { listen } = await import(pathToFileURL(path.join(root, 'tools/serve.mjs')).href);
  const { server, url } = await listen(0, root);
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  const page = await browser.newPage();
  await page.goto(`${url}index.html?decode-only`, { waitUntil: 'commit' });
  return {
    /** Mono mix of the file at `relative` (from the project root) at RATE. */
    async decode(relative) {
      const b64 = await page.evaluate(async ([src, rate]) => {
        const bytes = await (await fetch(src)).arrayBuffer();
        const audio = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes);
        const mono = new Float32Array(audio.length);
        for (let c = 0; c < audio.numberOfChannels; c++) {
          const data = audio.getChannelData(c);
          for (let i = 0; i < mono.length; i++) mono[i] += data[i] / audio.numberOfChannels;
        }
        const blob = new Blob([mono.buffer]);
        return await new Promise((done) => {
          const reader = new FileReader();
          reader.onload = () => done(reader.result.slice(reader.result.indexOf(',') + 1));
          reader.readAsDataURL(blob);
        });
      }, [`/${relative}`, RATE]);
      const bytes = Buffer.from(b64, 'base64');
      return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    },
    async close() {
      await browser.close();
      server.close();
    }
  };
}
