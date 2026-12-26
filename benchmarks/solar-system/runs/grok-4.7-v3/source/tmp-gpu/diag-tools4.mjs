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
await page.goto("http://127.0.0.1:5173/?diag=tools4", { waitUntil: "domcontentloaded" });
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
    const vis = body && app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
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

async function stats(label) {
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth" && b.alive);
    const p = app.sph.particles;
    let live = 0, grains = 0, minR = 1e12, maxR = 0, dead = 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) { dead++; continue; }
      live++;
      if ((p[o + 15] | 0) === 2) grains++;
      if (earth) {
        const r = Math.hypot(p[o] + app.sph.origin.x - earth.x, p[o + 1] + app.sph.origin.y - earth.y, p[o + 2] + app.sph.origin.z - earth.z);
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
      }
    }
    return {
      live, grains, dead, minR, maxR,
      particles: app.sph.count,
      opened: earth?.opened, deformed: earth?.deformed, heat: earth?.heat,
      follow: app.follow, dist: app.dist, fps: app.fps,
      origin: app.sph.origin,
      earth: earth ? { x: earth.x, y: earth.y, z: earth.z, r: earth.radius } : null,
    };
  });
  console.log(label, JSON.stringify(s));
  return s;
}

const tools = page.locator("#hotbar .tool");
console.log("fly", await flyEarth());
await stats("ready");

await tools.nth(6).click();
let t = await screenOf("earth");
await page.mouse.move(t.x, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 180, t.y, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
await stats("ring");
await page.screenshot({ path: "tmp-gpu/fixshots/ring4.png" });

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await tools.nth(8).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 70, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 80, t.y + 12, { steps: 18 });
await page.waitForTimeout(500);
await page.mouse.up();
await page.waitForTimeout(400);
await stats("laser");
await page.screenshot({ path: "tmp-gpu/fixshots/laser4.png" });
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/fixshots/laser4-p.png" });
await page.keyboard.press("p");

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await tools.nth(9).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 90, t.y - 16);
await page.mouse.down();
await page.mouse.move(t.x + 90, t.y + 20, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(80);
await stats("slice");
await page.screenshot({ path: "tmp-gpu/fixshots/slice4.png" });
await page.waitForTimeout(700);
await page.screenshot({ path: "tmp-gpu/fixshots/slice4b.png" });

await page.click("#restart");
await page.waitForTimeout(350);
await flyEarth();
await tools.nth(18).click();
t = await screenOf("earth");
await page.mouse.click(t.x, t.y);
await page.waitForTimeout(400);
await stats("antimatter");
await page.screenshot({ path: "tmp-gpu/fixshots/am4.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="moonbirth"]');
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
await page.waitForTimeout(700);
await stats("contact");
await page.screenshot({ path: "tmp-gpu/fixshots/contact4.png" });
await page.waitForTimeout(9000);
await stats("after");
await page.screenshot({ path: "tmp-gpu/fixshots/after4.png" });

await browser.close();
