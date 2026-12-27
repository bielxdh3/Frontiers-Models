import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text()); });
await page.goto("http://127.0.0.1:5173/?diag=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(200);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function snap(label) {
  const info = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const bh = app.bodies.find((b) => b.kind === "blackhole");
    const p = app.sph.particles;
    const n = app.sph.count;
    let maxSp = 0, sumT = 0, maxT = 0, minD = 1e30, maxD = 0, live = 0, maxR = 0;
    let cx = 0, cy = 0, cz = 0, mass = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      const sp = Math.hypot(p[o + 4], p[o + 5], p[o + 6]);
      maxSp = Math.max(maxSp, sp);
      sumT += p[o + 7];
      maxT = Math.max(maxT, p[o + 7]);
      minD = Math.min(minD, p[o + 8]);
      maxD = Math.max(maxD, p[o + 8]);
      if ((p[o + 10] | 0) === 1) {
        cx += p[o]; cy += p[o + 1]; cz += p[o + 2]; mass += p[o + 3];
      }
    }
    if (mass > 0) { cx /= mass; cy /= mass; cz /= mass; }
    for (let i = 0; i < n; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0 || (p[o + 10] | 0) !== 1) continue;
      maxR = Math.max(maxR, Math.hypot(p[o] - cx, p[o + 1] - cy, p[o + 2] - cz));
    }
    const sep = earth && mars ? Math.hypot(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z) : null;
    const bhSep = earth && bh ? Math.hypot(earth.x - bh.x, earth.y - bh.y, earth.z - bh.z) : null;
    return {
      n, live, sep, bhSep,
      earth: earth && { x: earth.x, y: earth.y, z: earth.z, vx: earth.vx, particles: earth.particles, deformed: earth.deformed, rms: earth.particles ? app.sph.radiusRms(1) : null },
      mars: mars && { x: mars.x, particles: mars.particles, deformed: mars.deformed, vx: mars.vx },
      bh: bh && { x: bh.x, mass: bh.mass },
      maxSp, meanT: live ? sumT / live : 0, maxT, minD, maxD, maxR,
      rest: app.sph.rest, h: app.sph.h,
      clock: app.clock.requested, achieved: app.achieved, paused: app.clock.paused,
      mode: app.mode,
    };
  });
  console.log(label, JSON.stringify(info));
}

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="slow"]');
await page.waitForTimeout(400);
await snap("slow-start");
for (let i = 0; i < 16; i++) {
  await page.waitForTimeout(1000);
  await snap("slow-" + (i + 1));
}

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="blackhole"]');
await page.waitForTimeout(400);
await snap("bh-start");
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(1000);
  await snap("bh-" + (i + 1));
}

await browser.close();
console.log("diag done");
