import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text()); });
await page.goto("http://127.0.0.1:5173/?diag=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: "verification/_opening-now.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="slow"]');

const t0 = Date.now();
while (Date.now() - t0 < 120000) {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    let maxT = 0, live = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, p[o + 7]);
    }
    return {
      sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z),
      live, maxT,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      n: app.sph.count,
      h: app.sph.h,
      achieved: app.achieved,
      def: earth.deformed || mars.deformed,
    };
  });
  console.log(JSON.stringify(s));
  if (s.sep < 9800) break;
  await page.waitForTimeout(700);
}
await page.screenshot({ path: "verification/_contact-now.png" });
await page.waitForTimeout(5000);
const after = await page.evaluate(async () => {
  const app = window.__orbit;
  await app.sph.download();
  const earth = app.bodies.find((b) => b.id === "earth");
  const mars = app.bodies.find((b) => b.id === "mars");
  let maxT = 0, live = 0, maxR = 0;
  const c = app.sph.com(1);
  const p = app.sph.particles;
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0) continue;
    live++;
    maxT = Math.max(maxT, p[o + 7]);
    const r = Math.hypot(p[o] + app.sph.origin.x - c.x, p[o + 1] + app.sph.origin.y - c.y, p[o + 2] + app.sph.origin.z - c.z);
    maxR = Math.max(maxR, r);
  }
  return { sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z), live, maxT, maxR, earthRms: app.sph.radiusRms(1), marsRms: app.sph.radiusRms(2) };
});
console.log("after", JSON.stringify(after));
await page.screenshot({ path: "verification/_after-now.png" });
await page.keyboard.press("p");
await page.waitForTimeout(250);
await page.screenshot({ path: "verification/_after-p.png" });
await browser.close();
console.log("diag3 done");
