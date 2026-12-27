import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?force=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(150);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(120);
await page.click('[data-sc="slow"]');

const t0 = Date.now();
while (Date.now() - t0 < 80000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 10500) break;
  await page.waitForTimeout(400);
}

const report = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const p = app.sph.particles;
  const n = app.sph.count;
  const h0 = app.sph.h;
  // Pick an Earth particle closest to Mars COM and a Mars particle closest to Earth COM.
  const earth = app.sph.com(1);
  const mars = app.sph.com(2);
  function nearest(body, tx, ty, tz) {
    let best = -1, bestD = 1e30;
    for (let i = 0; i < n; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== body) continue;
      const d = Math.hypot(p[o] + app.sph.origin.x - tx, p[o + 1] + app.sph.origin.y - ty, p[o + 2] + app.sph.origin.z - tz);
      if (d < bestD) { bestD = d; best = i; }
    }
    return { i: best, d: bestD };
  }
  const eHit = nearest(1, mars.x, mars.y, mars.z);
  const mHit = nearest(2, earth.x, earth.y, earth.z);
  function stats(i) {
    const o = i * 20;
    const pi = [p[o], p[o + 1], p[o + 2]];
    let neigh = 0, other = 0, dens = p[o + 3] * (1.5666815 / h0 ** 9) * (h0 * h0) ** 3;
    let minOther = 1e30;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const q = j * 20;
      if (p[q + 3] <= 0) continue;
      const dx = p[q] - pi[0], dy = p[q + 1] - pi[1], dz = p[q + 2] - pi[2];
      const r = Math.hypot(dx, dy, dz);
      const h = Math.max(p[o + 17], p[q + 17], h0);
      if (r < h) {
        neigh++;
        if ((p[q + 10] | 0) !== (p[o + 10] | 0)) other++;
        const x = h * h - r * r;
        dens += p[q + 3] * (1.5666815 / h ** 9) * x * x * x;
      }
      if ((p[q + 10] | 0) !== (p[o + 10] | 0)) minOther = Math.min(minOther, r);
    }
    return {
      body: p[o + 10], densStored: p[o + 8], densNow: dens, pres: p[o + 9], rest: p[o + 16],
      h: p[o + 17], neigh, other, minOther, temp: p[o + 7],
      v: [p[o + 4], p[o + 5], p[o + 6]],
    };
  }
  return {
    sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z),
    earthHit: stats(eHit.i),
    marsHit: stats(mHit.i),
    eHitD: eHit.d,
    mHitD: mHit.d,
    rest: app.sph.rest.rock,
  };
});
console.log(JSON.stringify(report, null, 2));
await browser.close();
