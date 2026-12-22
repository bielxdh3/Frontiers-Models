import { App } from './app/app.ts';
import { Opening } from './app/opening.ts';
import { GpuUnavailable, openGpu } from './gpu/kit.ts';
import { ASSET_COUNT, loadAssets } from './render/assets.ts';
import { Effects } from './render/effects.ts';
import { Extras } from './render/extras.ts';
import { HolePass } from './render/hole.ts';
import { MatterRenderer } from './render/matter.ts';
import { Renderer } from './render/renderer.ts';
import { RingRenderer } from './render/rings.ts';
import { Rings } from './sim/rings.ts';
import { Matter } from './sim/matter.ts';
import { Recorder } from './sim/record.ts';
import { lang, t } from './ui/i18n.ts';
import { Loading, message } from './ui/loading.ts';
import { Ui } from './ui/ui.ts';

document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
// The graphics card can be reset under us: a driver update, a laptop waking up. The app then starts again where the visitor was.
const BACK = 'orbitarium.back';
interface Back { at: number; times: number; sandbox: boolean; body: string | null }
function whenLost(device: GPUDevice, app: App) {
  void device.lost.then((info) => {
    if (info.reason === 'destroyed') return; app.stop(); let last: Back | null = null; try { last = JSON.parse(sessionStorage.getItem(BACK + '.last') ?? 'null'); } catch { /* start counting anew */ } const times = last && Date.now() - last.at < 60000 ? last.times + 1 : 1, b = app.world.byUid(app.selected), back: Back = { at: Date.now(), times, sandbox: app.sandbox !== null, body: b?.id ?? null };
    try { sessionStorage.setItem(BACK, JSON.stringify(back)); sessionStorage.setItem(BACK + '.last', JSON.stringify(back)); } catch { /* then it starts from the beginning */ } message(t('lostTitle'), t(times > 3 ? 'lostOften' : 'lostText')); if (times <= 3) setTimeout(() => location.reload(), 1400);
  });
}
/** Where the visitor was before the card was reset; read once. */
function cameBack(): Back | null { try { const s = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); return s ? JSON.parse(s) : null; } catch { return null; } }

async function boot() {
  const loading = new Loading();
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const gpu = await openGpu();
  gpu.device.addEventListener('uncapturederror', (e) => console.error('GPU', (e as GPUUncapturedErrorEvent).error.message));
  const r = new Renderer(gpu, canvas.getContext('webgpu')!); let a = 0, b = 0;
  const shaders = Renderer.pipelineCount + Extras.pipelineCount + MatterRenderer.pipelineCount + Effects.pipelineCount + HolePass.pipelineCount + RingRenderer.pipelineCount + Recorder.pipelineCount, step = () => loading.set(0, ++a / shaders);
  const ex = new Extras(r), matter = new Matter(gpu), mr = new MatterRenderer(r, matter), fx = new Effects(r), holes = new HolePass(r), rings = new Rings(gpu), ringView = new RingRenderer(r, rings), rec = new Recorder(gpu, matter, rings); let c = 0; const settle = () => loading.set(2, ++c / Matter.prepareSteps);
  await Promise.all([r.compile(step).then(() => Promise.all([ex.compile(step), mr.compile(step), fx.compile(step), holes.compile(step), ringView.compile(step), rec.compile(step)])), matter.compile(settle).then(() => matter.prepare(settle)), loadAssets(gpu, r, () => loading.set(1, ++b / ASSET_COUNT))]);
  loading.set(0, 1); loading.set(1, 1); loading.set(2, 1);
  const app = new App(gpu, r, ex, matter, mr, fx, holes, rings, ringView, rec, canvas); app.ui = new Ui(app); app.opening = new Opening(app);
  whenLost(gpu.device, app); const back = cameBack(); if (back) { app.opening.end(true); if (back.sandbox) app.enterSandbox(); const b = back.body ? app.world.byId(back.body) : undefined; if (b) app.visit(b); }
  if (import.meta.env.DEV) (window as unknown as { orb: App }).orb = app;
  app.start(); await document.fonts.ready; requestAnimationFrame(() => requestAnimationFrame(() => loading.finish()));
}
boot().catch((e) => { if (e instanceof GpuUnavailable) message(t('noGpuTitle'), t('noGpuText')); else { console.error(e); message(t('noGpuTitle'), String(e?.message ?? e)); } });
