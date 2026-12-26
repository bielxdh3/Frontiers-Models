import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?pairs=1", { waitUntil: "domcontentloaded" });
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
  let pairs = 0, marsHit = 0, maxA = 0;
  const hit = new Set();
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 2) continue;
    maxA = Math.max(maxA, p[o + 18]);
    let local = 0;
    for (let j = 0; j < app.sph.count; j++) {
      const q = j * 20;
      if (p[q + 3] <= 0 || (p[q + 10] | 0) !== 1) continue;
      const r = Math.hypot(p[o] - p[q], p[o + 1] - p[q + 1], p[o + 2] - p[q + 2]);
      const hij = Math.max(p[o + 17], p[q + 17]);
      if (r < hij * 0.78) { pairs++; local++; }
    }
    if (local) { marsHit++; hit.add(i); }
  }
  const m = app.sph.com(2);
  return { pairs, marsHit, maxA, marsV: Math.hypot(m.vx, m.vy, m.vz), hMars: p[20 * 7800 + 17] };
});
console.log(JSON.stringify(s));
await browser.close();
