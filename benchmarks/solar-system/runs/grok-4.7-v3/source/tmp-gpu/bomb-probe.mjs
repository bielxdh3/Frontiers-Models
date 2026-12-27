import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?bomb=probe", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(300);
const earth = await page.evaluate(() => {
  const app = window.__orbit;
  const body = app.bodies.find((b) => b.id === "earth");
  const vis = app.view.visuals.get(body.id);
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.dblclick(earth.x, earth.y);
await page.waitForTimeout(2500);
await page.locator("#speed").fill("16");
await page.locator("#hotbar .tool").nth(10).click();
const t = await page.evaluate(() => {
  const app = window.__orbit;
  const body = app.bodies.find((b) => b.id === "earth");
  const vis = app.view.visuals.get(body.id);
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.move(t.x, t.y + 6);
await page.mouse.down();
await page.waitForTimeout(1100);
console.log("charge", await page.evaluate(() => window.__orbit.bombCharge));
await page.mouse.up();
await page.waitForTimeout(200);
const stats = await page.evaluate(() => {
  const app = window.__orbit;
  const p = app.sph.particles;
  let maxSp = 0, maxR = 0, n = 0;
  const earth = app.bodies.find((b) => b.id === "earth");
  for (let i = 0; i < app.sph.count; i++) {
    const o = i * 20;
    if (p[o + 3] <= 0) continue;
    n++;
    maxSp = Math.max(maxSp, Math.hypot(p[o + 4], p[o + 5], p[o + 6]));
    const x = p[o] + app.sph.origin.x, y = p[o + 1] + app.sph.origin.y, z = p[o + 2] + app.sph.origin.z;
    maxR = Math.max(maxR, Math.hypot(x - earth.x, y - earth.y, z - earth.z));
  }
  return { n, maxSp, maxR, heat: earth.heat, opened: earth.opened, particles: earth.particles, charge: app.bombCharge };
});
console.log(stats);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/r-bomb2.png" });
await page.waitForTimeout(1200);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/r-bomb3.png" });
await browser.close();
