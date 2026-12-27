import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?recap=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(500);

async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, id);
}
async function overview() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(600);
}
async function fly(id, parent) {
  await overview();
  if (parent) {
    const pp = await screenOf(parent);
    if (pp && pp.x > 20 && pp.x < 1900 && pp.y > 20 && pp.y < 1040) {
      await page.mouse.click(pp.x, pp.y);
      await page.waitForTimeout(3000);
    }
  }
  const p = await screenOf(id);
  console.log("fly", id, p);
  if (!p || p.x < 8 || p.x > 1910 || p.y < 8 || p.y > 1070) throw new Error("offscreen " + id);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(3200);
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}

await fly("sun");
await shot("03-sun-close.png");
await fly("earth");
await page.mouse.move(900, 520);
await page.mouse.down({ button: "right" });
await page.mouse.move(1240, 540, { steps: 12 });
await page.mouse.up({ button: "right" });
await shot("04-earth-terminator.png");
await fly("saturn");
for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -400);
await page.waitForTimeout(500);
await page.mouse.down({ button: "right" });
await page.mouse.move(960, 780, { steps: 10 });
await page.mouse.up({ button: "right" });
await shot("07-inside-rings.png");
await fly("io", "jupiter");
await shot("08-io.png");
await fly("enceladus", "saturn");
await shot("26-enceladus.png");
await overview();
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await overview();
await shot("10-sandbox.png");

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="grazing"]');
const t0 = Date.now();
while (Date.now() - t0 < 80000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 10000) break;
  await page.waitForTimeout(300);
}
await page.waitForTimeout(9000);
await shot("15-grazing.png");

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="blackhole"]');
await page.waitForTimeout(16000);
await shot("17-black-hole.png");

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="slow"]');
await page.waitForTimeout(300);
const earth = await screenOf("earth");
if (earth) {
  await page.mouse.click(earth.x, earth.y);
  await page.waitForTimeout(2800);
}
await page.locator("#hotbar .tool").nth(8).click();
const earth2 = await screenOf("earth");
if (earth2) {
  await page.mouse.move(earth2.x - 90, earth2.y - 20);
  await page.mouse.down();
  await page.mouse.move(earth2.x + 100, earth2.y + 30, { steps: 20 });
  await page.waitForTimeout(400);
  await page.mouse.up();
}
await page.waitForTimeout(800);
await shot("18-laser.png");

await page.click("#restart");
await page.waitForTimeout(400);
await overview();
await page.locator("#hotbar .tool").nth(17).click();
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(5000);
await shot("23-supernova.png");

await page.click("#scenarios");
await page.waitForTimeout(150);
await page.click('[data-sc="moonbirth"]');
const t1 = Date.now();
while (Date.now() - t1 < 80000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 10200) break;
  await page.waitForTimeout(300);
}
await page.locator("#hotbar .tool").nth(19).click();
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(400);
await shot("24-xray.png");
await page.click("#clear");
await page.waitForTimeout(200);
await page.locator("#hotbar .tool").nth(4).click();
await page.mouse.click(960, 500);
await page.waitForTimeout(400);
await shot("19-empty-space.png");
await browser.close();
console.log("recapture done");
