import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?int=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(150);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(120);
await page.click('[data-sc="slow"]');
await page.waitForTimeout(1500);
for (let k = 0; k < 5; k++) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const p = app.sph.particles;
    function stats(id) {
      const c = app.sph.com(id);
      let max = 0, sum = 0, n = 0, maxA = 0;
      for (let i = 0; i < app.sph.count; i++) {
        const o = i * 20;
        if (p[o + 3] <= 0 || (p[o + 10] | 0) !== id) continue;
        const sp = Math.hypot(p[o + 4] - c.vx, p[o + 5] - c.vy, p[o + 6] - c.vz);
        max = Math.max(max, sp); sum += sp; n++;
        maxA = Math.max(maxA, p[o + 18]);
      }
      return { n, max, mean: sum / n, maxA, rms: app.sph.radiusRms(id) };
    }
    return { earth: stats(1), mars: stats(2), sep: Math.hypot(app.bodies[0].x - app.bodies[1].x, app.bodies[0].y - app.bodies[1].y, app.bodies[0].z - app.bodies[1].z) };
  });
  console.log(JSON.stringify(s));
  await page.waitForTimeout(2000);
}
await browser.close();
