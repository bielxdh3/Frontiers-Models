import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=grab3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");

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
      selected: app.selected,
      dist: app.dist,
      distEM: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
      moonV: Math.hypot(m.vx, m.vy, m.vz),
      particles: app.sph.count,
      paused: app.clock.paused,
    };
  });
}

const earth0 = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("earth");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.dblclick(earth0.x, earth0.y);
const t0 = Date.now();
while (Date.now() - t0 < 9000) {
  const s = await state();
  if (s.follow === "earth" && !(await page.evaluate(() => window.__orbit.flying))) break;
  await page.waitForTimeout(160);
}

for (let i = 0; i < 22; i++) {
  const s = await state();
  const moon = s.moon;
  const sep = moon && s.earth ? Math.hypot(moon.x - s.earth.x, moon.y - s.earth.y) : 0;
  console.log("zoom", i, "dist", Math.round(s.dist), "sep", Math.round(sep), "moon", moon && { x: Math.round(moon.x), y: Math.round(moon.y), z: moon.z.toFixed(3) });
  if (moon && moon.z < 1 && moon.x > 240 && moon.x < 1680 && moon.y > 180 && moon.y < 860 && sep > 140) break;
  await page.mouse.move(960, 540);
  await page.mouse.wheel(0, 240);
  await page.waitForTimeout(80);
}

let s = await state();
if (!s.moon || s.moon.x < 200 || s.moon.x > 1720 || s.moon.y < 140 || s.moon.y > 900) {
  for (let i = 0; i < 16; i++) {
    s = await state();
    const moon = s.moon;
    if (moon && moon.z < 1 && moon.x > 240 && moon.x < 1680 && moon.y > 180 && moon.y < 860) break;
    await page.mouse.move(960, 520);
    await page.mouse.down({ button: "right" });
    const dx = !moon || moon.x < 960 ? -160 : 160;
    const dy = !moon || moon.y < 520 ? -80 : 80;
    await page.mouse.move(960 + dx, 520 + dy, { steps: 6 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(120);
  }
}

s = await state();
console.log("framed", s);
await page.screenshot({ path: "tmp-gpu/grab3-before.png" });

const moon = s.moon;
const earth = s.earth;
await page.mouse.move(moon.x, moon.y);
await page.mouse.down();
await page.mouse.move(moon.x + 12, moon.y - 8, { steps: 4 });
const hold = await state();
console.log("hold", hold);
await page.screenshot({ path: "tmp-gpu/grab3-hold.png" });
await page.mouse.move(earth.x, earth.y, { steps: 22 });
const drag = await state();
console.log("drag", drag);
await page.screenshot({ path: "tmp-gpu/grab3-drag.png" });
await page.mouse.up();
await page.waitForTimeout(250);
console.log("thrown", await state());
await page.mouse.move(960, 540);
for (let i = 0; i < 6; i++) {
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(50);
}
await page.screenshot({ path: "tmp-gpu/grab3-flight.png" });

for (let i = 0; i < 36; i++) {
  await page.waitForTimeout(500);
  const now = await state();
  if (i % 2 === 0) console.log("t", i, Math.round(now.distEM), now.particles, now.moonV.toFixed(2), now.follow);
  if (now.particles > 0) {
    await page.screenshot({ path: "tmp-gpu/grab3-hit.png" });
    break;
  }
}
await page.waitForTimeout(1800);
await page.screenshot({ path: "tmp-gpu/grab3-after.png" });
console.log("final", await state());
await browser.close();
