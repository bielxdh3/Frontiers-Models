import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
page.on("console", (msg) => {
  if (msg.type() === "error") console.log("CONSOLE", msg.text());
});
await page.goto("http://127.0.0.1:5173/?v=7", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__orbit && document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

const snap = async (tag) => {
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const p = app.sph.particles;
    const n = app.sph.count;
    let vmax = 0, rmax = 0, dens = 0, rest = 0, mass = 0;
    const sample = [];
    for (let i = 0; i < n; i++) {
      const o = i * 20;
      const r = Math.hypot(p[o], p[o + 1], p[o + 2]);
      const v = Math.hypot(p[o + 4], p[o + 5], p[o + 6]);
      vmax = Math.max(vmax, v);
      rmax = Math.max(rmax, r);
      dens += p[o + 8];
      rest += p[o + 16];
      mass += p[o + 3];
      if (i < 3) sample.push({ x: p[o], y: p[o + 1], z: p[o + 2], v, dens: p[o + 8], pres: p[o + 9], rest: p[o + 16], mass: p[o + 3] });
    }
    return {
      n, h: app.sph.h, origin: app.sph.origin, vmax, rmax,
      dens: dens / Math.max(1, n), rest: rest / Math.max(1, n), mass,
      rms: app.bodies[0] ? app.sph.radiusRms(1) : 0,
      sample,
    };
  });
  console.log(tag, JSON.stringify(s, null, 2));
};

await page.evaluate(() => {
  const app = window.__orbit;
  app.clock.paused = true;
  const earth = app.bodies.find((b) => b.id === "earth");
  app.toParticles(earth);
});
await page.waitForTimeout(200);
await snap("spawn");
await page.evaluate(() => { window.__orbit.clock.paused = false; });
await page.waitForTimeout(1500);
await snap("later");
await page.screenshot({ path: "verification/_lone.png" });
await browser.close();
