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

async function screenOf(page, pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    if (!body) return null;
    const vis = app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return {
      id: body.id,
      x: (p.x * 0.5 + 0.5) * innerWidth,
      y: (-p.y * 0.5 + 0.5) * innerHeight,
      z: p.z,
    };
  }, pred);
}

async function setSpeed(page, frac) {
  const speed = page.locator("#speed");
  const box = await speed.boundingBox();
  if (box) await page.mouse.click(box.x + box.width * frac, box.y + box.height / 2);
}

await record("free-throw", async (page) => {
  await enterSandbox(page);
  await page.click("#clear");
  await page.waitForTimeout(350);
  await page.mouse.move(960, 520);
  for (let i = 0; i < 10; i++) {
    await page.mouse.wheel(0, 260);
    await page.waitForTimeout(40);
  }
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.waitForTimeout(180);
  await page.locator('[data-body="earth"]').click();
  await page.mouse.click(780, 540);
  await page.waitForTimeout(220);
  await page.locator('[data-body="mars"]').click();
  await page.mouse.click(1280, 400);
  await page.waitForTimeout(280);
  await tools.nth(0).click();
  await setSpeed(page, 0.38);
  await page.waitForTimeout(400);
  const mars = await screenOf(page, "mars");
  const earth = await screenOf(page, "earth");
  console.log("throw", mars, earth);
  await page.mouse.move(mars.x, mars.y);
  await page.mouse.down();
  await page.mouse.move(mars.x + 14, mars.y - 8, { steps: 5 });
  await page.mouse.move(earth.x, earth.y, { steps: 22 });
  await page.mouse.up();
  await page.waitForTimeout(14000);
});

await record("toolbox", async (page) => {
  await enterSandbox(page);
  const tools = page.locator("#hotbar .tool");
  const hold = (ms) => page.waitForTimeout(ms);
  const zoomOut = async (n) => {
    await page.mouse.move(960, 520);
    for (let i = 0; i < n; i++) {
      await page.mouse.wheel(0, 260);
      await page.waitForTimeout(50);
    }
  };
  const restart = async () => {
    await page.keyboard.press("Escape");
    await page.click("#restart");
    await page.waitForTimeout(400);
    await page.locator("#overview").click({ force: true });
    await page.waitForTimeout(250);
  };
  const flyEarth = async () => {
    const earth = await screenOf(page, "earth");
    if (!earth) return;
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      const flying = await page.evaluate(() => window.__orbit.flying);
      if (!flying) break;
      await page.waitForTimeout(150);
    }
    await zoomOut(4);
  };

  await flyEarth();
  await tools.nth(0).click();
  let t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 6);
  await hold(4500);

  await tools.nth(1).click();
  t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 6);
  await hold(5000);
  await restart();
  await flyEarth();

  await tools.nth(2).click();
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(2800);
    await page.mouse.up();
  }
  await zoomOut(5);
  await hold(2200);
  await restart();
  await flyEarth();

  await tools.nth(3).click();
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x - 30, t.y);
    await page.mouse.down();
    await page.mouse.move(t.x + 70, t.y + 24, { steps: 12 });
    await page.mouse.up();
  }
  await zoomOut(5);
  await hold(2800);
  await restart();
  await flyEarth();

  await tools.nth(4).click();
  await page.mouse.click(1280, 360);
  await hold(4200);
  await restart();
  await flyEarth();

  await tools.nth(5).click();
  await page.mouse.move(1180, 320);
  await page.mouse.down();
  await page.mouse.move(1420, 460, { steps: 12 });
  await page.mouse.up();
  await zoomOut(3);
  await hold(3200);
  await restart();
  await flyEarth();

  await tools.nth(6).click();
  await page.keyboard.press("p");
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await page.mouse.move(t.x + 130, t.y + 8, { steps: 12 });
    await page.mouse.up();
  }
  await zoomOut(4);
  await hold(2800);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(7).click();
  await page.keyboard.press("p");
  await page.mouse.move(620, 300);
  await page.mouse.down();
  await page.mouse.move(860, 300, { steps: 8 });
  await page.mouse.move(860, 500, { steps: 8 });
  await page.mouse.move(620, 500, { steps: 8 });
  await page.mouse.up();
  await hold(2200);
  const release = page.locator("#sculpt-release");
  if (await release.count()) await release.click();
  await hold(1800);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(8).click();
  await page.keyboard.press("p");
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x - 36, t.y + 4);
    await page.mouse.down();
    await page.mouse.move(t.x + 48, t.y + 22, { steps: 14 });
    await hold(700);
    await page.mouse.up();
  }
  await zoomOut(3);
  await hold(2400);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(9).click();
  await page.keyboard.press("p");
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x - 50, t.y - 24);
    await page.mouse.down();
    await page.mouse.move(t.x + 60, t.y + 30, { steps: 12 });
    await page.mouse.up();
  }
  await zoomOut(3);
  await hold(2800);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(10).click();
  await page.keyboard.press("p");
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(1600);
    await page.mouse.up();
  }
  await zoomOut(4);
  await hold(2400);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(11).click();
  await page.mouse.click(1240, 340);
  await zoomOut(3);
  await hold(4200);
  await restart();
  await flyEarth();

  await tools.nth(12).click();
  t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(3800);
  await restart();
  await flyEarth();

  await tools.nth(13).click();
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(2200);
    await page.mouse.up();
  }
  await hold(1800);
  await restart();
  await flyEarth();

  await tools.nth(14).click();
  t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(3600);
  await restart();
  await flyEarth();

  await tools.nth(15).click();
  t = await screenOf(page, "earth");
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await page.mouse.move(t.x + 150, t.y - 16, { steps: 12 });
    await page.mouse.up();
  }
  await zoomOut(3);
  await hold(3200);
  await restart();
  await flyEarth();

  await tools.nth(16).click();
  const grav = page.locator("#set-grav");
  const box = await grav.boundingBox();
  if (box) await page.mouse.click(box.x + 8, box.y + box.height / 2);
  await hold(3200);
  const reset = page.locator("#grav-reset");
  if (await reset.count()) await reset.click();
  await hold(1000);
  await restart();

  await tools.nth(17).click();
  await page.keyboard.press("p");
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(350);
  const sun = await screenOf(page, "sun");
  if (sun) await page.mouse.click(sun.x, sun.y + 6);
  await hold(7000);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(18).click();
  await page.keyboard.press("p");
  t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 8);
  await zoomOut(3);
  await hold(3600);
  await page.keyboard.press("p");
  await restart();
  await flyEarth();

  await tools.nth(19).click();
  t = await screenOf(page, "earth");
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(4500);
});
