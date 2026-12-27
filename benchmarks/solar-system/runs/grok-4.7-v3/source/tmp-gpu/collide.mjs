import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
page.on("console", (msg) => {
  if (msg.type() === "error") console.log("CONSOLE", msg.text());
});
await page.goto("http://127.0.0.1:5173/?v=5", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
await page.click("#sandbox");
await page.waitForTimeout(400);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click("[data-sc='slow']");
await page.waitForTimeout(800);
await page.keyboard.press("p");
await page.screenshot({ path: "verification/_collide0.png" });
const s0 = await page.evaluate(() => {
  const app = window.__orbit;
  return { count: app.sph.count, bodies: app.bodies.map((b) => ({ id: b.id, particles: b.particles, x: b.x, r: b.radius })), fps: app.fps };
});
console.log("t0", JSON.stringify(s0));
await page.waitForTimeout(4000);
await page.screenshot({ path: "verification/_collide1.png" });
const s1 = await page.evaluate(() => {
  const app = window.__orbit;
  const earth = app.bodies.find((b) => b.id === "earth");
  return {
    count: app.sph.count,
    rms: earth ? app.sph.radiusRms(app.bodyIndex(earth)) : 0,
    earthR: earth?.radius,
    particles: earth?.particles,
    fps: app.fps,
  };
});
console.log("t1", JSON.stringify(s1));
await page.waitForTimeout(6000);
await page.screenshot({ path: "verification/_collide2.png" });
await browser.close();
console.log("done");
