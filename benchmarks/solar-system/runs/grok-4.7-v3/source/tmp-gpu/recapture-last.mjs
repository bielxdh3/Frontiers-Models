import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?last=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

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
    if (p && p.z < 1 && p.x > 120 && p.x < 1800 && p.y > 100 && p.y < 960) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(960 + (p && p.x < 960 ? -160 : 160), 540, { steps: 8 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(180);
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
  console.log("arrived", id, await waitFlight(id));
  await page.waitForTimeout(350);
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
    return { sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : 1e12, spread, nova: app.supernova?.r ?? 0, dist: app.dist };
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

await fly("saturn");
await page.mouse.move(1100, 620);
await page.mouse.down({ button: "right" });
await page.mouse.move(1100, 700, { steps: 6 });
await page.mouse.up({ button: "right" });
for (let i = 0; i < 7; i++) await page.mouse.wheel(0, -240);
await page.waitForTimeout(350);
console.log("rings", await screenOf("saturn"));
await shot("07-inside-rings.png");

await fly("mars");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1120, 500, { steps: 8 });
await page.mouse.up({ button: "right" });
await page.waitForTimeout(250);
await shot("25-mars.png");

await overview();
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="blackhole"]');
console.log("bh", await waitUntil((s) => s.sep < 270000, 90000));
await page.waitForTimeout(3500);
console.log("bh shot", await sample());
await shot("17-black-hole.png");

await page.click("#restart");
await page.waitForTimeout(400);
await overview();
for (let i = 0; i < 26; i++) await page.mouse.wheel(0, -340);
await page.waitForTimeout(300);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(700, 320);
await page.mouse.down();
await page.mouse.move(1220, 320, { steps: 14 });
await page.mouse.move(1220, 740, { steps: 14 });
await page.mouse.move(700, 740, { steps: 14 });
await page.mouse.move(700, 320, { steps: 14 });
await page.mouse.up();
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.click("#scale-prop");
await page.waitForTimeout(250);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
console.log("nova", await waitUntil((s) => s.nova > 1.52e8, 40000));
await shot("23-supernova.png");

await page.click("#restart");
await page.waitForTimeout(300);
await page.click("#scale-exp");
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="moonbirth"]');
console.log("xray", await waitUntil((s) => s.sep < 9900, 120000));
await page.waitForTimeout(800);
const earth = await screenOf("earth");
console.log("earth", earth);
if (earth) await page.mouse.click(earth.x, earth.y + 46);
await page.locator("#hotbar .tool").nth(19).click();
const earth2 = await screenOf("earth");
if (earth2) await page.mouse.click(earth2.x, earth2.y + 46);
await page.waitForTimeout(500);
await shot("24-xray.png");

await browser.close();
console.log("last recapture done");
