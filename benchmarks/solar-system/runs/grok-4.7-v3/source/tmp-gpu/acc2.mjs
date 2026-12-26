import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?acc=2", { waitUntil: "domcontentloaded" });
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
  if (sep < 9700) break;
  await page.waitForTimeout(250);
}
for (let k = 0; k < 6; k++) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const p = app.sph.particles;
    const m = app.sph.com(2);
    let best = -1, bestD = 1e30;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 2) continue;
      let minD = 1e30;
      for (let j = 0; j < app.sph.count; j += 2) {
        const q = j * 20;
        if (p[q + 3] <= 0 || (p[q + 10] | 0) !== 1) continue;
        minD = Math.min(minD, Math.hypot(p[o] - p[q], p[o + 1] - p[q + 1], p[o + 2] - p[q + 2]));
      }
      if (minD < bestD) { bestD = minD; best = i; }
    }
    const o = best * 20;
    const e = app.sph.com(1);
    return {
      minD: bestD,
      acc: p[o + 18],
      pres: p[o + 9],
      dens: p[o + 8],
      speed: Math.hypot(p[o + 4], p[o + 5], p[o + 6]),
      relCom: Math.hypot(p[o + 4] - m.vx, p[o + 5] - m.vy, p[o + 6] - m.vz),
      marsV: Math.hypot(m.vx, m.vy, m.vz),
      sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
      temp: p[o + 7],
    };
  });
  console.log(JSON.stringify(s));
  await page.waitForTimeout(700);
}
await browser.close();
