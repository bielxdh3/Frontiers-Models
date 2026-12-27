import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=12", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='slow']");
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(2000);
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    return {
      sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z),
      evx: earth.vx, mvx: mars.vx,
      achieved: app.clock.achieved,
      simTime: app.clock.simTime,
      count: app.sph.count,
      color: !!app.view.particleMesh.instanceColor,
    };
  });
  console.log(i, JSON.stringify(s));
}
await browser.close();
