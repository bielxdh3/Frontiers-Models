import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?cam=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

async function state(label) {
  const s = await page.evaluate(() => {
    const app = window.__orbit;
    const sun = app.bodies.find((b) => b.id === "sun");
    const focus = app.bodies.find((b) => b.id === app.follow);
    return {
      follow: app.follow,
      dist: app.dist,
      cam: { x: app.camPos.x, y: app.camPos.y, z: app.camPos.z },
      sunR: sun?.radius,
      camSun: sun ? Math.hypot(app.camPos.x - sun.x, app.camPos.y - sun.y, app.camPos.z - sun.z) : null,
      focusR: focus?.radius,
      camFocus: focus ? Math.hypot(app.camPos.x - focus.x, app.camPos.y - focus.y, app.camPos.z - focus.z) : null,
      flying: app.flying,
    };
  });
  console.log(label, JSON.stringify(s));
}

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, id);
}

await state("overview");
let p = await screenOf("sun");
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(2800);
await state("sun");
await page.screenshot({ path: "verification/_sun-now.png" });

await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
p = await screenOf("jupiter");
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(2800);
p = await screenOf("io");
console.log("io screen", p);
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(2800);
await state("io");
await page.screenshot({ path: "verification/_io-now.png" });
await browser.close();
