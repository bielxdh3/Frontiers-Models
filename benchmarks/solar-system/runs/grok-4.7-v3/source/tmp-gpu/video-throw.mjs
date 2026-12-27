import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("tmp-gpu/video-free-throw");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
const page = await context.newPage();
await page.goto("http://127.0.0.1:5173/?throw=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(300);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.keyboard.press("Escape");

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, follow: app.follow, flying: app.flying };
  }, id);
}

await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
for (let i = 0; i < 16; i++) {
  const p = await screenOf("earth");
  if (p && p.z < 1 && p.x > 240 && p.x < 1680 && p.y > 200 && p.y < 840) break;
  await page.mouse.move(960, 540);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(p && p.x < 960 ? 800 : 1120, 540, { steps: 6 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(140);
}
const earth = await screenOf("earth");
console.log("earth", earth);
if (earth) {
  await page.mouse.click(earth.x, earth.y + 20);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    const s = await screenOf("earth");
    if (s && s.follow === "earth" && !s.flying) break;
    await page.waitForTimeout(200);
  }
}
for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 280);
await page.waitForTimeout(400);
const earth2 = await screenOf("earth");
const mars = await screenOf("mars");
console.log("throw", earth2, mars);
if (earth2) {
  await page.mouse.move(earth2.x, earth2.y + 30);
  await page.mouse.down();
  await page.mouse.move(earth2.x + 36, earth2.y + 10, { steps: 5 });
  const destX = mars && mars.z < 1 ? mars.x : earth2.x + 280;
  const destY = mars && mars.z < 1 ? mars.y + 20 : earth2.y - 30;
  await page.mouse.move(destX, destY, { steps: 26 });
  await page.mouse.up();
}
await page.waitForTimeout(22000);
const video = page.video();
await context.close();
await browser.close();
fs.copyFileSync(await video.path(), "verification/free-throw.webm");
console.log("wrote free-throw");
