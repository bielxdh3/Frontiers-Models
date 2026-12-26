import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 60000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
const info = await page.evaluate(() => {
  const app = window.__orbit;
  const earth = app.bodies.find((b) => b.id === "earth");
  const jup = app.bodies.find((b) => b.id === "jupiter");
  const sun = app.bodies.find((b) => b.id === "sun");
  const visE = app.view.visuals.get("earth");
  const visJ = app.view.visuals.get("jupiter");
  const visS = app.view.visuals.get("sun");
  return {
    opening: app.opening,
    dist: app.dist,
    follow: app.follow,
    camPos: app.camPos.toArray(),
    camTarget: app.camTarget.toArray(),
    camera: app.view.camera.position.toArray(),
    earth: earth && { x: earth.x, y: earth.y, z: earth.z, r: earth.radius },
    visEarth: visE && { pos: visE.group.position.toArray(), scale: visE.group.scale.x, visible: visE.mesh.visible },
    visJup: visJ && { pos: visJ.group.position.toArray(), scale: visJ.group.scale.x, visible: visJ.mesh.visible },
    visSun: visS && { pos: visS.group.position.toArray(), scale: visS.group.scale.x, visible: visS.mesh.visible },
    children: app.view.scene.children.length,
    near: app.view.camera.near,
    far: app.view.camera.far,
  };
});
console.log(JSON.stringify(info, null, 2));
await page.screenshot({ path: "verification/_debug2.png" });
await browser.close();
