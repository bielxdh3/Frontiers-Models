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
await page.goto("http://127.0.0.1:5173/?diag=fix", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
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
    return { id: body.id, x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, pred);
}

async function state() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth" && b.alive);
    return {
      n: app.bodies.filter((b) => b.alive).length,
      particles: app.sph.count,
      follow: app.follow,
      dist: app.dist,
      tool: app.tool,
      p: app.particleView,
      earth: earth ? { particles: earth.particles, opened: earth.opened, deformed: earth.deformed, scar: earth.scar } : null,
      fps: app.fps,
    };
  });
}

async function flyEarth() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(300);
  for (let i = 0; i < 6; i++) {
    const earth = await screenOf("earth");
    if (!earth || earth.z > 1) {
      await page.waitForTimeout(200);
      continue;
    }
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      const flying = await page.evaluate(() => window.__orbit.flying);
      if (!flying) break;
      await page.waitForTimeout(120);
    }
    const close = await page.evaluate(() => window.__orbit.follow === "earth" && window.__orbit.dist < 80000);
    if (close) return true;
  }
  return false;
}

async function zoom(n, dir = 1) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 220 * dir);
    await page.waitForTimeout(30);
  }
}

const tools = page.locator("#hotbar .tool");

console.log("fly", await flyEarth(), await state());
await zoom(3);
await page.screenshot({ path: "tmp-gpu/fixshots/earth.png" });

await tools.nth(6).click();
await page.keyboard.press("p");
let t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x, t.y);
  await page.mouse.down();
  await page.mouse.move(t.x + 180, t.y + 8, { steps: 14 });
  await page.mouse.up();
}
await page.waitForTimeout(800);
console.log("ring", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/ring-p.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/fixshots/ring.png" });

await page.click("#restart");
await page.waitForTimeout(400);
console.log("fly2", await flyEarth(), await state());
await zoom(2);
await tools.nth(8).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x - 50, t.y);
  await page.mouse.down();
  await page.mouse.move(t.x + 60, t.y + 16, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(700);
console.log("laser", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/laser-p.png" });
await page.keyboard.press("p");
await page.screenshot({ path: "tmp-gpu/fixshots/laser.png" });

await page.click("#restart");
await page.waitForTimeout(400);
await flyEarth();
await zoom(2);
await tools.nth(9).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x - 70, t.y - 20);
  await page.mouse.down();
  await page.mouse.move(t.x + 70, t.y + 24, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(800);
console.log("slice", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/slice-p.png" });
await page.keyboard.press("p");
await page.screenshot({ path: "tmp-gpu/fixshots/slice.png" });

await page.click("#restart");
await page.waitForTimeout(400);
await flyEarth();
await zoom(2);
await tools.nth(18).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) await page.mouse.click(t.x, t.y);
await page.waitForTimeout(900);
console.log("antimatter", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/am-p.png" });
await page.keyboard.press("p");
await page.screenshot({ path: "tmp-gpu/fixshots/am.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await page.click("#clear");
await page.waitForTimeout(400);
await zoom(5);
await tools.nth(7).click();
await page.mouse.move(700, 360);
await page.mouse.down();
await page.mouse.move(1100, 360, { steps: 10 });
await page.mouse.move(1100, 620, { steps: 10 });
await page.mouse.move(700, 620, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(400);
console.log("sculpt", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/sculpt.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="moonbirth"]');
await page.waitForTimeout(400);
const t0 = Date.now();
while (Date.now() - t0 < 40000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.id === "earth");
    const m = app.bodies.find((b) => b.id === "mars");
    return e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : 1e12;
  });
  if (sep < 10200) break;
  await page.waitForTimeout(200);
}
await page.waitForTimeout(600);
console.log("contact", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/contact.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/fixshots/contact-p.png" });
await page.keyboard.press("p");
await page.waitForTimeout(8000);
console.log("after", await state());
await page.screenshot({ path: "tmp-gpu/fixshots/after.png" });

await page.click("#clear");
await page.waitForTimeout(300);
await zoom(10);
await tools.nth(4).click();
await page.locator('[data-body="earth"]').click();
await page.mouse.click(700, 560);
await page.waitForTimeout(200);
await page.locator('[data-body="mars"]').click();
await page.mouse.click(1280, 380);
await page.waitForTimeout(800);
const pair = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return {
    dist: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
    ePart: e?.particles,
    mPart: m?.particles,
    cam: app.dist,
  };
});
console.log("place", pair);
await page.screenshot({ path: "tmp-gpu/fixshots/place.png" });

await browser.close();
