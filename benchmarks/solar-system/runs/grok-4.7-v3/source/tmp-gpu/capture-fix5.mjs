import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?fix5=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function scenario(id) {
  await page.keyboard.press("Escape");
  if (!(await page.locator(`[data-sc="${id}"]`).count())) await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(500);
}
async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.kind === "blackhole");
    let spread = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i += 3) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      spread = Math.max(spread, Math.hypot(p[o] + app.sph.origin.x - (a?.x ?? 0), p[o + 1] + app.sph.origin.y - (a?.y ?? 0), p[o + 2] + app.sph.origin.z - (a?.z ?? 0)));
    }
    return { sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : 1e12, spread, particles: app.sph.count, fps: app.fps, opened: !!a?.opened, dist: app.dist };
  });
}

await scenario("blackhole");
const b0 = Date.now();
while (Date.now() - b0 < 150000) {
  const s = await sample();
  console.log("bh", s);
  if (s.opened && s.spread > 13500) break;
  await page.waitForTimeout(350);
}
await page.mouse.move(960, 520);
for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -220);
await page.waitForTimeout(250);
await page.screenshot({ path: "verification/17-black-hole.png" });
console.log("shot 17", await sample());

await page.click("#leave");
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    const vis = body && app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, pred);
}

for (let i = 0; i < 6; i++) {
  const mars = await screenOf("mars");
  if (!mars || mars.z > 1) { await page.waitForTimeout(200); continue; }
  await page.mouse.click(mars.x, mars.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 10000) {
    if (!(await page.evaluate(() => window.__orbit.flying))) break;
    await page.waitForTimeout(120);
  }
  if (await page.evaluate(() => window.__orbit.follow === "mars")) break;
}
await page.mouse.move(960, 520);
for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -180);
await page.waitForTimeout(200);

const drags = [
  [220, 0], [220, 0], [220, 40], [0, 80], [-180, 20], [160, -40],
];
for (let i = 0; i < drags.length; i++) {
  const [dx, dy] = drags[i];
  await page.mouse.move(960, 540);
  await page.mouse.down();
  await page.mouse.move(960 + dx, 540 + dy, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `tmp-gpu/fixshots/mars-${i}.png` });
}
await browser.close();
console.log("fix5 done");
