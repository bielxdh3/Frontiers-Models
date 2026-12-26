import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?cpu=1", { waitUntil: "domcontentloaded" });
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
  if (sep < 8600) break;
  await page.waitForTimeout(250);
}
const s = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const p = app.sph.particles;
  let best = 0, bestH = -1;
  for (let i = 0; i < app.sph.count; i++) {
    if (p[i * 20 + 19] > bestH) { bestH = p[i * 20 + 19]; best = i; }
  }
  const o = best * 20;
  let ax = 0, ay = 0, az = 0, n = 0, maxClose = 0;
  for (let j = 0; j < app.sph.count; j++) {
    const q = j * 20;
    if (j === best || p[q + 3] <= 0) continue;
    if ((p[q + 10] | 0) === (p[o + 10] | 0)) continue;
    const dx = p[q] - p[o], dy = p[q + 1] - p[o + 1], dz = p[q + 2] - p[o + 2];
    const r = Math.hypot(dx, dy, dz) || 1e-6;
    const hij = Math.max(p[o + 17], p[q + 17]);
    if (r >= hij * 0.78) continue;
    n++;
    const dir = [dx / r, dy / r, dz / r];
    const closing = (p[q + 4] - p[o + 4]) * dir[0] + (p[q + 5] - p[o + 5]) * dir[1] + (p[q + 6] - p[o + 6]) * dir[2];
    const closingIn = Math.max(0, -closing);
    maxClose = Math.max(maxClose, closingIn);
    const mag = (hij * 0.78 - r) * 0.08 + closingIn / 0.22 * 0.52;
    ax -= dir[0] * mag; ay -= dir[1] * mag; az -= dir[2] * mag;
  }
  return {
    bestH, pad1: p[o + 18], body: p[o + 10], n, maxClose,
    expect: Math.hypot(ax, ay, az),
    v: [p[o + 4], p[o + 5], p[o + 6]],
  };
});
console.log(JSON.stringify(s));
await browser.close();
