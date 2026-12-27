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
await page.goto("http://127.0.0.1:5173/?diag=tools5", { waitUntil: "domcontentloaded" });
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

const tools = page.locator("#hotbar .tool");
await flyEarth();
await tools.nth(6).click();
let t = await screenOf("earth");
await page.mouse.move(t.x, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 180, t.y, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: "tmp-gpu/fixshots/ring5.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(8).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 80, t.y - 10);
await page.mouse.down();
await page.mouse.move(t.x + 90, t.y + 16, { steps: 20 });
await page.waitForTimeout(700);
await page.mouse.up();
await page.waitForTimeout(300);
await page.screenshot({ path: "tmp-gpu/fixshots/laser5.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(9).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 90, t.y - 16);
await page.mouse.down();
await page.mouse.move(t.x + 90, t.y + 20, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(1800);
await page.screenshot({ path: "tmp-gpu/fixshots/slice5.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(18).click();
t = await screenOf("earth");
await page.mouse.click(t.x - 20, t.y);
await page.waitForTimeout(500);
await page.screenshot({ path: "tmp-gpu/fixshots/am5.png" });

await browser.close();
