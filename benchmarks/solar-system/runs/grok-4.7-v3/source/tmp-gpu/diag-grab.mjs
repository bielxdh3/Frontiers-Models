import { chromium } from "playwright";
import fs from "node:fs";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=grab", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(350);
await page.click("#sandbox");
await page.waitForTimeout(300);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    const b = app.bodies.find((x) => x.id === bodyId);
    return {
      x: (p.x * 0.5 + 0.5) * innerWidth,
      y: (-p.y * 0.5 + 0.5) * innerHeight,
      z: p.z,
      follow: app.follow,
      flying: app.flying,
      selected: app.selected,
      grab: app.grab?.id ?? null,
      paused: app.clock.paused,
      bx: b?.x, by: b?.y, bz: b?.z,
      vx: b?.vx, vy: b?.vy, vz: b?.vz,
      yaw: app.yaw, pitch: app.pitch, dist: app.dist,
      userCamera: app.userCamera,
    };
  }, id);
}

async function flyTo(id) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const p = await screenOf(id);
    if (!p) return null;
    await page.mouse.dblclick(p.x, p.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 9000) {
      const s = await screenOf(id);
      if (s && s.follow === id && !s.flying) return s;
      await page.waitForTimeout(180);
    }
  }
  return screenOf(id);
}

const arrived = await flyTo("earth");
console.log("arrived", arrived);
await page.mouse.move(960, 540);
for (let i = 0; i < 10; i++) {
  const moon = await screenOf("moon");
  if (moon && moon.z < 1 && moon.x > 180 && moon.x < 1740 && moon.y > 160 && moon.y < 860) break;
  await page.mouse.wheel(0, 320);
  await page.waitForTimeout(80);
}
const earth = await screenOf("earth");
const moon = await screenOf("moon");
console.log("before", { earth, moon });
await page.screenshot({ path: "tmp-gpu/grab-before.png" });

await page.mouse.move(earth.x, earth.y);
await page.mouse.down();
const downState = await page.evaluate(() => {
  const app = window.__orbit;
  return {
    selected: app.selected,
    pick: app.pickBody()?.id ?? null,
    pointer: { ...app.pointer },
    tool: app.tool,
    mode: app.mode,
  };
});
console.log("down", downState);
await page.mouse.move(earth.x + 40, earth.y - 20, { steps: 6 });
const mid = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.id === "earth");
  const w = app.cursorWorld();
  return {
    grab: app.grab,
    dragged: app.pointer.dragged,
    paused: app.clock.paused,
    selected: app.selected,
    pick: app.pickBody()?.id ?? null,
    earth: { x: e.x, y: e.y, z: e.z },
    cursor: w ? { x: w.x, y: w.y, z: w.z } : null,
    yaw: app.yaw,
    userCamera: app.userCamera,
  };
});
console.log("mid", mid);
await page.screenshot({ path: "tmp-gpu/grab-mid.png" });
const destX = moon && moon.z < 1 ? moon.x : earth.x + 280;
const destY = moon && moon.z < 1 ? moon.y : earth.y - 30;
await page.mouse.move(destX, destY, { steps: 18 });
const late = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.id === "earth");
  const m = app.bodies.find((b) => b.id === "moon");
  return {
    grab: app.grab?.id ?? null,
    paused: app.clock.paused,
    earth: { x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz },
    moon: { x: m.x, y: m.y, z: m.z },
    distEM: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    yaw: app.yaw,
  };
});
console.log("late", late);
await page.screenshot({ path: "tmp-gpu/grab-late.png" });
await page.mouse.up();
await page.waitForTimeout(400);
const after = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.id === "earth");
  const m = app.bodies.find((b) => b.id === "moon");
  return {
    grab: app.grab,
    paused: app.clock.paused,
    earthV: { vx: e.vx, vy: e.vy, vz: e.vz, speed: Math.hypot(e.vx, e.vy, e.vz) },
    distEM: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    follow: app.follow,
    userCamera: app.userCamera,
  };
});
console.log("after", after);
await page.waitForTimeout(2500);
await page.screenshot({ path: "tmp-gpu/grab-after.png" });
const later = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.id === "earth");
  const m = app.bodies.find((b) => b.id === "moon");
  return {
    distEM: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    earthV: Math.hypot(e.vx, e.vy, e.vz),
    particles: app.sph.count,
    paused: app.clock.paused,
  };
});
console.log("later", later);
await browser.close();
console.log("done", fs.existsSync("tmp-gpu/grab-after.png"));
