import { chromium } from "playwright";
import fs from "node:fs";

fs.mkdirSync("tmp-gpu/fixshots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?throw=dry3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");
await page.click("#clear");
await page.waitForTimeout(400);
await page.locator("#speed").fill("42");
await page.waitForTimeout(150);
await page.mouse.move(960, 520);
for (let i = 0; i < 4; i++) {
  await page.mouse.wheel(0, 240);
  await page.waitForTimeout(35);
}
const tools = page.locator("#hotbar .tool");
await tools.nth(4).click();
await page.waitForTimeout(200);

async function pick(id) {
  for (let i = 0; i < 8; i++) {
    await page.locator(`[data-body="${id}"]`).click();
    await page.waitForTimeout(80);
    if ((await page.evaluate(() => window.__orbit.bodyPick)) === id) return;
  }
  throw new Error("pick " + id);
}

await pick("earth");
await page.mouse.click(480, 520);
await page.waitForTimeout(250);
await pick("mars");
await page.mouse.click(1400, 520);
await page.waitForTimeout(800);

async function screenOf(name) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && b.nameId === fn);
    const vis = body && app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { id: body.id, x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, particles: body.particles };
  }, name);
}

console.log("place", await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  return { dist: Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z), ePart: e.particles, mPart: m.particles };
}), await screenOf("earth"), await screenOf("mars"));
await page.screenshot({ path: "tmp-gpu/fixshots/throw-place.png" });

await tools.nth(0).click();
const mars = await screenOf("mars");
const earth = await screenOf("earth");
if (!mars || !earth) throw new Error("missing");
await page.mouse.move(mars.x, mars.y);
await page.mouse.down();
await page.mouse.move(mars.x - 30, mars.y + 8, { steps: 6 });
await page.screenshot({ path: "tmp-gpu/fixshots/throw-hold.png" });
const midX = mars.x + (earth.x - mars.x) * 0.42;
const midY = mars.y + (earth.y - mars.y) * 0.42;
await page.mouse.move(midX, midY, { steps: 12 });
await page.screenshot({ path: "tmp-gpu/fixshots/throw-drag.png" });
const flickX = mars.x + (earth.x - mars.x) * 0.62;
const flickY = mars.y + (earth.y - mars.y) * 0.62;
await page.mouse.move(flickX, flickY, { steps: 3 });
await page.mouse.up();
await page.waitForTimeout(250);
console.log("released", await screenOf("earth"), await screenOf("mars"), await page.evaluate(() => {
  const app = window.__orbit;
  const e = app.bodies.find((b) => b.nameId === "earth");
  const m = app.bodies.find((b) => b.nameId === "mars");
  const dx = e.x - m.x, dy = e.y - m.y, dz = e.z - m.z;
  const sep = Math.hypot(dx, dy, dz);
  const closing = -((m.vx - e.vx) * dx + (m.vy - e.vy) * dy + (m.vz - e.vz) * dz) / sep;
  return { sep, mv: Math.hypot(m.vx, m.vy, m.vz), closing, particles: app.sph.count };
}));
await page.screenshot({ path: "tmp-gpu/fixshots/throw-release.png" });
await page.locator("#speed").fill("28");
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(500);
  const s = await page.evaluate((step) => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth");
    const m = app.bodies.find((b) => b.nameId === "mars" && b.alive);
    return {
      t: step,
      sep: e && m ? Math.round(Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z)) : null,
      particles: app.sph.count,
      eOpen: e?.opened, mOpen: m?.opened, fps: Math.round(app.fps),
    };
  }, i);
  console.log("flight", s);
  if ([1, 4, 8, 12, 18].includes(i)) await page.screenshot({ path: `tmp-gpu/fixshots/throw-t${i}.png` });
}
await page.screenshot({ path: "tmp-gpu/fixshots/throw-hit.png" });
await browser.close();
