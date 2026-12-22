// Confirms that the test browser exposes a real hardware WebGPU adapter.
import { chromium } from 'playwright-core';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from './serve.mjs';

const dir = mkdtempSync(join(tmpdir(), 'orb-gpu-'));
writeFileSync(join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><body>gpu check</body>');
const server = await startServer(dir, 5199);
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1400,900'] });
const page = await browser.newPage();
await page.goto('http://localhost:5199/');
const info = await page.evaluate(async () => {
  if (!navigator.gpu) return { error: 'no navigator.gpu' };
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return { error: 'no adapter' };
  const i = adapter.info || {};
  const l = adapter.limits;
  return {
    vendor: i.vendor, architecture: i.architecture, device: i.device, description: i.description,
    fallback: adapter.isFallbackAdapter ?? i.isFallbackAdapter,
    features: [...adapter.features],
    limits: {
      maxBufferSize: l.maxBufferSize, maxStorageBufferBindingSize: l.maxStorageBufferBindingSize,
      maxStorageBuffersPerShaderStage: l.maxStorageBuffersPerShaderStage,
      maxComputeInvocationsPerWorkgroup: l.maxComputeInvocationsPerWorkgroup,
      maxComputeWorkgroupStorageSize: l.maxComputeWorkgroupStorageSize,
      maxTextureDimension2D: l.maxTextureDimension2D,
      maxColorAttachmentBytesPerSample: l.maxColorAttachmentBytesPerSample,
    },
  };
});
console.log(JSON.stringify(info, null, 2));
console.log('browser', browser.version());
await browser.close();
server.close();
