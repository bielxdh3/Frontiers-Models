import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=throw-empty", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(400);

const tools = page.locator("#hotbar .tool");
await tools.nth(4).click();
await page.waitForTimeout(200);
await page.locator('[data-body="earth"]').click();
await page.mouse.click(860, 520);
await page.waitForTimeout(300);
await page.locator('[data-body="mars"]').click();
await page.mouse.click(1180, 430);
await page.waitForTimeout(400);
await page.screenshot({ path: "tmp-gpu/empty-placed.png" });

await tools.nth(0).click();
await page.waitForTimeout(150);

async function bodies() {
  return page.evaluate(() => {
    const app = window.__orbit;
    return app.bodies.filter((b) => b.alive).map((b) => {
      const vis = app.view.visuals.get(b.id);
      const p = vis.group.position.clone().project(app.view.camera);
      return {
        id: b.id,
        name: b.nameId,
        x: (p.x * 0.5 + 0.5) * innerWidth,
        y: (-p.y * 0.5 + 0.5) * innerHeight,
        z: p.z,
        r: b.radius,
        particles: b.particles,
      };
    });
  });
}

let list = await bodies();
console.log("placed", list);
const earth = list.find((b) => b.name === "earth");
const mars = list.find((b) => b.name === "mars");
if (earth) {
  await page.mouse.dblclick(earth.x, earth.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    const flying = await page.evaluate(() => window.__orbit.flying);
    if (!flying) break;
    await page.waitForTimeout(150);
  }
}
await page.mouse.move(960, 540);
for (let i = 0; i < 5; i++) {
  await page.mouse.wheel(0, 220);
  await page.waitForTimeout(60);
}
list = await bodies();
console.log("framed", list);
await page.screenshot({ path: "tmp-gpu/empty-framed.png" });

const mars2 = list.find((b) => b.name === "mars");
const earth2 = list.find((b) => b.name === "earth");
await page.mouse.move(mars2.x, mars2.y);
await page.mouse.down();
await page.mouse.move(mars2.x + 16, mars2.y - 10, { steps: 4 });
await page.screenshot({ path: "tmp-gpu/empty-hold.png" });
await page.mouse.move(earth2.x, earth2.y, { steps: 20 });
await page.screenshot({ path: "tmp-gpu/empty-drag.png" });
await page.mouse.up();
console.log("thrown", await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return {
    dist: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    mv: Math.hypot(m.vx - e.vx, m.vy - e.vy, m.vz - e.vz),
    particles: app.sph.count,
  };
}));

for (let i = 0; i < 28; i++) {
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars");
    return { dist: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z), particles: app.sph.count, deformed: !!(e.deformed || m.deformed) };
  });
  if (i % 2 === 0) console.log("t", i, s);
  if (s.particles > 0 && s.deformed) {
    await page.screenshot({ path: "tmp-gpu/empty-hit.png" });
    break;
  }
}
await page.waitForTimeout(2000);
await page.screenshot({ path: "tmp-gpu/empty-after.png" });
console.log("done");
await browser.close();
