import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?reshot=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}
async function screenOf(id) {
  return page.evaluate((bodyId) => {
    const app = window.__orbit;
    const vis = app.view.visuals.get(bodyId);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, z: p.z };
  }, id);
}
async function fly(id) {
  await page.click("#overview");
  await page.waitForTimeout(350);
  const p = await screenOf(id);
  if (!p || p.z > 1) throw new Error("missing " + id + " " + JSON.stringify(p));
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(3200);
}
async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}
async function waitSep(limit, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const sep = await page.evaluate(() => {
      const app = window.__orbit;
      const a = app.bodies.find((b) => b.id === "earth");
      const b = app.bodies.find((b) => b.id === "mars" || b.id === "bh");
      if (!a || !b) return 1e12;
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    });
    if (sep < limit) return sep;
    await page.waitForTimeout(600);
  }
}

await fly("jupiter");
await shot("05-jupiter.png");
await fly("io");
await shot("08-io.png");
await fly("enceladus");
await shot("26-enceladus.png");
await page.click("#overview");
await page.waitForTimeout(400);
await page.click("#scale-prop");
await page.waitForTimeout(400);
await shot("09-proportional.png");
await page.click("#scale-exp");
await page.click("#sandbox");
await page.waitForTimeout(300);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await shot("10-sandbox.png");

await scenario("blackhole");
await waitSep(80000, 40000);
await page.waitForTimeout(2500);
await shot("17-black-hole.png");

await scenario("slow");
await page.locator("#hotbar .tool").nth(8).click();
const earth = await screenOf("earth");
if (earth) {
  await page.mouse.move(earth.x - 30, earth.y - 20);
  await page.mouse.down();
  await page.mouse.move(earth.x + 40, earth.y + 30, { steps: 14 });
  await page.mouse.up();
}
await page.waitForTimeout(700);
await shot("18-laser.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(860, 500);
await page.mouse.down();
await page.mouse.move(1080, 560, { steps: 12 });
await page.mouse.up();
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await screenOf("sun");
if (sun && sun.z < 1) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(1800);
await shot("23-supernova.png");

await scenario("moonbirth");
await waitSep(11000);
await page.locator("#hotbar .tool").nth(19).click();
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(400);
await shot("24-xray.png");

await scenario("fast");
await waitSep(10000);
await page.waitForTimeout(4000);
await shot("16-shattered.png");

await browser.close();
console.log("reshots done");
