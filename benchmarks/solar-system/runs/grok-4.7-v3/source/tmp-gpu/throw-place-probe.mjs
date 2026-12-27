import { chromium } from "playwright";
import fs from "node:fs";

fs.mkdirSync("tmp-gpu/fixshots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?throw=place2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function pick(id) {
  for (let i = 0; i < 8; i++) {
    await page.locator(`[data-body="${id}"]`).click();
    await page.waitForTimeout(80);
    const cur = await page.evaluate(() => window.__orbit.bodyPick);
    if (cur === id) return;
  }
  throw new Error("pick failed " + id);
}

async function zoom(n, dir = 1) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 240 * dir);
    await page.waitForTimeout(30);
  }
}

const trials = [
  { zoom: 0, e: [500, 520], m: [1420, 520] },
  { zoom: 4, e: [480, 520], m: [1400, 520] },
  { zoom: 6, e: [460, 500], m: [1380, 500] },
  { zoom: 8, e: [520, 500], m: [1320, 500] },
  { zoom: 5, e: [560, 540], m: [1280, 540] },
];

for (let i = 0; i < trials.length; i++) {
  const t = trials[i];
  await page.click("#clear");
  await page.waitForTimeout(350);
  await page.locator("#speed").fill("42");
  await page.waitForTimeout(80);
  if (t.zoom) await zoom(t.zoom, 1);
  await page.waitForTimeout(120);
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.waitForTimeout(150);
  await pick("earth");
  await page.mouse.click(t.e[0], t.e[1]);
  await page.waitForTimeout(220);
  await pick("mars");
  await page.mouse.click(t.m[0], t.m[1]);
  await page.waitForTimeout(800);
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.nameId === "earth" && b.alive);
    const m = app.bodies.find((b) => b.nameId === "mars" && b.alive);
    const screen = (body) => {
      const vis = body && app.view.visuals.get(body.id);
      if (!vis) return null;
      const p = vis.group.position.clone().project(app.view.camera);
      return { x: Math.round((p.x * 0.5 + 0.5) * innerWidth), y: Math.round((-p.y * 0.5 + 0.5) * innerHeight), r: Math.round(vis.group.scale.x) };
    };
    return {
      n: app.bodies.filter((b) => b.alive).length,
      dist: e && m ? Math.round(Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z)) : null,
      ePart: e?.particles, mPart: m?.particles, cam: Math.round(app.dist),
      e: screen(e), m: screen(m), particles: app.sph.count,
    };
  });
  console.log("trial", i, t, s);
  await page.screenshot({ path: `tmp-gpu/fixshots/placeb-${i}.png` });
}

await browser.close();
