import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?fourb=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, follow: app.follow, flying: app.flying, dist: app.dist };
  }, id);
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
    return { sep: a && b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : 1e12, spread, nova: app.supernova?.r ?? 0, dist: app.dist, follow: app.follow, tool: app.tool, particles: app.sph.count };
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
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}
async function bring(id) {
  for (let i = 0; i < 16; i++) {
    const p = await screenOf(id);
    if (p && p.z < 1 && p.x > 140 && p.x < 1780 && p.y > 120 && p.y < 940) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(960 + (p && p.x < 960 ? -150 : 150), 540, { steps: 8 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(160);
  }
  return screenOf(id);
}

await page.keyboard.press("Escape");
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="blackhole"]');
console.log("bh", await waitUntil((s) => s.sep < 270000, 90000));
await page.waitForTimeout(5000);
console.log("bh shot", await sample());
await shot("17-black-hole.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
const earth = await bring("earth");
console.log("earth overview", earth);
if (earth) {
  await page.mouse.dblclick(earth.x, earth.y + 36);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    const s = await screenOf("earth");
    if (s && s.follow === "earth" && !s.flying) break;
    await page.waitForTimeout(200);
  }
}
for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 260);
await page.waitForTimeout(250);
console.log("sculpt cam", await screenOf("earth"), await sample());
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(640, 300);
await page.mouse.down();
await page.mouse.move(1040, 300, { steps: 12 });
await page.mouse.move(1040, 680, { steps: 12 });
await page.mouse.move(640, 680, { steps: 12 });
await page.mouse.move(640, 300, { steps: 12 });
await page.mouse.up();
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await page.click("#scale-prop");
await page.waitForTimeout(250);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await bring("sun");
console.log("sun", sun);
if (sun) await page.mouse.click(sun.x, sun.y + 20);
console.log("nova", await waitUntil((s) => s.nova > 1.52e8, 40000));
await shot("23-supernova.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await page.click("#scale-exp");
await page.click("#scenarios");
await page.waitForTimeout(200);
await page.click('[data-sc="moonbirth"]');
console.log("xray", await waitUntil((s) => s.sep < 9900, 120000));
await page.waitForTimeout(700);
await page.locator("#hotbar .tool").nth(19).click();
const e2 = await screenOf("earth");
console.log("earth", e2, await sample());
if (e2) await page.mouse.click(e2.x, Math.min(880, e2.y + 130));
await page.waitForTimeout(500);
console.log("xray after", await sample(), await screenOf("earth"));
await shot("24-xray.png");

await browser.close();
console.log("four done");
