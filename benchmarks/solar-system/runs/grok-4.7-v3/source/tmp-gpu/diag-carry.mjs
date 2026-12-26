import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=carry", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);

async function probe(label) {
  const info = await page.evaluate(() => {
    const app = window.__orbit;
    const e = app.bodies.find((b) => b.id === "earth");
    const vis = app.view.visuals.get("earth");
    const p = vis.group.position.clone().project(app.view.camera);
    const sx = (p.x * 0.5 + 0.5) * innerWidth;
    const sy = (-p.y * 0.5 + 0.5) * innerHeight;
    app.pointer.x = sx;
    app.pointer.y = sy;
    const factors = app.viewFactors();
    const carry = app.cursorCarry(e);
    const world = app.cursorWorld();
    return {
      sx, sy,
      follow: app.follow,
      dist: app.dist,
      factors,
      camPos: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z },
      camTarget: { x: app.camTarget.x, y: app.camTarget.y, z: app.camTarget.z },
      camVis: { x: app.view.camera.position.x, y: app.view.camera.position.y, z: app.view.camera.position.z },
      earth: { x: e.x, y: e.y, z: e.z },
      carry: carry ? { x: carry.x, y: carry.y, z: carry.z } : null,
      world: world ? { x: world.x, y: world.y, z: world.z } : null,
      carryErr: carry ? Math.hypot(carry.x - e.x, carry.y - e.y, carry.z - e.z) : null,
      worldErr: world ? Math.hypot(world.x - e.x, world.y - e.y, world.z - e.z) : null,
    };
  });
  console.log(label, JSON.stringify(info, null, 2));
}

await probe("overview");

const earth = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("earth");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.dblclick(earth.x, earth.y);
const t0 = Date.now();
while (Date.now() - t0 < 9000) {
  const flying = await page.evaluate(() => window.__orbit.flying || window.__orbit.follow !== "earth");
  if (!flying) break;
  await page.waitForTimeout(180);
}
await page.waitForTimeout(400);
await probe("arrived");
await browser.close();
