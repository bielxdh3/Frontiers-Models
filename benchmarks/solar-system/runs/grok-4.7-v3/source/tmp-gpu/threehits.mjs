import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?hits=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(150);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function run(name, file) {
  await page.click("#scenarios");
  await page.waitForTimeout(120);
  await page.click(`[data-sc="${name}"]`);
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const sep = await page.evaluate(() => {
      const app = window.__orbit;
      const a = app.bodies.find((b) => b.id === "earth");
      const b = app.bodies.find((b) => b.id === "mars");
      if (!a || !b) return 0;
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    });
    if (sep < 10000) break;
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(name === "fast" ? 5000 : 7000);
  const s = await page.evaluate(async () => {
    const app = window.__orbit;
    await app.sph.download();
    const e = app.bodies.find((b) => b.id === "earth");
    const m = app.bodies.find((b) => b.id === "mars");
    let maxT = 0, live = 0;
    for (let i = 0; i < app.sph.count; i++) {
      const o = i * 20;
      if (app.sph.particles[o + 3] <= 0) continue;
      live++;
      maxT = Math.max(maxT, app.sph.particles[o + 7]);
    }
    return {
      sep: e && m ? Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) : null,
      live, maxT,
      earthRms: app.sph.radiusRms(1),
      marsRms: app.sph.radiusRms(2),
      def: !!(e?.deformed || m?.deformed),
    };
  });
  console.log(name, JSON.stringify(s));
  await page.screenshot({ path: `verification/${file}` });
  await page.keyboard.press("p");
  await page.waitForTimeout(150);
  await page.screenshot({ path: `verification/_${name}-p.png` });
  await page.keyboard.press("p");
}

await run("slow", "_slow-now.png");
await run("grazing", "_grazing-now.png");
await run("fast", "_fast-now.png");
await browser.close();
console.log("threehits done");
