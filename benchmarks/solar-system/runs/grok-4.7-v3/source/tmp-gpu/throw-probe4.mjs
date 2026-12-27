import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?throw=probe4", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function pick(id) {
  await page.locator(`[data-body="${id}"]`).click();
  await page.waitForTimeout(180);
}

const trials = [
  { e: [590, 650], m: [1340, 330] },
  { e: [610, 640], m: [1300, 350] },
  { e: [640, 600], m: [1200, 380] },
  { e: [700, 560], m: [1180, 400] },
];
for (const trial of trials) {
  await page.click("#clear");
  await page.waitForTimeout(300);
  await page.locator("#hotbar .tool").nth(4).click();
  await page.waitForTimeout(250);
  await pick("earth");
  await page.mouse.click(trial.e[0], trial.e[1]);
  await page.waitForTimeout(200);
  await pick("mars");
  await page.mouse.click(trial.m[0], trial.m[1]);
  await page.waitForTimeout(450);
  const state = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars");
    return {
      dist: e && m ? Math.round(Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z)) : null,
      ePart: e?.particles, mPart: m?.particles,
      bodies: app.bodies.map((b) => b.nameId),
      pick: app.bodyPick,
    };
  });
  console.log(JSON.stringify({ trial, state }));
  await page.screenshot({ path: `tmp-gpu/fixshots/probe4-${trial.e[0]}.png` });
}
await browser.close();
