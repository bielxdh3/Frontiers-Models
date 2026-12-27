import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?sn=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(700, 320);
await page.mouse.down();
await page.mouse.move(1220, 320, { steps: 14 });
await page.mouse.move(1220, 740, { steps: 14 });
await page.mouse.move(700, 740, { steps: 14 });
await page.mouse.move(700, 320, { steps: 14 });
await page.mouse.move(860, 500, { steps: 8 });
await page.mouse.up();
await page.screenshot({ path: "verification/22-sculpt.png" });
console.log("shot 22");

await page.click("#restart");
await page.waitForTimeout(500);
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("sun");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
});
console.log("sun", sun);
if (sun) await page.mouse.click(sun.x, sun.y);
const t0 = Date.now();
while (Date.now() - t0 < 40000) {
  const info = await page.evaluate(() => ({ r: window.__orbit.supernova?.r ?? 0, dist: window.__orbit.dist, user: window.__orbit.userCamera }));
  console.log("nova", info);
  if (info.r > 1.52e8) break;
  await page.waitForTimeout(400);
}
await page.screenshot({ path: "verification/23-supernova.png" });
console.log("shot 23");
await browser.close();
