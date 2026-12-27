import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

async function record(name, run) {
  const dir = path.resolve("tmp-gpu/video-" + name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    headless: false,
    args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto("http://127.0.0.1:5173/?video=" + name, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
  await run(page);
  const video = page.video();
  await context.close();
  await browser.close();
  fs.copyFileSync(await video.path(), `verification/${name}.webm`);
  console.log("wrote", name, fs.statSync(`verification/${name}.webm`).size);
}

async function enterSandbox(page) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  await page.click("#sandbox");
  await page.waitForTimeout(300);
  const tut = page.locator("#tut-skip");
  if (await tut.count()) await tut.click();
  await page.keyboard.press("Escape");
}

async function screenOf(page, id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return {
      x: (p.x * 0.5 + 0.5) * innerWidth,
      y: (-p.y * 0.5 + 0.5) * innerHeight,
      z: p.z,
      follow: app.follow,
      flying: app.flying,
      selected: app.selected,
    };
  }, id);
}

async function bring(page, id) {
  for (let i = 0; i < 20; i++) {
    const p = await screenOf(page, id);
    if (p && p.z < 1 && p.x > 260 && p.x < 1660 && p.y > 180 && p.y < 820) return p;
    await page.mouse.move(960, 520);
    await page.mouse.down({ button: "right" });
    const dx = !p || p.x < 960 ? -180 : 180;
    const dy = !p || p.y < 520 ? -90 : 90;
    await page.mouse.move(960 + dx, 520 + dy, { steps: 6 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(140);
  }
  return screenOf(page, id);
}

async function flyTo(page, id) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const p = await bring(page, id);
    if (!p) return null;
    let x = p.x;
    let y = p.y;
    if (id === "earth") {
      const moon = await screenOf(page, "moon");
      if (moon && moon.z < 1 && Math.hypot(moon.x - p.x, moon.y - p.y) < 80) {
        x = p.x + (p.x - moon.x) * 0.35;
        y = p.y + (p.y - moon.y) * 0.35;
      }
    }
    await page.mouse.dblclick(x, y);
    const t0 = Date.now();
    while (Date.now() - t0 < 9000) {
      const s = await screenOf(page, id);
      if (s && s.follow === id && !s.flying) return s;
      await page.waitForTimeout(180);
    }
  }
  return screenOf(page, id);
}

async function bodyPoint(page, id) {
  const p = await screenOf(page, id);
  if (p && p.z < 1 && p.x > 80 && p.x < 1840 && p.y > 80 && p.y < 980) return p;
  return (await bring(page, id)) ?? { x: 960, y: 520, z: 0 };
}

await record("free-throw", async (page) => {
  await enterSandbox(page);
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(500);
  const arrived = await flyTo(page, "earth");
  console.log("arrived", arrived);
  await page.waitForTimeout(400);
  let moon = await screenOf(page, "moon");
  for (let i = 0; i < 16; i++) {
    moon = await screenOf(page, "moon");
    if (moon && moon.z < 1 && moon.x > 180 && moon.x < 1740 && moon.y > 160 && moon.y < 860) break;
    await page.mouse.move(960, 540);
    await page.mouse.wheel(0, 320);
    await page.waitForTimeout(120);
  }
  moon = await bring(page, "moon");
  const earth = await bodyPoint(page, "earth");
  console.log("throw", earth, moon);
  await page.mouse.move(earth.x, earth.y);
  await page.mouse.down();
  await page.mouse.move(earth.x + 24, earth.y - 8, { steps: 5 });
  const destX = moon && moon.z < 1 ? moon.x : earth.x + 280;
  const destY = moon && moon.z < 1 ? moon.y : earth.y - 30;
  await page.mouse.move(destX, destY, { steps: 22 });
  await page.mouse.up();
  await page.waitForTimeout(16000);
});

