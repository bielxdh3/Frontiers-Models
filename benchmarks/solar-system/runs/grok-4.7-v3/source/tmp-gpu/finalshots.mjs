import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?final=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, id);
}
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
let p = await screenOf("saturn");
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(3200);
p = await screenOf("enceladus");
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(3200);
await page.screenshot({ path: "verification/26-enceladus.png" });
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(600);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.screenshot({ path: "verification/10-sandbox.png" });
await page.locator("#overview").click({ force: true }).catch(() => {});
console.log("final shots done");
await browser.close();
