import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=2", { waitUntil: "domcontentloaded" });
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
    let maxT = 0, live = 0, spread = 0, far = 0;
    const cx = a?.x ?? 0, cy = a?.y ?? 0, cz = a?.z ?? 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, p[o + 7]);
      const dx = p[o] + app.sph.origin.x - cx;
      const dy = p[o + 1] + app.sph.origin.y - cy;
      const dz = p[o + 2] + app.sph.origin.z - cz;
      const d = Math.hypot(dx, dy, dz);
      spread = Math.max(spread, d);
      if (d > 14000) far++;
    }
    return {
      sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : -1,
      heat: a?.heat ?? 0,
      scar: a?.scar ?? 0,
      deformed: !!a?.deformed,
      live,
      maxT,
      spread,
      far,
      fps: app.fps,
    };
  });
}

async function run(id, ms, stop) {
  await scenario(id);
  console.log("SCENARIO", id);
  const t0 = Date.now();
  let minSep = 1e12;
  let shot = false;
  while (Date.now() - t0 < ms) {
    const s = await sample();
    minSep = Math.min(minSep, s.sep);
    if ((Date.now() - t0) % 3000 < 500) console.log(id, Math.round((Date.now() - t0) / 1000), JSON.stringify(s));
    if (!shot && stop(s, minSep)) {
      await page.screenshot({ path: `verification/_diag2-${id}.png` });
      console.log("SHOT", id, JSON.stringify(s));
      shot = true;
      if (id !== "moonbirth") break;
    }
    await page.waitForTimeout(400);
  }
  if (!shot) await page.screenshot({ path: `verification/_diag2-${id}.png` });
  console.log("END", id, "minSep", minSep, JSON.stringify(await sample()));
}

await run("fast", 50000, (s) => s.sep < 9800 && s.deformed);
await page.waitForTimeout(8000);
await page.screenshot({ path: "verification/_diag2-fast-after.png" });
await run("moonbirth", 110000, (s) => s.sep < 9900);
await page.waitForTimeout(12000);
await page.screenshot({ path: "verification/_diag2-moonbirth-after.png" });
await run("grazing", 90000, (s, minSep) => minSep < 10000 && s.sep > minSep + 1600);
await run("blackhole", 70000, (s) => s.sep < 275000 || s.spread > 18000);

await browser.close();
console.log("diag2 done");