await record("toolbox", async (page) => {
  await enterSandbox(page);
  await flyTo(page, "earth");
  await page.waitForTimeout(500);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 220);
  await page.waitForTimeout(250);

  const tools = page.locator("#hotbar .tool");
  const hold = async (ms) => page.waitForTimeout(ms);
  const zoomOut = async (n) => {
    await page.mouse.move(960, 520);
    for (let i = 0; i < n; i++) {
      await page.mouse.wheel(0, 280);
      await page.waitForTimeout(60);
    }
  };

  await tools.nth(0).click();
  let t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(5000);

  await tools.nth(1).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(6000);
  await flyTo(page, "earth");
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 220);

  await tools.nth(2).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await hold(3200);
  await page.mouse.up();
  await hold(2800);

  await tools.nth(3).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x - 40, t.y);
  await page.mouse.down();
  await page.mouse.move(t.x + 80, t.y + 30, { steps: 12 });
  await page.mouse.up();
  await hold(4500);
  await zoomOut(3);

  await tools.nth(4).click();
  await page.mouse.click(1280, 380);
  await hold(5000);

  await tools.nth(5).click();
  await page.mouse.move(1180, 320);
  await page.mouse.down();
  await page.mouse.move(1420, 460, { steps: 12 });
  await page.mouse.up();
  await hold(4500);

  await tools.nth(6).click();
  await page.keyboard.press("p");
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await page.mouse.move(t.x + 140, t.y + 8, { steps: 12 });
  await page.mouse.up();
  await hold(4000);
  await zoomOut(3);
  await page.keyboard.press("p");
  await hold(800);

  await tools.nth(7).click();
  await page.keyboard.press("p");
  await page.mouse.move(560, 280);
  await page.mouse.down();
  await page.mouse.move(780, 280, { steps: 8 });
  await page.mouse.move(780, 500, { steps: 8 });
  await page.mouse.move(560, 500, { steps: 8 });
  await page.mouse.up();
  await hold(3200);
  const release = page.locator("#sculpt-release");
  if (await release.count()) await release.click();
  await hold(2200);
  await page.keyboard.press("p");
  await flyTo(page, "earth");
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 220);

  await tools.nth(8).click();
  await page.keyboard.press("p");
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x - 36, t.y + 4);
  await page.mouse.down();
  await page.mouse.move(t.x + 48, t.y + 22, { steps: 14 });
  await hold(900);
  await page.mouse.up();
  await hold(3200);
  await zoomOut(2);
  await page.keyboard.press("p");

  await tools.nth(9).click();
  await page.keyboard.press("p");
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x - 50, t.y - 24);
  await page.mouse.down();
  await page.mouse.move(t.x + 60, t.y + 30, { steps: 12 });
  await page.mouse.up();
  await hold(4200);
  await zoomOut(2);
  await page.keyboard.press("p");

  await tools.nth(10).click();
  await page.keyboard.press("p");
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await hold(1800);
  await page.mouse.up();
  await hold(3400);
  await zoomOut(3);
  await page.keyboard.press("p");

  await tools.nth(11).click();
  await page.mouse.click(1240, 340);
  await hold(5200);
  await zoomOut(2);

  await tools.nth(12).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(4500);

  await tools.nth(13).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await hold(2400);
  await page.mouse.up();
  await hold(2600);

  await tools.nth(14).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(4500);

  await tools.nth(15).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.move(t.x, t.y + 6);
  await page.mouse.down();
  await page.mouse.move(t.x + 150, t.y - 16, { steps: 12 });
  await page.mouse.up();
  await hold(4500);

  await tools.nth(16).click();
  const grav = page.locator("#set-grav");
  const box = await grav.boundingBox();
  if (box) await page.mouse.click(box.x + 6, box.y + box.height / 2);
  await hold(4000);
  const reset = page.locator("#grav-reset");
  if (await reset.count()) await reset.click();
  await hold(1200);

  await tools.nth(17).click();
  await page.keyboard.press("p");
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(400);
  const sun = await bring(page, "sun");
  if (sun) await page.mouse.click(sun.x, sun.y + 8);
  await hold(8000);
  await page.keyboard.press("p");

  await page.keyboard.press("Escape");
  await tools.nth(18).click();
  await page.keyboard.press("p");
  t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(5000);
  await page.keyboard.press("p");

  await tools.nth(19).click();
  t = await bodyPoint(page, "earth");
  await page.mouse.click(t.x, t.y + 8);
  await hold(5500);
});
