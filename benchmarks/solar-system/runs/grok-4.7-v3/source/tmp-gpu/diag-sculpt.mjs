import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?sculpt=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(700, 320);
await page.mouse.down();
await page.mouse.move(1220, 320, { steps: 10 });
await page.mouse.move(1220, 740, { steps: 10 });
await page.mouse.move(700, 740, { steps: 10 });
await page.mouse.move(700, 320, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(300);
const info = await page.evaluate(() => {
  const app = window.__orbit;
  const p = app.sph.particles;
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    minx = Math.min(minx, p[o]); maxx = Math.max(maxx, p[o]);
    miny = Math.min(miny, p[o + 1]); maxy = Math.max(maxy, p[o + 1]);
  }
  return {
    count: app.sph.count,
    dist: app.dist,
    cam: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z },
    target: { x: app.camTarget.x, y: app.camTarget.y, z: app.camTarget.z },
    origin: app.sph.origin,
    h: app.sph.h,
    span: { minx, maxx, miny, maxy },
    groups: [...app.view.particleGroups.values()].map((m) => m.count),
    tool: app.tool,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
