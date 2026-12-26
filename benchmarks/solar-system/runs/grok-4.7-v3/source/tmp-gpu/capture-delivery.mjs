import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?delivery=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.waitForTimeout(2400);
await page.screenshot({ path: "verification/01-opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(800);
await page.screenshot({ path: "verification/02-overview.png" });

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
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
  console.log("fly", id, p);
  if (!p || p.x < 8 || p.x > 1910 || p.y < 8 || p.y > 1070) throw new Error("offscreen " + id);
  await page.mouse.click(p.x, p.y);
  const arrived = await waitFlight(id);
  console.log("arrived", id, arrived);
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
async function sepNow() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
    if (!a || !b) return { sep: 1e12, particles: app.sph.count, follow: app.follow, fps: app.fps };
    return { sep: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), particles: app.sph.count, follow: app.follow, heat: a.heat, fps: app.fps };
  });
}
async function waitSep(limit, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await sepNow();
    if (s.sep < limit) return s;
    await page.waitForTimeout(250);
  }
  return sepNow();
}
async function flyEarthSandbox() {
  await overview();
  for (let i = 0; i < 6; i++) {
    const earth = await screenOf("earth");
    if (!earth) continue;
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit.flying))) break;
      await page.waitForTimeout(100);
    }
    if (await page.evaluate(() => window.__orbit.follow === "earth" && window.__orbit.dist < 90000)) return;
  }
}

await fly("sun");
await shot("03-sun-close.png");
await fly("earth");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1120, 540, { steps: 8 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(200);
await shot("04-earth-terminator.png");
await fly("jupiter");
await shot("05-jupiter.png");
await fly("saturn");
await shot("06-saturn.png");
for (let i = 0; i < 14; i++) {
  await page.mouse.wheel(0, -420);
  await page.waitForTimeout(40);
}
await page.waitForTimeout(400);
await page.mouse.move(960, 500);
await page.mouse.down({ button: "right" });
await page.mouse.move(960, 780, { steps: 10 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(300);
await shot("07-inside-rings.png");
await fly("io", "jupiter");
await shot("08-io.png");
await overview();
await page.click("#scale-prop");
await page.waitForTimeout(500);
await shot("09-proportional.png");
await page.click("#scale-exp");
await fly("mars");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1180, 500, { steps: 10 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(200);
await shot("25-mars.png");
await fly("enceladus", "saturn");
await shot("26-enceladus.png");

await overview();
await enterSandbox();
await overview();
await shot("10-sandbox.png");
console.log("overview fps", await page.evaluate(() => window.__orbit.fps));

await scenario("moonbirth");
console.log("moonbirth approach", await waitSep(14500, 90000));
await shot("11-before-contact.png");
console.log("moonbirth contact", await waitSep(9800, 50000));
await page.waitForTimeout(900);
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(250);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(16000);
await shot("13-debris-disc.png");

await scenario("grazing");
console.log("grazing contact", await waitSep(10200, 90000));
let minSep = 1e12;
const g0 = Date.now();
while (Date.now() - g0 < 40000) {
  const s = await sepNow();
  minSep = Math.min(minSep, s.sep);
  if (s.sep > minSep + 1800 && s.sep > 11000) break;
  await page.waitForTimeout(300);
}
console.log("grazing after", await sepNow());
await shot("15-grazing.png");

await scenario("fast");
console.log("fast contact", await waitSep(10200, 90000));
await page.waitForTimeout(4500);
const fast = await sepNow();
console.log("fast fps", fast);
await shot("16-shattered.png");

await scenario("blackhole");
const b0 = Date.now();
while (Date.now() - b0 < 80000) {
  const s = await sepNow();
  console.log("bh", s);
  if (s.sep < 278000) break;
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2200);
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
  await page.waitForTimeout(800);
  await page.mouse.up();
}
await page.waitForTimeout(400);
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
  const r = await page.evaluate(() => window.__orbit.supernova?.r ?? 0);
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

const gpu = await page.evaluate(async () => {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  const info = adapter?.info ?? {};
  return { vendor: info.vendor, architecture: info.architecture, ua: navigator.userAgent, fps: window.__orbit.fps, particles: window.__orbit.sph.count };
});
console.log("gpu", JSON.stringify(gpu));
await browser.close();
console.log("capture done");
