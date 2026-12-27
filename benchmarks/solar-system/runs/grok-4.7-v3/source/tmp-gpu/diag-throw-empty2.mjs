import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=throw-empty2", { waitUntil: "domcontentloaded" });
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
await page.waitForTimeout(400);

async function snap() {
  return page.evaluate(() => {
    const app = window.__orbit;
    return {
      follow: app.follow,
      rate: app.clock.requested,
      particles: app.sph.count,
      bodies: app.bodies.filter((b) => b.alive).map((b) => {
        const vis = app.view.visuals.get(b.id);
        const p = vis.group.position.clone().project(app.view.camera);
        return {
          id: b.id, name: b.nameId, particles: b.particles, deformed: !!b.deformed,
          x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight,
          wx: b.x, wy: b.y, wz: b.z,
        };
      }),
    };
  });
}

let s = await snap();
console.log("placed", JSON.stringify(s, null, 2));
await page.screenshot({ path: "tmp-gpu/empty2-placed.png" });

const earth = s.bodies.find((b) => b.name === "earth");
if (earth) {
  await page.mouse.dblclick(earth.x, earth.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    if (!(await page.evaluate(() => window.__orbit.flying))) break;
    await page.waitForTimeout(150);
  }
}
await page.mouse.move(960, 540);
for (let i = 0; i < 4; i++) {
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(50);
}
const speed = page.locator("#speed");
const box = await speed.boundingBox();
if (box) await page.mouse.click(box.x + box.width * 0.22, box.y + box.height / 2);
await page.waitForTimeout(200);
s = await snap();
console.log("framed", JSON.stringify(s, null, 2));
await page.screenshot({ path: "tmp-gpu/empty2-framed.png" });

await tools.nth(0).click();
const mars = s.bodies.find((b) => b.name === "mars");
const earth2 = s.bodies.find((b) => b.name === "earth");
await page.mouse.move(mars.x, mars.y);
await page.mouse.down();
await page.mouse.move(mars.x + 14, mars.y - 8, { steps: 4 });
await page.screenshot({ path: "tmp-gpu/empty2-hold.png" });
await page.mouse.move(earth2.x, earth2.y, { steps: 18 });
await page.screenshot({ path: "tmp-gpu/empty2-drag.png" });
await page.mouse.up();
console.log("thrown", await snap());

for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(500);
  s = await snap();
  const e = s.bodies.find((b) => b.name === "earth");
  const m = s.bodies.find((b) => b.name === "mars");
  const dist = e && m ? Math.hypot(e.wx - m.wx, e.wy - m.wy, e.wz - m.wz) : -1;
  if (i % 2 === 0) console.log("t", i, Math.round(dist), s.particles, s.rate, e?.deformed, m?.deformed);
  if (s.particles > 0 && (e?.deformed || m?.deformed) && dist < 20000) {
    await page.screenshot({ path: "tmp-gpu/empty2-hit.png" });
    break;
  }
}
await page.waitForTimeout(1800);
await page.screenshot({ path: "tmp-gpu/empty2-after.png" });
await browser.close();
