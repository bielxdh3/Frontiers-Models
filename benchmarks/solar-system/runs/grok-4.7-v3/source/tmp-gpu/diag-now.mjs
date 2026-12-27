import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=now", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(250);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(180);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(250);
}

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const hole = app.bodies.find((b) => b.kind === "blackhole");
    const other = mars ?? hole;
    const p = app.sph.particles;
    const ids = { earth: app.bodies.indexOf(earth) + 1, other: other ? app.bodies.indexOf(other) + 1 : -1 };
    function stats(id, body) {
      let n = 0, maxR = 0, vx = 0, vy = 0, vz = 0, maxT = 0, maxSp = 0;
      const cx = body?.x ?? 0, cy = body?.y ?? 0, cz = body?.z ?? 0;
      for (let i = 0; i < app.sph.count; i++) {
        const o = i * 20;
        if (p[o + 3] <= 0 || (p[o + 10] | 0) !== id) continue;
        n++;
        const dx = p[o] + app.sph.origin.x - cx;
        const dy = p[o + 1] + app.sph.origin.y - cy;
        const dz = p[o + 2] + app.sph.origin.z - cz;
        maxR = Math.max(maxR, Math.hypot(dx, dy, dz));
        vx += p[o + 4]; vy += p[o + 5]; vz += p[o + 6];
        maxT = Math.max(maxT, p[o + 7]);
        maxSp = Math.max(maxSp, Math.hypot(p[o + 4], p[o + 5], p[o + 6]));
      }
      return { n, maxR: Math.round(maxR), maxT: Math.round(maxT), maxSp: +maxSp.toFixed(2), particles: !!body?.particles, deformed: !!body?.deformed };
    }
    return {
      sep: earth && other ? Math.round(Math.hypot(earth.x - other.x, earth.y - other.y, earth.z - other.z)) : -1,
      rel: earth && other ? +Math.hypot(earth.vx - other.vx, earth.vy - other.vy, earth.vz - other.vz).toFixed(2) : -1,
      earth: stats(ids.earth, earth),
      other: other ? stats(ids.other, other) : null,
      count: app.sph.count,
      fps: +app.fps.toFixed(1),
      paused: app.clock.paused,
      rate: Math.round(app.clock.achieved || app.clock.requested),
      follow: app.follow,
      dist: Math.round(app.dist),
    };
  });
}

async function run(id, ms) {
  await scenario(id);
  console.log("SCENARIO", id);
  const t0 = Date.now();
  let last = 0;
  while (Date.now() - t0 < ms) {
    const s = await sample();
    if (Date.now() - last > 2000) {
      console.log(id, ((Date.now() - t0) / 1000).toFixed(1), JSON.stringify(s));
      last = Date.now();
    }
    await page.waitForTimeout(350);
  }
  await page.screenshot({ path: `tmp-gpu/diag-${id}.png` });
  console.log("END", id, JSON.stringify(await sample()));
}

await run("fast", 28000);
await run("moonbirth", 36000);
await run("blackhole", 36000);
await browser.close();
console.log("diag-now done");
