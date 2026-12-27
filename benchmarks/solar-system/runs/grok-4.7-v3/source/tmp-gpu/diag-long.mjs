import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=long", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(250);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function scenario(id) {
  await page.keyboard.press("Escape");
  const open = await page.locator(`[data-sc="${id}"]`).count();
  if (!open) await page.click("#scenarios");
  await page.waitForTimeout(180);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const hole = app.bodies.find((b) => b.kind === "blackhole");
    const other = mars ?? hole;
    const p = app.sph.particles;
    function stats(body) {
      if (!body) return null;
      const id = app.bodies.indexOf(body) + 1;
      let n = 0, maxR = 0, maxT = 0;
      for (let i = 0; i < app.sph.count; i++) {
        const o = i * 20;
        if (p[o + 3] <= 0 || (p[o + 10] | 0) !== id) continue;
        n++;
        maxR = Math.max(maxR, Math.hypot(p[o] + app.sph.origin.x - body.x, p[o + 1] + app.sph.origin.y - body.y, p[o + 2] + app.sph.origin.z - body.z));
        maxT = Math.max(maxT, p[o + 7]);
      }
      return { n, maxR: Math.round(maxR), maxT: Math.round(maxT), particles: !!body.particles, deformed: !!body.deformed, rest: Math.round(body.restRms || 0) };
    }
    return {
      sep: earth && other ? Math.round(Math.hypot(earth.x - other.x, earth.y - other.y, earth.z - other.z)) : -1,
      rel: earth && other ? +Math.hypot(earth.vx - other.vx, earth.vy - other.vy, earth.vz - other.vz).toFixed(2) : -1,
      earth: stats(earth),
      other: stats(other),
      count: app.sph.count,
      fps: +app.fps.toFixed(1),
      rate: Math.round(app.clock.achieved || 0),
    };
  });
}

async function run(id, ms, shotEvery) {
  await scenario(id);
  console.log("SCENARIO", id, JSON.stringify(await sample()));
  const t0 = Date.now();
  let last = 0, shot = 0;
  while (Date.now() - t0 < ms) {
    const s = await sample();
    const t = Date.now() - t0;
    if (t - last > 4000) {
      console.log(id, (t / 1000).toFixed(1), JSON.stringify(s));
      last = t;
    }
    if (t > shotEvery * (shot + 1)) {
      shot++;
      await page.screenshot({ path: `tmp-gpu/long-${id}-${shot}.png` });
    }
    await page.waitForTimeout(400);
  }
  console.log("END", id, JSON.stringify(await sample()));
}

await run("fast", 70000, 14000);
await run("moonbirth", 110000, 22000);
await run("blackhole", 80000, 16000);
await browser.close();
console.log("diag-long done");
