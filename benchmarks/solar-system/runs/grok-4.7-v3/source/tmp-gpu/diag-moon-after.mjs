import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=moon", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(250);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(180);
await page.click('[data-sc="moonbirth"]');

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const p = app.sph.particles;
    let far = 0, live = 0, maxR = 0;
    const cx = earth?.x ?? 0, cy = earth?.y ?? 0, cz = earth?.z ?? 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      const d = Math.hypot(p[o] + app.sph.origin.x - cx, p[o + 1] + app.sph.origin.y - cy, p[o + 2] + app.sph.origin.z - cz);
      maxR = Math.max(maxR, d);
      if (d > 14000 && d < 42000) far++;
    }
    return {
      sep: earth && mars ? Math.round(Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z)) : -1,
      rel: earth && mars ? +Math.hypot(earth.vx - mars.vx, earth.vy - mars.vy, earth.vz - mars.vz).toFixed(2) : -1,
      live, far, maxR: Math.round(maxR),
      earthDef: !!earth?.deformed, marsAlive: !!mars?.alive, marsPart: !!mars?.particles,
      fps: +app.fps.toFixed(1),
    };
  });
}

const t0 = Date.now();
let contacted = false, contactAt = 0, shot = 0;
while (Date.now() - t0 < 180000) {
  const s = await sample();
  const t = Date.now() - t0;
  if (t % 4000 < 500) console.log((t / 1000).toFixed(1), JSON.stringify(s));
  if (!contacted && s.sep > 0 && s.sep < 10000) {
    contacted = true;
    contactAt = Date.now();
    console.log("CONTACT", JSON.stringify(s));
    await page.screenshot({ path: "tmp-gpu/moon-contact.png" });
  }
  if (contacted && Date.now() - contactAt > (shot + 1) * 8000) {
    shot++;
    await page.mouse.move(960, 540);
    await page.mouse.wheel(0, 420);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `tmp-gpu/moon-after-${shot}.png` });
    console.log("AFTER", shot, JSON.stringify(await sample()));
    if (shot >= 6) break;
  }
  await page.waitForTimeout(400);
}
await browser.close();
console.log("moon-after done");
