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
  await page.goto("http://127.0.0.1:5173/?video=2", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
  await run(page);
  const video = page.video();
  await context.close();
  await browser.close();
  const src = await video.path();
  fs.copyFileSync(src, `verification/${name}.webm`);
  console.log("wrote", name, fs.statSync(`verification/${name}.webm`).size);
}

async function enterSandbox(page) {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await page.click("#sandbox");
  await page.waitForTimeout(350);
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
      dist: app.dist,
      id: bodyId,
    };
  }, id);
}

async function bring(page, id) {
  for (let i = 0; i < 18; i++) {
    const p = await screenOf(page, id);
    if (p && p.z < 1 && p.x > 220 && p.x < 1700 && p.y > 180 && p.y < 860) return p;
    await page.mouse.move(960, 540);
    await page.mouse.down({ button: "right" });
    const dx = !p || p.x < 960 ? -160 : 160;
    const dy = !p || p.y < 540 ? -80 : 80;
    await page.mouse.move(960 + dx, 540 + dy, { steps: 6 });
    await page.mouse.up({ button: "right" });
    await page.waitForTimeout(150);
  }
  return screenOf(page, id);
}

async function flyEarth(page) {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(500);
  const earth = await bring(page, "earth");
  if (!earth) return null;
  await page.mouse.click(earth.x, earth.y + 18);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    const s = await screenOf(page, "earth");
    if (s && s.follow === "earth") return s;
    await page.waitForTimeout(200);
  }
  return screenOf(page, "earth");
}

await record("free-throw", async (page) => {
  await enterSandbox(page);
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(600);
  const earth = await bring(page, "earth");
  const mars = await bring(page, "mars");
  console.log("overview", earth, mars);
  if (earth) {
    await page.mouse.move(earth.x, earth.y + 16);
    await page.mouse.down();
    await page.mouse.move(earth.x + 24, earth.y - 8, { steps: 4 });
    const dest = mars && mars.z < 1 ? mars : { x: earth.x + 260, y: earth.y - 40 };
    await page.mouse.move(dest.x, dest.y + 12, { steps: 28 });
    await page.mouse.up();
  }
  await page.waitForTimeout(24000);
});

await record("toolbox", async (page) => {
  await enterSandbox(page);
  await flyEarth(page);
  await page.waitForTimeout(800);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 240);
  await page.waitForTimeout(300);

  const tools = page.locator("#hotbar .tool");
  async function earth() {
    const p = await screenOf(page, "earth");
    if (p && p.z < 1 && p.x > 80 && p.x < 1840 && p.y > 80 && p.y < 980) return p;
    return (await bring(page, "earth")) ?? { x: 960, y: 540, z: 0 };
  }

  await tools.nth(0).click();
  let t = await earth();
  await page.mouse.click(t.x, t.y + 22);
  await page.waitForTimeout(4500);

  await tools.nth(1).click();
  t = await earth();
  await page.mouse.click(t.x, t.y + 22);
  await page.waitForTimeout(5500);

  await tools.nth(2).click();
  t = await earth();
  await page.mouse.move(t.x, t.y + 18);
  await page.mouse.down();
  await page.waitForTimeout(2800);
  await page.mouse.up();
  await page.waitForTimeout(2200);

  await tools.nth(3).click();
  t = await earth();
  await page.mouse.move(t.x - 50, t.y);
  await page.mouse.down();
  await page.mouse.move(t.x + 90, t.y + 40, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(4000);

  await tools.nth(4).click();
  await page.mouse.click(1320, 400);
  await page.waitForTimeout(4500);

  await tools.nth(5).click();
  await page.mouse.move(1240, 340);
  await page.mouse.down();
  await page.mouse.move(1460, 460, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(4000);

  await tools.nth(6).click();
  await page.keyboard.press("p");
  t = await earth();
  await page.mouse.move(t.x, t.y + 16);
  await page.mouse.down();
  await page.mouse.move(t.x + 150, t.y + 10, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(3500);
  await page.keyboard.press("p");
  await page.waitForTimeout(800);

  await tools.nth(7).click();
  await page.keyboard.press("p");
  await page.mouse.move(520, 280);
  await page.mouse.down();
  await page.mouse.move(760, 280, { steps: 8 });
  await page.mouse.move(760, 500, { steps: 8 });
  await page.mouse.move(520, 500, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(2800);
  const release = page.locator("#sculpt-release");
  if (await release.count()) await release.click();
  await page.waitForTimeout(1800);
  await page.keyboard.press("p");

  await tools.nth(8).click();
  await page.keyboard.press("p");
  t = await earth();
  await page.mouse.move(t.x - 40, t.y + 8);
  await page.mouse.down();
  await page.mouse.move(t.x + 55, t.y + 28, { steps: 16 });
  await page.waitForTimeout(900);
  await page.mouse.up();
  await page.waitForTimeout(2800);
  await page.keyboard.press("p");

  await tools.nth(9).click();
  await page.keyboard.press("p");
  t = await earth();
  await page.mouse.move(t.x - 60, t.y - 30);
  await page.mouse.down();
  await page.mouse.move(t.x + 70, t.y + 40, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(4000);
  await page.keyboard.press("p");

  await tools.nth(10).click();
  await page.keyboard.press("p");
  t = await earth();
  await page.mouse.move(t.x, t.y + 16);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
  await page.waitForTimeout(3200);
  await page.keyboard.press("p");

  await tools.nth(11).click();
  await page.mouse.click(1280, 360);
  await page.waitForTimeout(5000);

  await tools.nth(12).click();
  t = await earth();
  await page.mouse.click(t.x, t.y + 20);
  await page.waitForTimeout(4000);

  await tools.nth(13).click();
  t = await earth();
  await page.mouse.move(t.x, t.y + 16);
  await page.mouse.down();
  await page.waitForTimeout(2200);
  await page.mouse.up();
  await page.waitForTimeout(2200);

  await tools.nth(14).click();
  t = await earth();
  await page.mouse.click(t.x, t.y + 20);
  await page.waitForTimeout(4000);

  await tools.nth(15).click();
  t = await earth();
  await page.mouse.move(t.x, t.y + 16);
  await page.mouse.down();
  await page.mouse.move(t.x + 170, t.y - 20, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(4000);

  await tools.nth(16).click();
  const grav = page.locator("#set-grav");
  if (await grav.count()) {
    await grav.evaluate((el) => {
      el.value = "0";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  await page.waitForTimeout(3500);
  const reset = page.locator("#grav-reset");
  if (await reset.count()) await reset.click();
  await page.waitForTimeout(1500);

  await tools.nth(17).click();
  await page.keyboard.press("p");
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(500);
  const sun = await bring(page, "sun");
  if (sun) await page.mouse.click(sun.x, sun.y + 12);
  await page.waitForTimeout(7000);
  await page.keyboard.press("p");

  await page.keyboard.press("Escape");
  await tools.nth(18).click();
  await page.keyboard.press("p");
  t = await earth();
  await page.mouse.click(t.x, t.y + 18);
  await page.waitForTimeout(4500);
  await page.keyboard.press("p");

  await tools.nth(19).click();
  t = await earth();
  await page.mouse.click(t.x, t.y + 18);
  await page.waitForTimeout(5000);
});
