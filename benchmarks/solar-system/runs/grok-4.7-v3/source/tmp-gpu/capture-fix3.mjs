import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?fix3=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    const vis = body && app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { id: body.id, x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, pred);
}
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
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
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

await scenario("fast");
const f0 = Date.now();
while (Date.now() - f0 < 50000) {
  const s = await sample();
  if (s.sep < 10200) break;
  await page.waitForTimeout(250);
}
const f1 = Date.now();
while (Date.now() - f1 < 18000) {
  const s = await sample();
  console.log("fast", s);
  if (s.spread > 28000) break;
  await page.waitForTimeout(300);
}
await page.mouse.move(960, 520);
for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -180);
await page.waitForTimeout(200);
await page.screenshot({ path: "verification/16-shattered.png" });
console.log("shot 16", await sample());

await scenario("blackhole");
const b0 = Date.now();
while (Date.now() - b0 < 120000) {
  const s = await sample();
  console.log("bh", s);
  if (s.spread > 22000 || s.sep < 270000) break;
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2500);
await page.mouse.move(960, 520);
for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -240);
await page.waitForTimeout(300);
await page.screenshot({ path: "verification/17-black-hole.png" });
console.log("shot 17", await sample());

await page.click("#clear");
await page.waitForTimeout(300);
await page.locator("#hotbar .tool").nth(4).click();
await page.locator('[data-body="earth"]').click();
await page.mouse.click(960, 520);
await page.waitForTimeout(400);
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
for (let i = 0; i < 8; i++) {
  const earth = await screenOf("earth");
  console.log("empty earth", earth);
  if (!earth) break;
  await page.mouse.dblclick(earth.x, earth.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    if (!(await page.evaluate(() => window.__orbit.flying))) break;
    await page.waitForTimeout(100);
  }
  if (await page.evaluate(() => window.__orbit.follow && window.__orbit.dist < 90000)) break;
}
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.screenshot({ path: "verification/19-empty-space.png" });
await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/20-ui-1280.png" });
await page.setViewportSize({ width: 2560, height: 1440 });
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/21-ui-2560.png" });
await browser.close();
console.log("fix3 done");
