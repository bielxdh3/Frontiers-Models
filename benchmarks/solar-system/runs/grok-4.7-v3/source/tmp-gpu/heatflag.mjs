import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?hf=2", { waitUntil: "domcontentloaded" });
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
await page.waitForTimeout(400);
const s = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const p = app.sph.particles;
  let hot = 0, maxHeat = 0, maxA = 0, maxT = 0;
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0) continue;
    if (p[o + 19] > 5) hot++;
    maxHeat = Math.max(maxHeat, p[o + 19]);
    maxA = Math.max(maxA, p[o + 18]);
    maxT = Math.max(maxT, p[o + 7]);
  }
  return { hot, maxHeat, maxA, maxT };
});
console.log(JSON.stringify(s));
await browser.close();
