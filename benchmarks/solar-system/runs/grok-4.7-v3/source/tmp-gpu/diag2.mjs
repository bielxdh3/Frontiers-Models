import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const missing = [];
page.on("response", (r) => { if (r.status() >= 400) missing.push(r.status() + " " + r.url()); });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="slow"]');

const t0 = Date.now();
let last = null;
while (Date.now() - t0 < 90000) {
  last = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const sep = Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z);
    let maxT = 0, live = 0, maxR = 0, cx = 0, cy = 0, cz = 0, m = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, p[o + 7]);
      if ((p[o + 10] | 0) === 1) { cx += p[o]; cy += p[o + 1]; cz += p[o + 2]; m += p[o + 3]; }
    }
    if (m) { cx /= m; cy /= m; cz /= m; }
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 1) continue;
      maxR = Math.max(maxR, Math.hypot(p[o] - cx, p[o + 1] - cy, p[o + 2] - cz));
    }
    return {
      sep, live, maxT, maxR,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      deformed: earth.deformed || mars.deformed,
      rel: Math.hypot(earth.vx - mars.vx, earth.vy - mars.vy, earth.vz - mars.vz),
      achieved: app.achieved,
    };
  });
  console.log(JSON.stringify(last));
  if (last.sep < 9800) break;
  await page.waitForTimeout(800);
}
await page.screenshot({ path: "verification/_contact-now.png" });
await page.waitForTimeout(4000);
const after = await page.evaluate(async () => {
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
    earthDef: earth.deformed, marsDef: mars.deformed,
  };
});
console.log("after", JSON.stringify(after));
await page.screenshot({ path: "verification/_after-now.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "verification/_after-p.png" });

const cursor = await page.evaluate(() => {
  const app = window.__orbit;
  app.pointer.x = innerWidth / 2;
  app.pointer.y = innerHeight / 2;
  const w = app.cursorWorld();
  const earth = app.bodies.find((b) => b.id === "earth");
  return { w: w && { x: w.x, y: w.y, z: w.z }, earth: earth && { x: earth.x, y: earth.y, z: earth.z }, cam: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z } };
});
console.log("cursor", JSON.stringify(cursor));
console.log("missing", missing.slice(0, 12));
await browser.close();
