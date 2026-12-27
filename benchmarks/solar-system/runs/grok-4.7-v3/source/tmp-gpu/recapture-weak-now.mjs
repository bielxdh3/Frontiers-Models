import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?recap=weak", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const hole = app.bodies.find((b) => b.kind === "blackhole");
    const other = mars ?? hole;
    let spread = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i += 3) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      spread = Math.max(spread, Math.hypot(
        p[o] + app.sph.origin.x - (earth?.x ?? 0),
        p[o + 1] + app.sph.origin.y - (earth?.y ?? 0),
        p[o + 2] + app.sph.origin.z - (earth?.z ?? 0),
      ));
    }
    return {
      sep: earth && other ? Math.hypot(earth.x - other.x, earth.y - other.y, earth.z - other.z) : 1e12,
      spread,
      deformed: !!earth?.deformed,
      particles: app.sph.count,
      fps: app.fps,
    };
  });
}

async function scenario(id) {
  await page.keyboard.press("Escape");
  if (!(await page.locator(`[data-sc="${id}"]`).count())) await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}

async function waitUntil(pred, ms) {
  const t0 = Date.now();
  let last = await sample();
  while (Date.now() - t0 < ms) {
    last = await sample();
    if (pred(last)) return last;
    await page.waitForTimeout(250);
  }
  return last;
}

async function zoomOut(n) {
  await page.mouse.move(960, 500);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 380);
    await page.waitForTimeout(80);
  }
}

await scenario("moonbirth");
let s = await waitUntil((x) => x.sep < 14500 && x.sep > 11800, 50000);
console.log("before", s);
await page.screenshot({ path: "verification/11-before-contact.png" });
s = await waitUntil((x) => x.sep < 10100, 30000);
console.log("contact", s);
await page.screenshot({ path: "verification/12-contact.png" });
await page.keyboard.press("p");
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/14-particles.png" });
await page.keyboard.press("p");
s = await waitUntil((x) => x.sep > 16000, 50000);
await zoomOut(3);
await page.waitForTimeout(400);
console.log("disc", await sample());
await page.screenshot({ path: "verification/13-debris-disc.png" });

await scenario("grazing");
let minSep = 1e12;
s = await waitUntil((x) => {
  minSep = Math.min(minSep, x.sep);
  return minSep < 11000 && x.sep > minSep + 1800;
}, 80000);
await zoomOut(2);
console.log("grazing", s, "min", minSep);
await page.screenshot({ path: "verification/15-grazing.png" });

await scenario("fast");
s = await waitUntil((x) => x.sep < 10000, 40000);
console.log("fast-contact", s);
s = await waitUntil((x) => x.sep > 18000 && x.spread > 16000, 50000);
await zoomOut(6);
await page.waitForTimeout(500);
console.log("fast-after", await sample());
await page.screenshot({ path: "verification/16-shattered.png" });

await scenario("blackhole");
s = await waitUntil((x) => x.spread > 14000, 80000);
await zoomOut(2);
await page.waitForTimeout(400);
console.log("bh", await sample());
await page.screenshot({ path: "verification/17-black-hole.png" });

await browser.close();
console.log("recapture weak done");
