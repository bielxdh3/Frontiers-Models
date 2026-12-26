import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?throw=probe5", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function pick(id) {
  for (let i = 0; i < 4; i++) {
    await page.locator(`[data-body="${id}"]`).click({ force: true });
    await page.waitForTimeout(120);
    const cur = await page.evaluate(() => window.__orbit.bodyPick);
    if (cur === id) return;
  }
  throw new Error("pick failed " + id);
}

const trials = [
  { e: [600, 660], m: [1320, 340] },
  { e: [600, 660], m: [1360, 320] },
  { e: [580, 670], m: [1380, 310] },
  { e: [620, 640], m: [1280, 360] },
  { e: [640, 620], m: [1240, 380] },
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
    };
  });
  console.log(JSON.stringify({ trial, state }));
  await page.screenshot({ path: `tmp-gpu/fixshots/probe5-${trial.m[0]}.png` });
}
await browser.close();
