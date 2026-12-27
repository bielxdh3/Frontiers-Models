import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?throw=pink", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#clear");
await page.waitForTimeout(400);
await page.locator("#speed").fill("42");
await page.mouse.move(960, 520);
for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(30); }
const tools = page.locator("#hotbar .tool");
await tools.nth(4).click();
await page.locator('[data-body="earth"]').click();
await page.waitForTimeout(120);
await page.mouse.click(480, 520);
await page.waitForTimeout(200);
await page.locator('[data-body="mars"]').click();
await page.waitForTimeout(120);
await page.mouse.click(1400, 520);
await page.waitForTimeout(700);
await tools.nth(0).click();
const pos = await page.evaluate(() => {
  const app = window.__orbit;
  const screen = (name) => {
    const body = app.bodies.find((b) => b.nameId === name);
    const vis = app.view.visuals.get(body.id);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  };
  return { e: screen("earth"), m: screen("mars") };
});
await page.mouse.move(pos.m.x, pos.m.y);
await page.mouse.down();
await page.mouse.move(pos.m.x - 30, pos.m.y + 8, { steps: 6 });
const midX = pos.m.x + (pos.e.x - pos.m.x) * 0.42;
const midY = pos.m.y + (pos.e.y - pos.m.y) * 0.42;
await page.mouse.move(midX, midY, { steps: 12 });
await page.mouse.move(pos.m.x + (pos.e.x - pos.m.x) * 0.62, pos.m.y + (pos.e.y - pos.m.y) * 0.62, { steps: 3 });
await page.mouse.up();
await page.locator("#speed").fill("28");
await page.waitForFunction(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return e && m && Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) < 9800;
}, { timeout: 20000 });
await page.waitForTimeout(400);
const info = await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  const vis = app.view.visuals.get(e.id);
  const mat = vis.mesh.material;
  return {
    sep: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z),
    heat: e.heat, deformed: e.deformed, opened: e.opened, particles: e.particles, scar: e.scar,
    meshVisible: vis.mesh.visible,
    emissive: mat.emissiveIntensity,
    color: mat.color?.getHex?.(),
    clouds: vis.clouds?.visible,
    fill: app.view.fill.intensity,
    groups: [...app.view.particleGroups.values()].map((mesh) => mesh.count),
  };
});
console.log(info);
await page.screenshot({ path: "tmp-gpu/fixshots/pink-before.png" });
await page.evaluate(() => {
  const app = window.__orbit;
  for (const mesh of app.view.particleGroups.values()) mesh.count = 0;
  app.view.particlePoints.visible = false;
});
await page.waitForTimeout(50);
await page.screenshot({ path: "tmp-gpu/fixshots/pink-noparticles.png" });
await browser.close();
