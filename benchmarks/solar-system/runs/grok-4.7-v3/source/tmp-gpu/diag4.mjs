import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=4", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="slow"]');

async function sample() {
  return page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    let maxT = 0, live = 0, far = 0;
    const c = app.sph.com(1);
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, p[o + 7]);
      if ((p[o + 10] | 0) === 1) {
        const r = Math.hypot(p[o] + app.sph.origin.x - c.x, p[o + 1] + app.sph.origin.y - c.y, p[o + 2] + app.sph.origin.z - c.z);
        if (r > 9000) far++;
      }
    }
    return {
      sep: earth && mars ? Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z) : null,
      live, maxT, far,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      achieved: app.achieved,
      def: !!(earth?.deformed || mars?.deformed),
      fps: app.fps,
    };
  });
}

const t0 = Date.now();
let hit = false;
while (Date.now() - t0 < 150000) {
  const s = await sample();
  console.log(JSON.stringify(s));
  if (s.sep != null && s.sep < 10000) { hit = true; break; }
  await page.waitForTimeout(600);
}
await page.screenshot({ path: "verification/_contact-now.png" });
if (hit) {
  await page.waitForTimeout(6000);
  console.log("after", JSON.stringify(await sample()));
  await page.screenshot({ path: "verification/_after-now.png" });
  await page.keyboard.press("p");
  await page.waitForTimeout(200);
  await page.screenshot({ path: "verification/_after-p.png" });
}
await browser.close();
console.log("diag4 done", hit);
