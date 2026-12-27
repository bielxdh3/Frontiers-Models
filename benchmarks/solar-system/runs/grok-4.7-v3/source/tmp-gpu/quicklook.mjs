import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?quick=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
await page.screenshot({ path: "verification/_overview-now.png" });

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    const b = app.bodies.find((x) => x.id === bodyId);
    return {
      x: (p.x * 0.5 + 0.5) * innerWidth,
      y: (-p.y * 0.5 + 0.5) * innerHeight,
      z: p.z,
      follow: app.follow,
      flying: app.flying,
      dist: app.dist,
      camBody: b ? Math.hypot(app.camPos.x - b.x, app.camPos.y - b.y, app.camPos.z - b.z) : null,
    };
  }, id);
}
async function bring(id) {
  for (let i = 0; i < 14; i++) {
    const p = await screenOf(id);
    if (p && p.z < 1 && p.x > 60 && p.x < 1860 && p.y > 60 && p.y < 1000) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(760, 540, { steps: 6 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(150);
  }
  return screenOf(id);
}
async function fly(id, parent) {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(500);
  if (parent) {
    const pp = await bring(parent);
    await page.mouse.click(pp.x, pp.y);
    await page.waitForTimeout(2600);
  }
  const p = await bring(id);
  console.log("click", id, p);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(2800);
  console.log("arrived", id, await screenOf(id));
}

await fly("io", "jupiter");
await page.screenshot({ path: "verification/_io-now.png" });
await fly("enceladus", "saturn");
await page.screenshot({ path: "verification/_enc-now.png" });
await fly("earth");
await page.screenshot({ path: "verification/_earth-now.png" });

await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="moonbirth"]');
const t0 = Date.now();
while (Date.now() - t0 < 80000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 9900) break;
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1800);
await page.screenshot({ path: "verification/_contact-now.png" });

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="blackhole"]');
const t1 = Date.now();
while (Date.now() - t1 < 70000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.kind === "blackhole");
    return { sep: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), particles: app.sph.count, dist: app.dist };
  });
  if (sep.sep < 290000) {
    console.log("bh", sep);
    break;
  }
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2000);
await page.screenshot({ path: "verification/_bh-now.png" });

await page.click("#restart");
await page.waitForTimeout(400);
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
await page.locator("#hotbar .tool").nth(17).click();
await page.mouse.click(960, 540);
await page.waitForTimeout(7000);
const nova = await page.evaluate(() => ({ r: window.__orbit.supernova?.r, sun: window.__orbit.bodies.find((b) => b.kind === "star")?.radius, shell: window.__orbit.view.shell.visible, scale: window.__orbit.view.shell.scale.x }));
console.log("nova", nova);
await page.screenshot({ path: "verification/_nova-now.png" });
await browser.close();
