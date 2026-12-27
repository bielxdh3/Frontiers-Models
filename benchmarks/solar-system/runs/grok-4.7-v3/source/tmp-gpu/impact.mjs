import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/?v=9", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click("[data-sc='slow']");

const dump = async (tag) => {
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const sep = earth && mars ? Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z) : 0;
    return { count: app.sph.count, sep, rmsE: earth?.particles ? app.sph.radiusRms(app.bodyIndex(earth)) : 0, fps: app.fps };
  });
  console.log(tag, JSON.stringify(s));
  return s;
};

for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(4000);
  const s = await dump("t" + i);
  if (s.sep < 14000) {
    await page.screenshot({ path: "verification/_before.png" });
  }
  if (s.sep < 9800) {
    await page.screenshot({ path: "verification/_contact.png" });
    break;
  }
}
await page.waitForTimeout(5000);
await dump("after");
await page.screenshot({ path: "verification/_after.png" });
await page.keyboard.press("p");
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/_afterP.png" });
await browser.close();
console.log("done");
