import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?io=2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z, follow: app.follow, flying: app.flying, dist: app.dist };
  }, id);
}

const j = await screenOf("jupiter");
await page.mouse.click(j.x, j.y);
await page.waitForTimeout(3000);
for (let i = 0; i < 12; i++) {
  const p = await screenOf("io");
  console.log("seek", i, p);
  if (p.z < 1 && p.x > 80 && p.x < 1840 && p.y > 80 && p.y < 980) break;
  await page.mouse.move(960, 540);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(780, 540, { steps: 8 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(200);
}
const io = await screenOf("io");
await page.mouse.click(io.x, io.y);
await page.waitForTimeout(3200);
const arrived = await page.evaluate(() => {
  const app = window.__orbit;
  const b = app.bodies.find((x) => x.id === "io");
  return {
    follow: app.follow,
    flying: app.flying,
    dist: app.dist,
    camBody: Math.hypot(app.camPos.x - b.x, app.camPos.y - b.y, app.camPos.z - b.z),
    flyTo: app.flyTo.toArray(),
    body: [b.x, b.y, b.z],
    cam: [app.camPos.x, app.camPos.y, app.camPos.z],
    yaw: app.yaw,
    pitch: app.pitch,
  };
});
console.log("arrived", arrived);
await page.screenshot({ path: "verification/_io-arrival.png" });
await browser.close();
