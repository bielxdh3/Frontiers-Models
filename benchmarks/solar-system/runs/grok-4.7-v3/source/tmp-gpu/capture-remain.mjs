import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?remain=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    if (!app) return null;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, follow: app.follow, flying: app.flying, dist: app.dist };
  }, id);
}
async function overview() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(700);
}
async function waitFlight(id) {
  const t0 = Date.now();
  while (Date.now() - t0 < 9000) {
    const s = await screenOf(id);
    if (s && s.follow === id && !s.flying) return s;
    await page.waitForTimeout(200);
  }
  return screenOf(id);
}
async function bringOnScreen(id) {
  for (let i = 0; i < 16; i++) {
    const p = await screenOf(id);
    if (p && p.z < 1 && p.x > 80 && p.x < 1840 && p.y > 80 && p.y < 980) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(960 + (p && p.x < 960 ? -180 : 180), 540, { steps: 8 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(200);
  }
  return screenOf(id);
}
async function fly(id, parent) {
  await overview();
  if (parent) {
    const pp = await bringOnScreen(parent);
    if (!pp) throw new Error("missing parent " + parent);
    await page.mouse.click(pp.x, pp.y);
    await waitFlight(parent);
    await page.waitForTimeout(400);
  }
  const p = await bringOnScreen(id);
  if (!p || p.x < 8 || p.x > 1910 || p.y < 8 || p.y > 1070) throw new Error("offscreen " + id);
  await page.mouse.click(p.x, p.y);
  await waitFlight(id);
  await page.waitForTimeout(400);
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}
async function enterSandbox() {
  await page.click("#sandbox");
  await page.waitForTimeout(300);
  const skip = page.locator("#tut-skip");
  if (await skip.count()) await skip.click();
  await page.keyboard.press("Escape");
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
    if (!app) return { sep: 1e12, particles: 0, fps: 0, spread: 0, opened: false };
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
    let spread = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i += 4) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      spread = Math.max(spread, Math.hypot(p[o] + app.sph.origin.x - (a?.x ?? 0), p[o + 1] + app.sph.origin.y - (a?.y ?? 0), p[o + 2] + app.sph.origin.z - (a?.z ?? 0)));
    }
    return {
      sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : 1e12,
      particles: app.sph.count,
      fps: app.fps,
      spread,
      opened: !!a?.opened,
      heat: a?.heat ?? 0,
    };
  });
}
async function waitSep(limit, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await sample();
    if (s.sep < limit) return s;
    await page.waitForTimeout(250);
  }
  return sample();
}
async function flyEarthSandbox() {
  await overview();
  for (let i = 0; i < 6; i++) {
    const earth = await screenOf("earth");
    if (!earth) continue;
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit?.flying))) break;
      await page.waitForTimeout(100);
    }
    if (await page.evaluate(() => window.__orbit?.follow === "earth" && window.__orbit.dist < 90000)) return;
  }
}

await fly("saturn");
for (let i = 0; i < 8; i++) {
  await page.mouse.wheel(0, -360);
  await page.waitForTimeout(40);
}
await page.mouse.move(960, 500);
await page.mouse.down({ button: "right" });
await page.mouse.move(960, 700, { steps: 10 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(300);
await shot("07-inside-rings.png");

await fly("mars");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(760, 500, { steps: 12 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(250);
await shot("25-mars.png");

await fly("enceladus", "saturn");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(960, 620, { steps: 8 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(250);
await shot("26-enceladus.png");

await overview();
await enterSandbox();

await scenario("moonbirth");
console.log("contact", await waitSep(9800, 50000));
await page.waitForTimeout(1100);
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(250);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(16000);
await shot("13-debris-disc.png");

await scenario("grazing");
console.log("grazing contact", await waitSep(10200, 90000));
const g0 = Date.now();
while (Date.now() - g0 < 50000) {
  const s = await sample();
  if (s.sep > 18000) break;
  await page.waitForTimeout(300);
}
console.log("grazing after", await sample());
await shot("15-grazing.png");

await scenario("fast");
console.log("fast contact", await waitSep(10200, 90000));
const f0 = Date.now();
while (Date.now() - f0 < 16000) {
  const s = await sample();
  if (s.spread > 22000 || s.opened) break;
  await page.waitForTimeout(300);
}
console.log("fast after", await sample());
await shot("16-shattered.png");

await scenario("blackhole");
const b0 = Date.now();
while (Date.now() - b0 < 120000) {
  const s = await sample();
  console.log("bh", s.sep, s.spread, s.fps);
  if (s.sep < 290000 || s.spread > 18000) break;
  await page.waitForTimeout(400);
}
await page.waitForTimeout(1800);
await shot("17-black-hole.png");

await page.click("#restart");
await page.waitForTimeout(400);
await flyEarthSandbox();
await page.locator("#hotbar .tool").nth(8).click();
let earth = await screenOf("earth");
if (earth) {
  await page.mouse.move(earth.x - 80, earth.y - 10);
  await page.mouse.down();
  await page.mouse.move(earth.x + 90, earth.y + 24, { steps: 24 });
  await page.waitForTimeout(900);
  await page.mouse.up();
}
await page.waitForTimeout(350);
await shot("18-laser.png");

await page.click("#clear");
await page.waitForTimeout(300);
await page.mouse.move(960, 520);
for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 260);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(700, 360);
await page.mouse.down();
await page.mouse.move(1100, 360, { steps: 12 });
await page.mouse.move(1100, 640, { steps: 12 });
await page.mouse.move(700, 640, { steps: 12 });
await page.mouse.move(700, 360, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(200);
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(500);
await overview();
await page.locator("#hotbar .tool").nth(17).click();
const sun = await bringOnScreen("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
const n0 = Date.now();
while (Date.now() - n0 < 25000) {
  const r = await page.evaluate(() => window.__orbit?.supernova?.r ?? 0);
  console.log("nova r", r);
  if (r > 1.65e8) break;
  await page.waitForTimeout(400);
}
await shot("23-supernova.png");

await scenario("moonbirth");
console.log("xray contact", await waitSep(9800, 90000));
await page.waitForTimeout(1200);
await page.locator("#hotbar .tool").nth(19).click();
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(400);
await shot("24-xray.png");

await page.click("#clear");
await page.waitForTimeout(300);
await page.locator("#hotbar .tool").nth(4).click();
await page.mouse.click(960, 500);
await page.waitForTimeout(400);
await flyEarthSandbox();
await shot("19-empty-space.png");

await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(400);
await shot("20-ui-1280.png");
await page.setViewportSize({ width: 2560, height: 1440 });
await page.waitForTimeout(400);
await shot("21-ui-2560.png");

console.log("remain done", await sample());
await browser.close();
