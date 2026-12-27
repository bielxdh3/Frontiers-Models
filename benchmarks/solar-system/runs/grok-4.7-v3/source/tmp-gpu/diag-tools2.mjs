import { chromium } from "playwright";
import fs from "node:fs";

fs.mkdirSync("tmp-gpu/fixshots", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=tools2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    if (!body) return null;
    const vis = app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, pred);
}
async function flyEarth() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(250);
  for (let i = 0; i < 6; i++) {
    const earth = await screenOf("earth");
    if (!earth) continue;
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit.flying))) break;
      await page.waitForTimeout(100);
    }
    if (await page.evaluate(() => window.__orbit.follow === "earth" && window.__orbit.dist < 80000)) return true;
  }
  return false;
}
async function zoom(n) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 220);
    await page.waitForTimeout(25);
  }
}
const tools = page.locator("#hotbar .tool");

await flyEarth();
await zoom(2);
await tools.nth(6).click();
let t = await screenOf("earth");
await page.mouse.move(t.x, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 170, t.y, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
await page.screenshot({ path: "tmp-gpu/fixshots/ring2.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/fixshots/ring2-p.png" });
await page.keyboard.press("p");

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await zoom(2);
await tools.nth(8).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 55, t.y - 8);
await page.mouse.down();
await page.mouse.move(t.x + 70, t.y + 18, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: "tmp-gpu/fixshots/laser2.png" });

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await zoom(2);
await tools.nth(9).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 80, t.y - 24);
await page.mouse.down();
await page.mouse.move(t.x + 80, t.y + 28, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(250);
await page.screenshot({ path: "tmp-gpu/fixshots/slice2.png" });

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await zoom(2);
await tools.nth(18).click();
t = await screenOf("earth");
const eaten = await page.evaluate(() => window.__orbit.sph.count);
await page.mouse.click(t.x, t.y);
await page.waitForTimeout(400);
const live = await page.evaluate(() => {
  const p = window.__orbit.sph.particles;
  let n = 0;
  for (let i = 0; i < window.__orbit.sph.count; i++) if (p[i * 20 + 3] > 0) n++;
  return { count: window.__orbit.sph.count, live: n };
});
console.log("am", eaten, live);
await page.screenshot({ path: "tmp-gpu/fixshots/am2.png" });

await page.click("#restart");
await page.waitForTimeout(250);
await page.click("#clear");
await page.waitForTimeout(300);
await page.mouse.move(960, 520);
for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 220);
await tools.nth(7).click();
await page.mouse.move(720, 340);
await page.mouse.down();
await page.mouse.move(1120, 340, { steps: 16 });
await page.mouse.move(1120, 640, { steps: 16 });
await page.mouse.move(720, 640, { steps: 16 });
await page.mouse.move(720, 340, { steps: 16 });
await page.mouse.up();
await page.waitForTimeout(300);
await page.screenshot({ path: "tmp-gpu/fixshots/sculpt2.png" });

await tools.nth(4).click();
await page.locator('[data-body="earth"]').click();
await page.mouse.click(620, 560);
await page.waitForTimeout(200);
await page.locator('[data-body="mars"]').click();
await page.mouse.click(1360, 360);
await page.waitForTimeout(700);
console.log("place", await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return { dist: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z), ePart: e.particles, mPart: m.particles, cam: app.dist };
}));
await page.screenshot({ path: "tmp-gpu/fixshots/place2.png" });

await browser.close();
