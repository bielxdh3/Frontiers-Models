import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: "tmp-gpu/video-diag-throw", size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=throw-video", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(350);
await page.click("#sandbox");
await page.waitForTimeout(300);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(350);
await page.mouse.move(960, 520);
for (let i = 0; i < 10; i++) {
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(40);
}
const tools = page.locator("#hotbar .tool");
await tools.nth(4).click();
await page.waitForTimeout(180);
await page.locator('[data-body="earth"]').click();
await page.mouse.click(780, 540);
await page.waitForTimeout(220);
await page.locator('[data-body="mars"]').click();
await page.mouse.click(1280, 400);
await page.waitForTimeout(280);
await tools.nth(0).click();
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/throwv-before.png" });

const state = async () => page.evaluate(() => {
  const app = window.__orbit;
  const screen = (b) => {
    const vis = app.view.visuals.get(b.id);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  };
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return {
    selected: app.selected,
    grab: app.grab?.id ?? null,
    grabTarget: app.grabTarget,
    follow: app.follow,
    distCam: app.dist,
    particles: app.sph.count,
    paused: app.clock.paused,
    dist: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
    earth: e ? { ...screen(e), xw: e.x, yw: e.y, zw: e.z, def: !!e.deformed } : null,
    mars: m ? { ...screen(m), xw: m.x, yw: m.y, zw: m.z, def: !!m.deformed } : null,
  };
});

let s = await state();
console.log("before", JSON.stringify(s));
await page.mouse.move(s.mars.x, s.mars.y);
await page.mouse.down();
console.log("down", JSON.stringify(await state()));
await page.mouse.move(s.mars.x + 14, s.mars.y - 8, { steps: 5 });
await page.screenshot({ path: "tmp-gpu/throwv-hold.png" });
console.log("hold", JSON.stringify(await state()));
await page.mouse.move(s.earth.x, s.earth.y, { steps: 22 });
await page.screenshot({ path: "tmp-gpu/throwv-drag.png" });
console.log("drag", JSON.stringify(await state()));
await page.mouse.up();
console.log("up", JSON.stringify(await state()));

for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(500);
  s = await state();
  if (i % 2 === 0) console.log("t", i, Math.round(s.dist), s.particles, s.earth?.def, s.mars?.def, Math.round(s.mars.x), Math.round(s.mars.y));
  if ((s.earth?.def || s.mars?.def) && s.dist < 20000) {
    await page.screenshot({ path: "tmp-gpu/throwv-hit.png" });
    break;
  }
}
await page.waitForTimeout(1500);
await page.screenshot({ path: "tmp-gpu/throwv-after.png" });
console.log("final", JSON.stringify(await state()));
await context.close();
await browser.close();
