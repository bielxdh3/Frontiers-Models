import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=grab2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);

async function state() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const screen = (id) => {
      const vis = app.view.visuals.get(id);
      if (!vis) return null;
      const p = vis.group.position.clone().project(app.view.camera);
      return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
    };
    const e = app.bodies.find((b) => b.id === "earth");
    const m = app.bodies.find((b) => b.id === "moon");
    return {
      earth: screen("earth"),
      moon: screen("moon"),
      follow: app.follow,
      grab: app.grab?.id ?? null,
      dist: app.dist,
      distEM: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
      earthV: Math.hypot(e.vx, e.vy, e.vz),
      particles: app.sph.count,
      paused: app.clock.paused,
    };
  });
}

let s = await state();
for (let i = 0; i < 28; i++) {
  s = await state();
  const moon = s.moon;
  if (moon && moon.z < 1 && moon.x > 220 && moon.x < 1700 && moon.y > 180 && moon.y < 860 && s.earth && Math.hypot(moon.x - s.earth.x, moon.y - s.earth.y) > 80) break;
  await page.mouse.move(960, 520);
  await page.mouse.wheel(0, 280);
  await page.waitForTimeout(70);
}
s = await state();
console.log("framed", s);
await page.screenshot({ path: "tmp-gpu/grab2-before.png" });

const earth = s.earth;
const moon = s.moon;
await page.mouse.move(earth.x, earth.y);
await page.mouse.down();
await page.mouse.move(earth.x + 18, earth.y - 10, { steps: 4 });
await page.screenshot({ path: "tmp-gpu/grab2-hold.png" });
const hold = await state();
console.log("hold", hold);
await page.mouse.move(moon.x, moon.y, { steps: 20 });
await page.screenshot({ path: "tmp-gpu/grab2-drag.png" });
const drag = await state();
console.log("drag", drag);
await page.mouse.up();
await page.waitForTimeout(300);
const thrown = await state();
console.log("thrown", thrown);
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
for (let i = 0; i < 18; i++) {
  await page.waitForTimeout(500);
  const now = await state();
  if (i % 3 === 0) console.log("t", i, now.distEM, now.particles, now.earthV);
  if (now.particles > 0 && now.distEM < 20000) break;
}
await page.screenshot({ path: "tmp-gpu/grab2-after.png" });
console.log("final", await state());
await browser.close();
