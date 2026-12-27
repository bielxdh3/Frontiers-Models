import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=throw-empty3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(300);
await page.mouse.move(960, 520);
for (let i = 0; i < 10; i++) {
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(40);
}

const tools = page.locator("#hotbar .tool");
await tools.nth(4).click();
await page.waitForTimeout(200);
await page.locator('[data-body="earth"]').click();
await page.mouse.click(780, 540);
await page.waitForTimeout(250);
await page.locator('[data-body="mars"]').click();
await page.mouse.click(1280, 400);
await page.waitForTimeout(300);
await tools.nth(0).click();
await page.waitForTimeout(150);

const speed = page.locator("#speed");
const box = await speed.boundingBox();
if (box) await page.mouse.click(box.x + box.width * 0.42, box.y + box.height / 2);
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/empty3-before.png" });

const state = async () => page.evaluate(() => {
  const app = window.__orbit;
  const screen = (b) => {
    const vis = app.view.visuals.get(b.id);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  };
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return {
    rate: app.clock.requested,
    particles: app.sph.count,
    dist: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    earth: screen(e),
    mars: screen(m),
    eDef: !!e.deformed,
    mDef: !!m.deformed,
    n: app.bodies.length,
  };
});

let s = await state();
console.log("before", s);
await page.mouse.move(s.mars.x, s.mars.y);
await page.mouse.down();
await page.mouse.move(s.mars.x + 12, s.mars.y - 8, { steps: 4 });
await page.screenshot({ path: "tmp-gpu/empty3-hold.png" });
await page.mouse.move(s.earth.x, s.earth.y, { steps: 18 });
await page.screenshot({ path: "tmp-gpu/empty3-drag.png" });
await page.mouse.up();
console.log("thrown", await state());

for (let i = 0; i < 28; i++) {
  await page.waitForTimeout(500);
  s = await state();
  if (i % 2 === 0) console.log("t", i, Math.round(s.dist), s.particles, s.rate, s.eDef, s.mDef);
  if ((s.eDef || s.mDef) && s.dist < 16000) {
    await page.screenshot({ path: "tmp-gpu/empty3-hit.png" });
    break;
  }
}
await page.waitForTimeout(2000);
await page.screenshot({ path: "tmp-gpu/empty3-after.png" });
console.log("final", await state());
await browser.close();
