import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=13", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='slow']");
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(2000);
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    let px = 0, py = 0, pz = 0, mass = 0, vmax = 0;
    for (let n = 0; n < app.sph.count; n++) {
      const o = n * 20;
      const m = app.sph.particles[o + 3];
      px += app.sph.particles[o + 4] * m;
      py += app.sph.particles[o + 5] * m;
      pz += app.sph.particles[o + 6] * m;
      mass += m;
      vmax = Math.max(vmax, Math.hypot(app.sph.particles[o + 4], app.sph.particles[o + 5], app.sph.particles[o + 6]));
    }
    return { vx: px / mass, vmax, origin: app.sph.origin, count: app.sph.count };
  });
  console.log(i, JSON.stringify(s));
}
await browser.close();
