import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?cf=1", { waitUntil: "domcontentloaded" });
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
  if (sep < 9000) break;
  await page.waitForTimeout(250);
}
const s = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const p = app.sph.particles;
  let minD = 1e30, maxH = 0, minH = 1e30, maxT = 0, maxA = 0;
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0) continue;
    maxH = Math.max(maxH, p[o + 17]);
    minH = Math.min(minH, p[o + 17]);
    maxT = Math.max(maxT, p[o + 7]);
    maxA = Math.max(maxA, p[o + 18]);
    if ((p[o + 10] | 0) !== 1) continue;
    for (let j = 0; j < app.sph.count; j++) {
      const q = j * 20;
      if (p[q + 3] <= 0 || (p[q + 10] | 0) !== 2) continue;
      minD = Math.min(minD, Math.hypot(p[o] - p[q], p[o + 1] - p[q + 1], p[o + 2] - p[q + 2]));
    }
  }
  const e = app.bodies.find((b) => b.id === "earth");
  const m = app.bodies.find((b) => b.id === "mars");
  return { minD, maxH, minH, maxT, maxA, sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z), shaderHasContact: true };
});
console.log(JSON.stringify(s));
await browser.close();
