import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?rel=2", { waitUntil: "domcontentloaded" });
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
for (let i = 0; i < 16; i++) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const e = app.sph.com(1), m = app.sph.com(2);
    let maxA = 0, far = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      maxA = Math.max(maxA, p[o + 18]);
    }
    const c = e;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 1) continue;
      const r = Math.hypot(p[o] + app.sph.origin.x - c.x, p[o + 1] + app.sph.origin.y - c.y, p[o + 2] + app.sph.origin.z - c.z);
      if (r > 9000) far++;
    }
    return {
      sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
      rel: Math.hypot(e.vx - m.vx, e.vy - m.vy, e.vz - m.vz),
      maxA, far,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      fps: Math.round(app.fps),
    };
  });
  console.log(JSON.stringify(s));
  if (i === 2) await page.screenshot({ path: "verification/_contact-now.png" });
  if (i === 8) await page.screenshot({ path: "verification/_after-now.png" });
  await page.waitForTimeout(1200);
}
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "verification/_after-p.png" });
await browser.close();
