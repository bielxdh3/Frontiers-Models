import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=24", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='slow']");
const sample = async (label) => {
  await page.waitForTimeout(400);
  const info = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    let min = 1e9, max = -1e9, sum = 0, n = 0;
    for (let i = 0; i < app.sph.count; i++) {
      const t = app.sph.particles[i * 20 + 7];
      min = Math.min(min, t); max = Math.max(max, t); sum += t; n++;
    }
    const earth = app.bodies.find((b) => b.id === "earth");
    return { n, min, max, avg: sum / Math.max(1, n), def: earth?.deformed, rms: app.sph.radiusRms(1), rest: earth?.restRms, particles: earth?.particles };
  });
  console.log(label, JSON.stringify(info));
};
await sample("t0");
await page.waitForTimeout(2000);
await sample("t2");
await browser.close();
