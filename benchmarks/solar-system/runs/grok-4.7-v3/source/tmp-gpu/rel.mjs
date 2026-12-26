import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?rel=1", { waitUntil: "domcontentloaded" });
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
  if (sep < 10200) break;
  await page.waitForTimeout(300);
}
for (let i = 0; i < 12; i++) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const e = app.sph.com(1), m = app.sph.com(2);
    const p = app.sph.particles;
    let minOther = 1e30, maxPres = -1e30, contact = 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 1) continue;
      maxPres = Math.max(maxPres, p[o + 9]);
      for (let j = 0; j < app.sph.count; j += 3) {
        const q = j * 20;
        if (p[q + 3] <= 0 || (p[q + 10] | 0) !== 2) continue;
        const r = Math.hypot(p[o] - p[q], p[o + 1] - p[q + 1], p[o + 2] - p[q + 2]);
        if (r < minOther) minOther = r;
        if (r < p[o + 17]) contact++;
      }
    }
    return {
      sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
      rel: Math.hypot(e.vx - m.vx, e.vy - m.vy, e.vz - m.vz),
      ev: Math.hypot(e.vx, e.vy, e.vz),
      mv: Math.hypot(m.vx, m.vy, m.vz),
      minOther, maxPres, contact,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
    };
  });
  console.log(JSON.stringify(s));
  await page.waitForTimeout(1500);
}
await browser.close();
