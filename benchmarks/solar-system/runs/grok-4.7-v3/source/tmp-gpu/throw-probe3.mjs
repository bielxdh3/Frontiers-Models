import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?throw=probe3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

const trials = [
  { e: [560, 700], m: [1400, 300] },
  { e: [540, 720], m: [1420, 280] },
  { e: [620, 640], m: [1280, 360] },
];
for (const trial of trials) {
  await page.click("#clear");
  await page.waitForTimeout(250);
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.waitForTimeout(200);
  await page.locator('[data-body="earth"]').click();
  await page.waitForTimeout(150);
  await page.mouse.click(trial.e[0], trial.e[1]);
  await page.waitForTimeout(200);
  await page.locator('[data-body="mars"]').click();
  await page.waitForTimeout(150);
  await page.mouse.click(trial.m[0], trial.m[1]);
  await page.waitForTimeout(500);
  const state = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars");
    return {
      dist: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
      ePart: e?.particles, mPart: m?.particles,
      bodies: app.bodies.map((b) => b.nameId),
    };
  });
  console.log(JSON.stringify({ trial, state }));
  await page.screenshot({ path: `tmp-gpu/fixshots/probe3-${trial.e[0]}.png` });
}
await browser.close();
