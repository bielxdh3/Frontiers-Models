import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?throw=probe", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(300);

async function sep() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars");
    return {
      dist: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
      ePart: e?.particles, mPart: m?.particles, cam: app.dist,
      ex: e?.x, ez: e?.z, mx: m?.x, mz: m?.z,
    };
  });
}

await page.mouse.move(960, 520);
for (let z = 0; z <= 16; z++) {
  await page.click("#clear");
  await page.waitForTimeout(150);
  await page.mouse.move(960, 520);
  for (let i = 0; i < z; i++) {
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(25);
  }
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.locator('[data-body="earth"]').click();
  await page.mouse.click(700, 560);
  await page.waitForTimeout(80);
  await page.locator('[data-body="mars"]').click();
  await page.mouse.click(1180, 400);
  await page.waitForTimeout(200);
  console.log("zoom", z, await sep());
}
await browser.close();
