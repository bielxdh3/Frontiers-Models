// How busy are other programs? Total processor time of the machine minus the time of our own browser, which Chromium reports for each of its processes.
import { spawnSync } from 'node:child_process';
import os from 'node:os';

const sleep = ms => new Promise(r => setTimeout(r, ms)), busy = () => os.cpus().reduce((s, c) => s + c.times.user + c.times.nice + c.times.sys + c.times.irq, 0) / 1000;
/** Load of the graphics card in percent while our own page pauses; 0 where nvidia-smi does not exist. */
const graphics = () => { try { const v = parseFloat(String(spawnSync('nvidia-smi', ['--query-gpu=utilization.gpu', '--format=csv,noheader,nounits'], { timeout: 4000 }).stdout)); return Number.isFinite(v) ? v : 0; } catch { return 0; } };
export class LoadMeter {
  constructor(browser) { this.browser = browser; }
  // Windows itself needs 0.8 to 0.95 cores while the game renders without a frame limit (driver, window manager, virus scanner); less while it pauses.
  static LIMIT = 1.25; static CALM = 0.9;
  async own() { this.cdp ??= await this.browser.newBrowserCDPSession(); const r = await this.cdp.send('SystemInfo.getProcessInfo'); return new Map(r.processInfo.map(p => [p.id, p.cpuTime])); }
  async start() { this.a = { t: Date.now(), busy: busy(), own: await this.own() }; }
  /** Average number of cores used by other programs since start(). */
  async stop() { const A = this.a, dt = (Date.now() - A.t) / 1000, total = busy() - A.busy, now = await this.own(); let own = 0; for (const [id, t] of now) own += t - (A.own.get(id) ?? 0); return +Math.max(0, (total - own) / dt).toFixed(2); }
  /** Waits until the rest of the machine is calm, at most `budget` ms. Returns the milliseconds spent. */
  async quiet(budget) { const t0 = Date.now(); for (let calm = 0; ;) { let g = 0; await this.start(); for (let i = 0; i < 3; i++) { await sleep(500); g = Math.max(g, graphics()); } calm = await this.stop() < LoadMeter.CALM + 0.15 && g < 12 ? calm + 1 : 0; if (calm >= 2 || Date.now() - t0 > budget) return Date.now() - t0; await sleep(calm ? 200 : 2500); } }
}
