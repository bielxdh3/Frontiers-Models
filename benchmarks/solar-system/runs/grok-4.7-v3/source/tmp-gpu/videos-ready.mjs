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

async function zoom(page, n, dir = 1) {
  await page.mouse.move(960, 520);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, 260 * dir);
    await page.waitForTimeout(35);
  }
}

async function setP(page, on) {
  const cur = await page.evaluate(() => window.__orbit.particleView);
  if (cur !== on) await page.keyboard.press("p");
}

async function flyEarth(page) {
  await setP(page, false);
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(350);
  for (let attempt = 0; attempt < 5; attempt++) {
    const earth = await screenOf(page, "earth");
    if (!earth || earth.z > 1) {
      await page.waitForTimeout(200);
      continue;
    }
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 7000) {
      const flying = await page.evaluate(() => window.__orbit.flying);
      if (!flying) break;
      await page.waitForTimeout(120);
    }
    const close = await page.evaluate(() => window.__orbit.dist < 90000 && window.__orbit.follow === "earth");
    if (close) break;
  }
  await zoom(page, 6);
}

async function restart(page) {
  await setP(page, false);
  await page.keyboard.press("Escape");
  await page.click("#restart");
  await page.waitForTimeout(350);
}

await record("free-throw", async (page) => {
  await enterSandbox(page);
  await page.click("#clear");
  await page.waitForTimeout(400);
  await zoom(page, 8);
  const tools = page.locator("#hotbar .tool");
  await tools.nth(4).click();
  await page.waitForTimeout(200);
  await page.locator('[data-body="earth"]').click();
  await page.mouse.click(760, 560);
  await page.waitForTimeout(250);
  await page.locator('[data-body="mars"]').click();
  await page.mouse.click(1240, 360);
  await page.waitForTimeout(900);
  await tools.nth(0).click();
  await page.waitForTimeout(700);
  const mars = await screenOf(page, "mars");
  const earth = await screenOf(page, "earth");
  console.log("throw", mars, earth);
  if (!mars || !earth) throw new Error("missing bodies");
  await page.mouse.move(mars.x, mars.y);
  await page.mouse.down();
  await page.mouse.move(mars.x - 18, mars.y + 10, { steps: 6 });
  await page.mouse.move(earth.x + 70, earth.y - 20, { steps: 18 });
  await page.mouse.move(earth.x + 8, earth.y + 4, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(18000);
});

await record("toolbox", async (page) => {
  await enterSandbox(page);
  const tools = page.locator("#hotbar .tool");
  const hold = (ms) => page.waitForTimeout(ms);
  const earthAt = async () => screenOf(page, "earth");

  await flyEarth(page);
  await tools.nth(0).click();
  let t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 6);
  await hold(2800);

  await tools.nth(1).click();
  t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 6);
  await hold(3200);
  await restart(page);
  await flyEarth(page);

  await tools.nth(2).click();
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(1800);
    await page.mouse.up();
  }
  await zoom(page, 4);
  await hold(1800);
  await restart(page);
  await flyEarth(page);

  await tools.nth(3).click();
  await zoom(page, 3);
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x - 24, t.y);
    await page.mouse.down();
    await page.mouse.move(t.x + 80, t.y + 20, { steps: 12 });
    await page.mouse.up();
  }
  await zoom(page, 4);
  await hold(2200);
  await restart(page);
  await flyEarth(page);

  await tools.nth(4).click();
  await page.mouse.click(1280, 340);
  await hold(2600);
  await restart(page);
  await flyEarth(page);

  await tools.nth(5).click();
  await page.mouse.move(1180, 300);
  await page.mouse.down();
  await page.mouse.move(1400, 430, { steps: 10 });
  await page.mouse.up();
  await zoom(page, 3);
  await hold(2200);
  await restart(page);
  await flyEarth(page);

  await tools.nth(6).click();
  await setP(page, true);
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await page.mouse.move(t.x + 140, t.y + 10, { steps: 12 });
    await page.mouse.up();
  }
  await zoom(page, 3);
  await hold(2200);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await restart(page);
  await page.click("#clear");
  await page.waitForTimeout(300);
  await zoom(page, 6);
  await tools.nth(7).click();
  await setP(page, true);
  await page.mouse.move(700, 340);
  await page.mouse.down();
  await page.mouse.move(980, 340, { steps: 8 });
  await page.mouse.move(980, 560, { steps: 8 });
  await page.mouse.move(700, 560, { steps: 8 });
  await page.mouse.up();
  await hold(1800);
  const release = page.locator("#sculpt-release");
  if (await release.count()) await release.click();
  await hold(1400);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(8).click();
  await setP(page, true);
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x - 40, t.y + 4);
    await page.mouse.down();
    await page.mouse.move(t.x + 50, t.y + 18, { steps: 12 });
    await hold(500);
    await page.mouse.up();
  }
  await zoom(page, 3);
  await hold(2000);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(9).click();
  await setP(page, true);
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x - 55, t.y - 20);
    await page.mouse.down();
    await page.mouse.move(t.x + 60, t.y + 28, { steps: 12 });
    await page.mouse.up();
  }
  await zoom(page, 3);
  await hold(2200);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(10).click();
  await setP(page, true);
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(1200);
    await page.mouse.up();
  }
  await zoom(page, 3);
  await hold(1800);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(11).click();
  await page.mouse.click(1240, 340);
  await zoom(page, 3);
  await hold(2800);
  await restart(page);
  await flyEarth(page);

  await tools.nth(12).click();
  t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(2400);
  await restart(page);
  await flyEarth(page);

  await tools.nth(13).click();
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await hold(1600);
    await page.mouse.up();
  }
  await hold(1200);
  await restart(page);
  await flyEarth(page);

  await tools.nth(14).click();
  t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(2400);
  await restart(page);
  await flyEarth(page);

  await tools.nth(15).click();
  t = await earthAt();
  if (t) {
    await page.mouse.move(t.x, t.y + 6);
    await page.mouse.down();
    await page.mouse.move(t.x + 140, t.y - 12, { steps: 12 });
    await page.mouse.up();
  }
  await zoom(page, 3);
  await hold(2200);
  await restart(page);
  await flyEarth(page);

  await tools.nth(16).click();
  const grav = page.locator("#set-grav");
  const box = await grav.boundingBox();
  if (box) await page.mouse.click(box.x + 8, box.y + box.height / 2);
  await hold(2200);
  const reset = page.locator("#grav-reset");
  if (await reset.count()) await reset.click();
  await hold(800);
  await restart(page);

  await tools.nth(17).click();
  await setP(page, true);
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(400);
  await zoom(page, 2, -1);
  const sun = await screenOf(page, "sun");
  if (sun) await page.mouse.click(sun.x, sun.y + 6);
  await hold(6500);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(18).click();
  await setP(page, true);
  t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 8);
  await zoom(page, 3);
  await hold(2400);
  await setP(page, false);
  await restart(page);
  await flyEarth(page);

  await tools.nth(19).click();
  t = await earthAt();
  if (t) await page.mouse.click(t.x, t.y + 8);
  await hold(3200);
});
