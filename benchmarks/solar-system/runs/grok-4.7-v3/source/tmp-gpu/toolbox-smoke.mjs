import { chromium } from "playwright";
import fs from "node:fs";

fs.mkdirSync("tmp-gpu/fixshots/tools", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?tools=smoke", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(300);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    if (!body) return null;
    const vis = app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { id: body.id, x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, particles: body.particles, opened: body.opened };
  }, pred);
}

async function zoom(n, dir = 1) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 240 * dir);
    await page.waitForTimeout(30);
  }
}

async function flyEarth() {
  await page.keyboard.press("p").catch(() => {});
  if (await page.evaluate(() => window.__orbit.particleView)) await page.keyboard.press("p");
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(350);
  for (let attempt = 0; attempt < 6; attempt++) {
    const earth = await screenOf("earth");
    if (!earth || earth.z > 1) { await page.waitForTimeout(200); continue; }
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit.flying))) break;
      await page.waitForTimeout(120);
    }
    if (await page.evaluate(() => window.__orbit.dist < 90000 && window.__orbit.follow === "earth")) break;
  }
  await zoom(1);
}

async function restart() {
  if (await page.evaluate(() => window.__orbit.particleView)) await page.keyboard.press("p");
  await page.keyboard.press("Escape");
  await page.click("#restart");
  await page.waitForTimeout(400);
}

async function snap(name) {
  const info = await page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth" || b.nameId === "earth");
    return {
      tool: app.tool, particles: app.sph.count, follow: app.follow, dist: Math.round(app.dist),
      earthPart: earth?.particles, opened: earth?.opened, fps: Math.round(app.fps),
      p: app.particleView,
    };
  });
  console.log(name, info, await screenOf("earth"));
  await page.screenshot({ path: `tmp-gpu/fixshots/tools/${name}.png` });
}

const tools = page.locator("#hotbar .tool");
await flyEarth();
await snap("00-fly");

await tools.nth(6).click();
await page.keyboard.press("p");
let t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await page.mouse.move(t.x + 160, t.y + 8, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(800);
await snap("06-ring");
await restart();
await flyEarth();

await page.click("#clear");
await page.waitForTimeout(300);
await zoom(6);
await tools.nth(7).click();
await page.keyboard.press("p");
await page.mouse.move(700, 340);
await page.mouse.down();
await page.mouse.move(1080, 340, { steps: 10 });
await page.mouse.move(1080, 600, { steps: 10 });
await page.mouse.move(700, 600, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(600);
await snap("07-sculpt");
await restart();
await flyEarth();

await tools.nth(8).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x - 50, t.y);
  await page.mouse.down();
  await page.mouse.move(t.x + 60, t.y + 16, { steps: 16 });
  await page.waitForTimeout(700);
  await page.mouse.up();
}
await page.waitForTimeout(500);
await snap("08-laser");
await restart();
await flyEarth();

await tools.nth(9).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x - 70, t.y - 18);
  await page.mouse.down();
  await page.mouse.move(t.x + 70, t.y + 22, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(400);
await snap("09-slice");
await restart();
await flyEarth();

await tools.nth(10).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) {
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await page.waitForTimeout(1400);
  await page.mouse.up();
}
await page.waitForTimeout(500);
await snap("10-bomb");
await restart();
await flyEarth();

await tools.nth(18).click();
await page.keyboard.press("p");
t = await screenOf("earth");
if (t) await page.mouse.click(t.x - 16, t.y);
await page.waitForTimeout(700);
await snap("18-antimatter");
await restart();
await flyEarth();

await tools.nth(17).click();
await page.keyboard.press("p");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
await zoom(2, -1);
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y + 6);
await page.waitForTimeout(1200);
await snap("17-supernova");

await browser.close();
