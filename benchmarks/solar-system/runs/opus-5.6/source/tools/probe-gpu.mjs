// Section 1.3 of the brief: prove a real hardware WebGPU adapter before anything else.
import { chromium } from 'playwright';
import http from 'node:http';

const server = http.createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><title>probe</title>'); });
await new Promise(r => server.listen(4999, '127.0.0.1', r));

for (const channel of ['chrome', 'msedge']) {
  const browser = await chromium.launch({ channel, headless: false, args: ['--force_high_performance_gpu'] });
  const page = await browser.newPage();
  await page.goto('http://localhost:4999/');
  const info = await page.evaluate(async () => {
    if (!navigator.gpu) return { gpu: false };
    const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!a) return { gpu: true, adapter: null };
    const i = a.info;
    const L = a.limits;
    const keys = ['maxTextureDimension2D','maxTextureDimension3D','maxStorageBufferBindingSize','maxBufferSize','maxStorageBuffersPerShaderStage','maxStorageTexturesPerShaderStage','maxSampledTexturesPerShaderStage','maxSamplersPerShaderStage','maxComputeWorkgroupStorageSize','maxComputeInvocationsPerWorkgroup','maxComputeWorkgroupSizeX','maxColorAttachments','maxColorAttachmentBytesPerSample','maxBindGroups','maxInterStageShaderVariables','maxUniformBufferBindingSize'];
    return {
      ua: navigator.userAgent, vendor: i.vendor, architecture: i.architecture, device: i.device, description: i.description,
      isFallback: i.isFallbackAdapter, subgroup: [i.subgroupMinSize, i.subgroupMaxSize],
      features: [...a.features], limits: Object.fromEntries(keys.map(k => [k, L[k]])),
      wgsl: [...navigator.gpu.wgslLanguageFeatures], format: navigator.gpu.getPreferredCanvasFormat(),
    };
  });
  console.log(channel, JSON.stringify(info, null, 1));
  await browser.close();
}
server.close();
