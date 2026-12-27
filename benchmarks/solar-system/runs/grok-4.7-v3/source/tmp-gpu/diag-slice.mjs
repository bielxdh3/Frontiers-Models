import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=slice", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(250);
const earth = await page.evaluate(() => {
  const app = window.__orbit;
  const body = app.bodies.find((b) => b.id === "earth");
  const vis = app.view.visuals.get(body.id);
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.dblclick(earth.x, earth.y);
await page.waitForTimeout(3500);
await page.locator("#hotbar .tool").nth(9).click();
const t = await page.evaluate(() => {
  const app = window.__orbit;
  const body = app.bodies.find((b) => b.id === "earth");
  const vis = app.view.visuals.get(body.id);
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.move(t.x - 90, t.y - 16);
await page.mouse.down();
await page.mouse.move(t.x + 90, t.y + 20, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(400);
console.log(await page.evaluate(() => {
  const app = window.__orbit;
  const earth = app.bodies.find((b) => b.id === "earth");
  const id = app.bodies.indexOf(earth) + 1;
  const p = app.sph.particles;
  let n = 0, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, maxV = 0, meanV = 0;
  const ids = {};
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    const bid = p[o + 10] | 0;
    ids[bid] = (ids[bid] || 0) + 1;
    if (p[o + 3] <= 0) continue;
    n++;
    minX = Math.min(minX, p[o]);
    maxX = Math.max(maxX, p[o]);
    minZ = Math.min(minZ, p[o + 2]);
    maxZ = Math.max(maxZ, p[o + 2]);
    const v = Math.hypot(p[o + 4], p[o + 5], p[o + 6]);
    maxV = Math.max(maxV, v);
    meanV += v;
  }
  return {
    id, n, count: app.sph.count, ids, minX, maxX, minZ, maxZ, maxV, meanV: meanV / Math.max(n, 1),
    opened: earth.opened, particles: earth.particles,
    slicePush: app.slicePush, tool: app.tool,
    origin: app.sph.origin, earth: { x: earth.x, y: earth.y, z: earth.z },
  };
}));
await browser.close();
