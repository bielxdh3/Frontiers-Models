import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?fix4=1", { waitUntil: "domcontentloaded" });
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
    return { id: body.id, x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, particles: body.particles, opened: !!body.opened };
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
let minSep = 1e12;
const b0 = Date.now();
while (Date.now() - b0 < 150000) {
  const s = await sample();
  minSep = Math.min(minSep, s.sep);
  console.log("bh", s);
  if (s.spread > 28000 || (s.sep > minSep + 8000 && s.spread > 14000)) break;
  await page.waitForTimeout(400);
}
await page.mouse.move(960, 520);
for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 220);
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/17-black-hole.png" });
console.log("shot 17", await sample());

await page.click("#clear");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(4).click();
await page.locator('[data-body="earth"]').click();
await page.mouse.click(960, 520);
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await page.waitForTimeout(200);
console.log("placed", await screenOf("earth"), await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  return { n: app.bodies.length, particles: e?.particles, opened: !!e?.opened, count: app.sph.count, dist: app.dist, tool: app.tool };
}));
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
  const st = await page.evaluate(() => ({ follow: window.__orbit.follow, dist: window.__orbit.dist, particles: window.__orbit.bodies[0]?.particles }));
  console.log("flew", st);
  if (st.follow && st.dist < 90000) break;
}
await page.mouse.move(960, 520);
for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -180);
await page.waitForTimeout(300);
await page.screenshot({ path: "verification/19-empty-space.png" });
await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/20-ui-1280.png" });
await page.setViewportSize({ width: 2560, height: 1440 });
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/21-ui-2560.png" });
await page.setViewportSize({ width: 1920, height: 1080 });

await page.click("#leave");
await page.waitForTimeout(500);
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
for (let i = 0; i < 6; i++) {
  const mars = await screenOf("mars");
  console.log("mars", mars);
  if (!mars || mars.z > 1) {
    await page.waitForTimeout(200);
    continue;
  }
  await page.mouse.click(mars.x, mars.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 10000) {
    if (!(await page.evaluate(() => window.__orbit.flying))) break;
    await page.waitForTimeout(120);
  }
  if (await page.evaluate(() => window.__orbit.follow === "mars")) break;
}
await page.mouse.move(960, 520);
for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -200);
await page.mouse.move(960, 540);
await page.mouse.down();
await page.mouse.move(1180, 620, { steps: 16 });
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: "verification/25-mars.png" });
console.log("shot 25", await page.evaluate(() => ({ follow: window.__orbit.follow, dist: window.__orbit.dist })));

await browser.close();
console.log("fix4 done");
