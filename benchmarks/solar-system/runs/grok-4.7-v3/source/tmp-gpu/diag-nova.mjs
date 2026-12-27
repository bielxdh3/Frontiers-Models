import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("http://127.0.0.1:5173/?nova=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.click("#scale-prop");
await page.locator("#hotbar .tool").nth(17).click();
const sun = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("sun");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(8000);
const info = await page.evaluate(() => {
  const app = window.__orbit;
  const sun = app.bodies.find((b) => b.kind === "star");
  return {
    scale: app.scale,
    dist: app.dist,
    follow: app.follow,
    userCamera: app.userCamera,
    cam: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z },
    sun: sun ? { x: sun.x, y: sun.y, z: sun.z, r: sun.radius } : null,
    nova: app.supernova,
    camDist: sun ? Math.hypot(app.camPos.x - sun.x, app.camPos.y - sun.y, app.camPos.z - sun.z) : null,
    shellScale: app.view.shell.scale.x,
    camVisual: app.view.camera.position.length(),
  };
});
console.log(JSON.stringify(info, null, 2));
await page.screenshot({ path: "verification/_nova-diag.png" });
await browser.close();
