import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?v=23", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.waitForTimeout(1400);
await page.screenshot({ path: "verification/_opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
await page.screenshot({ path: "verification/_overview.png" });
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click("[data-sc='moonbirth']");
await page.waitForTimeout(2500);
await page.screenshot({ path: "verification/_before.png" });
await page.waitForTimeout(12000);
await page.screenshot({ path: "verification/_contact.png" });
await page.keyboard.press("p");
await page.waitForTimeout(300);
await page.screenshot({ path: "verification/_collideP.png" });
const info = await page.evaluate(() => {
  const app = window.__orbit;
  const earth = app.bodies.find((b) => b.id === "earth");
  const mars = app.bodies.find((b) => b.id === "mars");
  return {
    clock: document.getElementById("clock")?.textContent,
    sep: earth && mars ? Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z) : null,
    earthP: earth?.particles,
    marsP: mars?.particles,
    earthDef: earth?.deformed,
    marsDef: mars?.deformed,
    count: app.sph.count,
    temp0: app.sph.particles[7],
  };
});
console.log(JSON.stringify(info));
await browser.close();
