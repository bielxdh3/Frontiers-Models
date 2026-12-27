import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(300);
}

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
    const p = app.sph.particles;
    let maxT = 0, live = 0, spread = 0;
    const cx = a?.x ?? 0, cy = a?.y ?? 0, cz = a?.z ?? 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, p[o + 7]);
      const dx = p[o] + app.sph.origin.x - cx;
      const dy = p[o + 1] + app.sph.origin.y - cy;
      const dz = p[o + 2] + app.sph.origin.z - cz;
      spread = Math.max(spread, Math.hypot(dx, dy, dz));
    }
    return {
      sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : -1,
      heat: a?.heat ?? 0,
      scar: a?.scar ?? 0,
      deformed: !!a?.deformed,
      particles: app.sph.count,
      live,
      maxT,
      spread,
      fps: app.fps,
      paused: app.clock.paused,
    };
  });
}

for (const id of ["moonbirth", "grazing", "fast", "blackhole"]) {
  await scenario(id);
  console.log("SCENARIO", id);
  const t0 = Date.now();
  let minSep = 1e12;
  while (Date.now() - t0 < (id === "blackhole" ? 28000 : 22000)) {
    const s = await sample();
    minSep = Math.min(minSep, s.sep);
    if ((Date.now() - t0) % 2000 < 450) console.log(id, Math.round(Date.now() - t0), JSON.stringify(s));
    await page.waitForTimeout(400);
  }
  const end = await sample();
  console.log("END", id, "minSep", minSep, JSON.stringify(end));
  await page.screenshot({ path: `verification/_diag-${id}.png` });
}

await browser.close();
console.log("diag done");
