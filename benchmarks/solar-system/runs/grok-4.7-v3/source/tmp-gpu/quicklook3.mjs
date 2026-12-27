import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?quick=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, id);
}
async function bring(id) {
  for (let i = 0; i < 14; i++) {
    const p = await screenOf(id);
    if (p && p.z < 1 && p.x > 60 && p.x < 1860 && p.y > 60 && p.y < 1000) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(760, 540, { steps: 6 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(150);
  }
  return screenOf(id);
}
async function fly(id, parent) {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(450);
  if (parent) {
    const pp = await bring(parent);
    await page.mouse.click(pp.x, pp.y);
    await page.waitForTimeout(2600);
  }
  const p = await bring(id);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(2800);
}

await fly("io", "jupiter");
await page.screenshot({ path: "verification/_io-now.png" });
await fly("enceladus", "saturn");
await page.screenshot({ path: "verification/_enc-now.png" });
await fly("earth");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1120, 540, { steps: 8 });
await page.mouse.up({ button: "right" });
await page.screenshot({ path: "verification/_earth-now.png" });
await fly("mars");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1180, 500, { steps: 10 });
await page.mouse.up({ button: "right" });
await page.screenshot({ path: "verification/_mars-now.png" });

await page.locator("#overview").click({ force: true });
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(17).click();
await page.mouse.click(960, 540);
const t1 = Date.now();
while (Date.now() - t1 < 20000) {
  const r = await page.evaluate(() => window.__orbit.supernova?.r ?? 0);
  if (r > 1.7e8) break;
  await page.waitForTimeout(300);
}
await page.screenshot({ path: "verification/_nova-now.png" });
await browser.close();
