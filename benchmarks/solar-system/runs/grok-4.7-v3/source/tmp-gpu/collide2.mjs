import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/?v=6", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.waitForTimeout(1400);
await page.screenshot({ path: "verification/_opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
await page.screenshot({ path: "verification/_overview.png" });
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click("[data-sc='slow']");
await page.waitForTimeout(600);
await page.screenshot({ path: "verification/_collide0.png" });
const dump = async (tag) => {
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const sep = earth && mars ? Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z) : 0;
    return {
      count: app.sph.count,
      sep,
      earthP: earth?.particles,
      marsP: mars?.particles,
      achieved: app.clock.achieved,
      fps: app.fps,
      rmsE: earth?.particles ? app.sph.radiusRms(app.bodyIndex(earth)) : 0,
    };
  });
  console.log(tag, JSON.stringify(s));
};
await dump("t0");
await page.waitForTimeout(8000);
await page.screenshot({ path: "verification/_collide1.png" });
await dump("t1");
await page.waitForTimeout(8000);
await page.screenshot({ path: "verification/_collide2.png" });
await dump("t2");
await page.keyboard.press("p");
await page.waitForTimeout(300);
await page.screenshot({ path: "verification/_collideP.png" });
await browser.close();
console.log("done");
