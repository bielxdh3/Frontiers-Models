import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?fps=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(2500);

async function sample(ms) {
  const samples = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    samples.push(await page.evaluate(() => {
      const app = window.__orbit;
      let live = 0;
      for (let i = 0; i < app.sph.count; i++) if (app.sph.particles[i * 20 + 3] > 0) live++;
      return { fps: app.fps, particles: live, count: app.sph.count, mode: app.mode };
    }));
    await page.waitForTimeout(250);
  }
  const fps = samples.map((s) => s.fps).filter((n) => n > 1);
  const avg = fps.reduce((a, b) => a + b, 0) / Math.max(1, fps.length);
  const min = Math.min(...fps);
  const max = Math.max(...fps);
  const last = samples[samples.length - 1];
  return { avg: Number(avg.toFixed(1)), min: Number(min.toFixed(1)), max: Number(max.toFixed(1)), particles: last.particles, count: last.count, n: fps.length };
}

console.log("overview", await sample(4000));

await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="fast"]');
await page.waitForTimeout(400);

const t0 = Date.now();
let hit = null;
while (Date.now() - t0 < 70000) {
  hit = await page.evaluate(() => {
    const app = window.__orbit;
    let live = 0;
    for (let i = 0; i < app.sph.count; i++) if (app.sph.particles[i * 20 + 3] > 0) live++;
    return { fps: app.fps, particles: live, count: app.sph.count };
  });
  if (hit.particles > 2000) break;
  await page.waitForTimeout(250);
}
console.log("fast-start", hit);
await page.waitForTimeout(2500);
await page.keyboard.press("p");
await page.waitForTimeout(600);
const hud = await page.locator("#speed-read").textContent();
console.log("fast-hud", hud);
console.log("fast", await sample(5000));
await browser.close();
