// Boot: WebGPU device, loading screen with real progress, then the observatory.

import { createDevice, WebGpuUnavailable, type Gpu } from './gfx/device';
import { Renderer } from './gfx/renderer';
import { App } from './app';
import { loadTemplates } from './physics/library';
import { Matter } from './sandbox/matter';
import { t } from './ui/i18n';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const loading = document.getElementById('loading')!;
const fill = loading.querySelector<HTMLElement>('.fill')!;
const status = loading.querySelector<HTMLElement>('.status')!;

function fail(title: string, body: string): void {
  const el = document.getElementById('fatal')!;
  el.querySelector('h1')!.textContent = title;
  el.querySelector('p')!.textContent = body;
  el.hidden = false;
  loading.classList.add('done');
  document.getElementById('hud')!.classList.add('away');
}

async function boot(): Promise<void> {
  let gpu: Gpu;
  try {
    gpu = await createDevice(() => {
      status.textContent = t('lost');
      loading.classList.remove('done');
      setTimeout(() => location.reload(), 600);
    });
  } catch (err) {
    console.warn(err);
    fail(t('noGpuTitle'), t('noGpuBody'));
    return;
  }
  const renderer = new Renderer(gpu, canvas);
  await renderer.init((f, label) => {
    fill.style.transform = `scaleX(${f * 0.75})`;
    status.textContent = t(label === 'maps' ? 'loadingMaps' : label === 'stars' ? 'loadingStars' : 'loadingShaders');
  });
  status.textContent = t('loadingMatter');
  const matter = new Matter(gpu.device, await loadTemplates(), renderer.matter, gpu.timestamps);
  await matter.init((f) => {
    fill.style.transform = `scaleX(${0.75 + f * 0.25})`;
  });
  await document.fonts.ready;
  const app = new App(canvas, renderer, matter);
  app.start();
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { orbitarium: App }).orbitarium = app;
  // let a couple of frames land before lifting the curtain
  requestAnimationFrame(() => requestAnimationFrame(() => loading.classList.add('done')));
}

boot().catch((err) => {
  console.error(err);
  if (err instanceof WebGpuUnavailable) fail(t('noGpuTitle'), t('noGpuBody'));
  else fail(t('failed'), String(err?.message ?? err));
});
