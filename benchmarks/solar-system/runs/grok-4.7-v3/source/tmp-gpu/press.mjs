import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?press=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(150);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(120);
await page.click('[data-sc="slow"]');
const t0 = Date.now();
while (Date.now() - t0 < 120000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 9800) break;
  await page.waitForTimeout(400);
}
const report = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const p = app.sph.particles;
  const n = app.sph.count;
  const mars = app.sph.com(2);
  let best = -1, bestD = 1e30;
  for (let i = 0; i < n; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 1) continue;
    const d = Math.hypot(p[o] + app.sph.origin.x - mars.x, p[o + 1] + app.sph.origin.y - mars.y, p[o + 2] + app.sph.origin.z - mars.z);
    if (d < bestD) { bestD = d; best = i; }
  }
  const o = best * 20;
  const h = p[o + 17];
  let neigh = 0, other = 0, maxPres = -1e30, minPres = 1e30;
  let ax = 0, ay = 0, az = 0;
  const pi = [p[o], p[o + 1], p[o + 2]];
  const di = p[o + 8], presi = p[o + 9];
  for (let j = 0; j < n; j++) {
    if (j === best) continue;
    const q = j * 20;
    if (p[q + 3] <= 0) continue;
    const dx = p[q] - pi[0], dy = p[q + 1] - pi[1], dz = p[q + 2] - pi[2];
    const r = Math.hypot(dx, dy, dz);
    const hij = Math.max(h, p[q + 17]);
    if (r >= hij || r < 1e-5) continue;
    neigh++;
    if ((p[q + 10] | 0) !== 1) other++;
    const grad = -14.323945 / hij ** 6 * (hij - r) ** 2;
    const pair = presi / Math.max(di * di, 1) + p[q + 9] / Math.max(p[q + 8] * p[q + 8], 1);
    const s = p[q + 3] * pair * grad / r;
    ax += dx * s; ay += dy * s; az += dz * s;
    maxPres = Math.max(maxPres, p[q + 9], presi);
    minPres = Math.min(minPres, p[q + 9], presi);
  }
  return {
    sep: Math.hypot(app.bodies[0].x - app.bodies[1].x, app.bodies[0].y - app.bodies[1].y, app.bodies[0].z - app.bodies[1].z),
    hitD: bestD, dens: di, pres: presi, rest: p[o + 16], h, neigh, other,
    acc: Math.hypot(ax, ay, az), maxPres, minPres, temp: p[o + 7],
    stiffHint: 46,
  };
});
console.log(JSON.stringify(report, null, 2));
await browser.close();
