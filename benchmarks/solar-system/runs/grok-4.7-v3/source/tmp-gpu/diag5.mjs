import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=5", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(120);
await page.click('[data-sc="slow"]');

async function sample() {
  return page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    let maxT = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i++) maxT = Math.max(maxT, p[i * 20 + 7]);
    return {
      sep: Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z),
      maxT,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      def: earth.deformed || mars.deformed,
      achieved: app.achieved,
      fps: Math.round(app.fps),
    };
  });
}

const t0 = Date.now();
while (Date.now() - t0 < 120000) {
  const s = await sample();
  if (s.sep < 10000 || Math.round((Date.now() - t0) / 1000) % 8 === 0) console.log(JSON.stringify(s));
  if (s.sep < 9900) break;
  await page.waitForTimeout(500);
}
await page.screenshot({ path: "verification/_contact-now.png" });
for (const wait of [4000, 8000, 10000]) {
  await page.waitForTimeout(wait);
  console.log("post", JSON.stringify(await sample()));
  await page.screenshot({ path: `verification/_post-${wait}.png` });
}
await page.keyboard.press("p");
await page.waitForTimeout(200);
await page.screenshot({ path: "verification/_after-p.png" });
await browser.close();
console.log("diag5 done");
