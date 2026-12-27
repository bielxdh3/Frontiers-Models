import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?io=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.evaluate(() => window.__orbit.flyToBody("jupiter"));
await page.waitForTimeout(2500);
await page.evaluate(() => window.__orbit.flyToBody("io"));
for (let i = 0; i < 8; i++) {
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const b = app.bodies.find((x) => x.id === "io");
    const flyOff = Math.hypot(app.flyTo.x - b.x, app.flyTo.y - b.y, app.flyTo.z - b.z);
    return {
      flying: app.flying,
      flyT: app.flyT,
      dist: app.dist,
      camBody: Math.hypot(app.camPos.x - b.x, app.camPos.y - b.y, app.camPos.z - b.z),
      flyOff,
      radius: b.radius,
    };
  });
  console.log(i, s);
  await page.waitForTimeout(400);
}
await browser.close();
