import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?sp=1", { waitUntil: "domcontentloaded" });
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
while (Date.now() - t0 < 140000) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const e = app.sph.com(1), m = app.sph.com(2);
    const p = app.sph.particles;
    let kicked = 0, maxRel = 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 2) continue;
      const rel = Math.hypot(p[o + 4] - m.vx, p[o + 5] - m.vy, p[o + 6] - m.vz);
      maxRel = Math.max(maxRel, rel);
      if (rel > 2) kicked++;
    }
    return { sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z), marsV: Math.hypot(m.vx, m.vy, m.vz), kicked, maxRel, marsRms: app.sph.radiusRms(2) };
  });
  console.log(JSON.stringify(s));
  if (s.sep < 7800) break;
  await page.waitForTimeout(800);
}
await page.screenshot({ path: "verification/_after-now.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "verification/_after-p.png" });
await browser.close();
