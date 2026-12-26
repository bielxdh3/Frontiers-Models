import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?v=25", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.click("[data-sc='moonbirth']");
const sep = async () => page.evaluate(() => {
  const app = window.__orbit;
  const a = app.bodies.find((b) => b.id === "earth");
  const b = app.bodies.find((b) => b.id === "mars");
  return {
    sep: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
    def: !!(a.deformed || b.deformed),
    clock: document.querySelector("#clock, .clock, #place")?.textContent ?? "",
    temp: app.sph.particles[7],
  };
});
let shotBefore = false;
for (let i = 0; i < 80; i++) {
  const s = await sep();
  console.log(i, JSON.stringify(s));
  if (!shotBefore && s.sep < 14000) {
    await page.screenshot({ path: "verification/_before.png" });
    shotBefore = true;
  }
  if (s.sep < 9800 || s.def) {
    await page.screenshot({ path: "verification/_contact.png" });
    await page.keyboard.press("p");
    await page.waitForTimeout(200);
    await page.screenshot({ path: "verification/_collideP.png" });
    await page.keyboard.press("p");
    break;
  }
  await page.waitForTimeout(1000);
}
await page.waitForTimeout(8000);
await page.screenshot({ path: "verification/_after.png" });
await browser.close();
