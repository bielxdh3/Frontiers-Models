// WebGPU device setup. Orbitarium has no fallback renderer: without a WebGPU
// adapter the app shows a message instead.

export interface Gpu {
  adapter: GPUAdapter;
  device: GPUDevice;
  info: GPUAdapterInfo;
  timestamps: boolean;
}

export class WebGpuUnavailable extends Error {}

export async function createDevice(onLost: (reason: string) => void): Promise<Gpu> {
  if (!('gpu' in navigator) || !navigator.gpu) throw new WebGpuUnavailable('no navigator.gpu');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new WebGpuUnavailable('no adapter');

  const limits = adapter.limits;
  const features: GPUFeatureName[] = [];
  const timestamps = adapter.features.has('timestamp-query');
  if (timestamps) features.push('timestamp-query');
  if (adapter.features.has('float32-filterable')) features.push('float32-filterable');

  const device = await adapter.requestDevice({
    requiredFeatures: features,
    requiredLimits: {
      maxStorageBuffersPerShaderStage: Math.min(16, limits.maxStorageBuffersPerShaderStage),
      maxStorageBufferBindingSize: Math.min(1 << 30, limits.maxStorageBufferBindingSize),
      maxBufferSize: Math.min(1 << 30, limits.maxBufferSize),
      maxTextureDimension2D: Math.min(16384, limits.maxTextureDimension2D),
      maxComputeInvocationsPerWorkgroup: Math.min(256, limits.maxComputeInvocationsPerWorkgroup),
      maxComputeWorkgroupStorageSize: Math.min(32768, limits.maxComputeWorkgroupStorageSize),
    },
  });
  if (limits.maxStorageBuffersPerShaderStage < 10) throw new WebGpuUnavailable('adapter limits too small');

  device.lost.then((info) => {
    if (info.reason !== 'destroyed') onLost(info.message || 'device lost');
  });
  device.addEventListener('uncapturederror', (e) => {
    // Surfaced in the console so test runs can fail loudly on validation errors.
    console.error('WebGPU error:', (e as GPUUncapturedErrorEvent).error.message);
  });
  return { adapter, device, info: adapter.info, timestamps };
}
