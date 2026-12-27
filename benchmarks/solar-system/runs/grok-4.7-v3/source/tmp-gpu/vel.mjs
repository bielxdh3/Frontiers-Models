import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=26", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='slow']");
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(800);
  const info = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const com = (id) => app.sph.com(id);
    return {
      sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z),
      ev: [earth.vx, earth.vy, earth.vz],
      mv: [mars.vx, mars.vy, mars.vz],
      ep: earth.particles, mp: mars.particles,
      ecom: com(1), mcom: com(2),
      requested: app.clock.requested, achieved: app.clock.achieved, paused: app.clock.paused,
      slow: app.contactSlow,
    };
  });
  console.log(i, JSON.stringify(info));
}
await browser.close();
