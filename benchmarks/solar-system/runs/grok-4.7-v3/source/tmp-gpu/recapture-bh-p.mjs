import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?recap=bhp", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const earth = app.bodies.find((b) => b.id === "earth");
    const mars = app.bodies.find((b) => b.id === "mars");
    const hole = app.bodies.find((b) => b.kind === "blackhole");
    const other = mars ?? hole;
    let spread = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i += 2) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      spread = Math.max(spread, Math.hypot(p[o] + app.sph.origin.x - (earth?.x ?? 0), p[o + 1] + app.sph.origin.y - (earth?.y ?? 0), p[o + 2] + app.sph.origin.z - (earth?.z ?? 0)));
    }
    return { sep: earth && other ? Math.hypot(earth.x - other.x, earth.y - other.y, earth.z - other.z) : 1e12, spread, dist: app.dist, particles: app.sph.count };
  });
}
async function scenario(id) {
  if (!(await page.locator(`[data-sc="${id}"]`).count())) await page.click("#scenarios");
  await page.waitForTimeout(180);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(350);
}
async function waitUntil(pred, ms) {
  const t0 = Date.now();
  let last = await sample();
  while (Date.now() - t0 < ms) {
    last = await sample();
    if (pred(last)) return last;
    await page.waitForTimeout(220);
  }
  return last;
}

await scenario("moonbirth");
let s = await waitUntil((x) => x.sep < 10100, 60000);
await page.keyboard.press("p");
await page.waitForTimeout(500);
console.log("p", await sample());
await page.screenshot({ path: "verification/14-particles.png" });
await page.keyboard.press("p");

await scenario("blackhole");
s = await waitUntil((x) => x.spread > 17500, 90000);
console.log("bh-stretch", s);
await page.mouse.move(960, 520);
await page.mouse.wheel(0, -280);
await page.waitForTimeout(300);
await page.mouse.down({ button: "right" });
await page.mouse.move(1180, 460, { steps: 10 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(400);
console.log("bh-shot", await sample());
await page.screenshot({ path: "verification/17-black-hole.png" });
await browser.close();
console.log("bh-p done");
