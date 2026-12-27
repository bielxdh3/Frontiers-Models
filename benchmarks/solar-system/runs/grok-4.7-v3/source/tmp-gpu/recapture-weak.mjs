import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?weak=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.waitForTimeout(2200);
await page.keyboard.press("Escape");
await page.waitForTimeout(500);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, follow: app.follow, flying: app.flying };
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
    if (pp) {
      await page.mouse.click(pp.x, pp.y);
      await waitFlight(parent);
    }
  }
  const p = await bringOnScreen(id);
  if (!p) throw new Error("missing " + id);
  await page.mouse.click(p.x, p.y);
  await waitFlight(id);
  await page.waitForTimeout(400);
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}
async function sample() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
    let spread = 0;
    const p = app.sph.particles;
    for (let i = 0; i < app.sph.count; i += 2) {
      const o = i * 20;
      if (p[o + 3] <= 0) continue;
      spread = Math.max(spread, Math.hypot(p[o] + app.sph.origin.x - (a?.x ?? 0), p[o + 1] + app.sph.origin.y - (a?.y ?? 0), p[o + 2] + app.sph.origin.z - (a?.z ?? 0)));
    }
    return {
      sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : 1e12,
      deformed: !!a?.deformed,
      spread,
      particles: app.sph.count,
      paused: app.clock.paused,
      nova: app.supernova?.r ?? 0,
    };
  });
}
async function waitUntil(fn, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await sample();
    if (fn(s)) return s;
    await page.waitForTimeout(250);
  }
  return sample();
}
async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}

await fly("saturn");
for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -280);
await page.waitForTimeout(300);
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(960, 700, { steps: 8 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(300);
await shot("07-inside-rings.png");

await fly("io", "jupiter");
await shot("08-io.png");
await fly("mars");
for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -240);
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1240, 500, { steps: 12 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(250);
await shot("25-mars.png");

await overview();
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

await scenario("moonbirth");
console.log("before", await waitUntil((s) => s.sep < 14000, 120000));
await shot("11-before-contact.png");
console.log("contact", await waitUntil((s) => s.sep < 9800 && s.deformed, 80000));
await page.waitForTimeout(1800);
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(250);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(22000);
console.log("disc", await sample());
await shot("13-debris-disc.png");

await scenario("grazing");
let minSep = 1e12;
const g0 = Date.now();
while (Date.now() - g0 < 120000) {
  const s = await sample();
  minSep = Math.min(minSep, s.sep);
  if (minSep < 10000 && s.sep > minSep + 1400) break;
  await page.waitForTimeout(300);
}
console.log("grazing", await sample(), "min", minSep);
await shot("15-grazing.png");

await scenario("fast");
console.log("fast", await waitUntil((s) => s.sep < 9800, 90000));
await page.waitForTimeout(14000);
console.log("fast after", await sample());
await shot("16-shattered.png");

await scenario("blackhole");
console.log("bh", await waitUntil((s) => s.spread > 15000 || s.sep < 268000, 90000));
await page.waitForTimeout(2500);
console.log("bh shot", await sample());
await shot("17-black-hole.png");

await scenario("slow");
await page.waitForTimeout(400);
const earth = await bringOnScreen("earth");
if (earth) {
  await page.mouse.dblclick(earth.x, earth.y);
  await page.waitForTimeout(2800);
}
await page.locator("#hotbar .tool").nth(8).click();
const earth2 = await screenOf("earth");
if (earth2) {
  await page.mouse.move(earth2.x - 70, earth2.y);
  await page.mouse.down();
  await page.mouse.move(earth2.x + 80, earth2.y + 18, { steps: 22 });
  await page.waitForTimeout(400);
  await page.mouse.up();
}
await page.waitForTimeout(800);
await shot("18-laser.png");

await page.click("#restart");
await page.waitForTimeout(500);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(620, 300);
await page.mouse.down();
await page.mouse.move(900, 300, { steps: 10 });
await page.mouse.move(900, 560, { steps: 10 });
await page.mouse.move(620, 560, { steps: 10 });
await page.mouse.move(620, 300, { steps: 10 });
await page.mouse.up();
await shot("22-sculpt.png");
const release = page.locator("#sculpt-release");
if (await release.count()) await release.click();

await page.click("#restart");
await page.waitForTimeout(500);
await page.click("#scale-prop");
await page.waitForTimeout(300);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await bringOnScreen("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
console.log("nova", await waitUntil((s) => s.nova > 1.55e8, 40000));
await shot("23-supernova.png");

await scenario("moonbirth");
console.log("xray", await waitUntil((s) => s.sep < 9900 && s.deformed, 120000));
await page.waitForTimeout(1200);
const hit = await screenOf("earth");
if (hit) {
  await page.mouse.dblclick(hit.x, hit.y);
  await page.waitForTimeout(2200);
}
await page.locator("#hotbar .tool").nth(19).click();
const hit2 = await screenOf("earth");
if (hit2) await page.mouse.click(hit2.x, hit2.y);
await page.waitForTimeout(500);
await shot("24-xray.png");

await browser.close();
console.log("weak recapture done");
