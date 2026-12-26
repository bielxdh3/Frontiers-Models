import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?arr=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

async function state(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const b = app.bodies.find((x) => x.id === bodyId);
    const vis = app.view.visuals.get(bodyId);
    const parent = b?.parent ? app.bodies.find((x) => x.id === b.parent) : null;
    return {
      follow: app.follow,
      flying: app.flying,
      dist: app.dist,
      cam: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z },
      body: b ? { x: b.x, y: b.y, z: b.z, r: b.radius } : null,
      camBody: b ? Math.hypot(app.camPos.x - b.x, app.camPos.y - b.y, app.camPos.z - b.z) : null,
      parentDist: b && parent ? Math.hypot(b.x - parent.x, b.y - parent.y, b.z - parent.z) : null,
      visScale: vis?.group.scale.x,
      visPos: vis ? vis.group.position.toArray() : null,
      camVis: app.view.camera.position.toArray(),
      flyTo: app.flyTo.toArray(),
    };
  }, id);
}

await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
const j = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("jupiter");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.click(j.x, j.y);
await page.waitForTimeout(2800);
const io = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("io");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
});
console.log("io screen", io);
await page.mouse.click(io.x, io.y);
await page.waitForTimeout(2800);
console.log("io arrival", JSON.stringify(await state("io"), null, 2));
await page.screenshot({ path: "verification/_io-arrival.png" });

await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.locator("#hotbar .tool").nth(17).click();
await page.mouse.click(960, 540);
await page.waitForTimeout(800);
const nova = await page.evaluate(() => {
  const app = window.__orbit;
  const sun = app.bodies.find((b) => b.kind === "star");
  return { supernova: app.supernova, sunR: sun?.radius, shell: app.view.shell.visible, shellScale: app.view.shell.scale.x };
});
console.log("nova", nova);
await browser.close();
