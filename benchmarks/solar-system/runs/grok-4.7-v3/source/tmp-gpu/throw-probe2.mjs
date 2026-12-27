import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?throw=probe2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

const trials = [
  { zoom: 0, e: [620, 640], m: [1280, 360] },
  { zoom: 0, e: [560, 680], m: [1360, 320] },
  { zoom: 2, e: [640, 620], m: [1240, 380] },
  { zoom: 4, e: [640, 620], m: [1240, 380] },
  { zoom: 6, e: [700, 560], m: [1240, 400] },
];

for (const trial of trials) {
  await page.click("#clear");
  await page.waitForTimeout(250);
  await page.mouse.move(960, 520);
  for (let i = 0; i < trial.zoom; i++) {
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(30);
  }
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.waitForTimeout(150);
  await page.locator('[data-body="earth"]').click();
  await page.waitForTimeout(80);
  await page.mouse.click(trial.e[0], trial.e[1]);
  await page.waitForTimeout(200);
  const afterEarth = await page.evaluate(() => window.__orbit.bodies.map((b) => ({ id: b.id, nameId: b.nameId, x: b.x, z: b.z, particles: b.particles })));
  await page.locator('[data-body="mars"]').click();
  await page.waitForTimeout(80);
  await page.mouse.click(trial.m[0], trial.m[1]);
  await page.waitForTimeout(350);
  const state = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars");
    return {
      bodies: app.bodies.map((b) => ({ id: b.id, nameId: b.nameId, particles: b.particles })),
      dist: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
      cam: app.dist,
      tool: app.tool,
    };
  });
  console.log(JSON.stringify({ trial, afterEarth, state }));
  await page.screenshot({ path: `tmp-gpu/fixshots/probe-${trial.zoom}-${trial.e[0]}.png` });
}
await browser.close();
