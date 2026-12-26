import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=15", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='slow']");
await page.waitForTimeout(1500);
const s = await page.evaluate(() => {
  const app = window.__orbit;
  const mesh = app.view.particleMesh;
  const c = mesh.instanceColor;
  return {
    count: mesh.count,
    has: !!c,
    sample: c ? [c.array[0], c.array[1], c.array[2], c.array[3], c.array[4], c.array[5]] : null,
    mat: mesh.material.type,
    vertexColors: mesh.material.vertexColors,
    body0: app.bodies[0]?.color,
    id0: app.sph.particles[10],
  };
});
console.log(JSON.stringify(s));
await browser.close();
