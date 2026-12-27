import { chromium } from "playwright";
import fs from "node:fs";

fs.mkdirSync("tmp-gpu/fixshots/tools", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?tools=normal", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    if (!body) return null;
    const vis = app.view.visuals.get(body.id);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, pred);
}
async function zoom(n, dir = 1) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, 240 * dir); await page.waitForTimeout(30); }
}
async function flyEarth() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(300);
  for (let attempt = 0; attempt < 6; attempt++) {
    const earth = await screenOf("earth");
    if (!earth) { await page.waitForTimeout(200); continue; }
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit.flying))) break;
      await page.waitForTimeout(100);
    }
    if (await page.evaluate(() => window.__orbit.follow === "earth")) break;
  }
  await zoom(1);
}
async function restart() {
  await page.keyboard.press("Escape");
  await page.click("#restart");
  await page.waitForTimeout(400);
  await flyEarth();
}

const tools = page.locator("#hotbar .tool");
await flyEarth();

await tools.nth(8).click();
let t = await screenOf("earth");
await page.mouse.move(t.x - 50, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 60, t.y + 16, { steps: 16 });
await page.waitForTimeout(700);
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-laser.png" });
await restart();

await tools.nth(9).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 70, t.y - 18);
await page.mouse.down();
await page.mouse.move(t.x + 70, t.y + 22, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(250);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-slice.png" });
await restart();

await tools.nth(10).click();
t = await screenOf("earth");
await page.mouse.move(t.x, t.y + 6);
await page.mouse.down();
await page.waitForTimeout(1400);
await page.mouse.up();
await page.waitForTimeout(700);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-bomb.png" });
await restart();

await tools.nth(18).click();
t = await screenOf("earth");
await page.mouse.click(t.x - 16, t.y);
await page.waitForTimeout(500);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-antimatter.png" });
await restart();

await page.click("#clear");
await page.waitForTimeout(300);
await tools.nth(7).click();
await page.mouse.move(700, 340);
await page.mouse.down();
await page.mouse.move(1080, 340, { steps: 18 });
await page.mouse.move(1080, 600, { steps: 18 });
await page.mouse.move(700, 600, { steps: 18 });
await page.mouse.move(700, 340, { steps: 18 });
await page.mouse.up();
await page.waitForTimeout(300);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-sculpt.png" });

await page.click("#restart");
await page.waitForTimeout(400);
await tools.nth(17).click();
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y + 6);
await page.waitForTimeout(4500);
await page.screenshot({ path: "tmp-gpu/fixshots/tools/n-supernova.png" });
console.log("nova", await page.evaluate(() => ({ particles: window.__orbit.sph.count, nova: !!window.__orbit.supernova, fps: window.__orbit.fps })));
await browser.close();
