import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?reshot=2", { waitUntil: "domcontentloaded" });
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
async function overview() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(700);
}
async function fly(id, fromOverview = true) {
  if (fromOverview) await overview();
  const p = await screenOf(id);
  console.log("fly", id, p);
  if (!p || p.x < 8 || p.x > 1910 || p.y < 8 || p.y > 1070) throw new Error("missing " + id + " " + JSON.stringify(p));
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(3400);
}
async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(500);
}

await fly("jupiter");
await shot("05-jupiter.png");
await fly("io", false);
await shot("08-io.png");
await fly("saturn");
await fly("enceladus", false);
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1040, 620, { steps: 8 });
await page.mouse.up({ button: "right" });
await shot("26-enceladus.png");
await overview();
await page.click("#scale-prop");
await page.waitForTimeout(300);
await shot("09-proportional.png");
await page.click("#scale-exp");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await shot("10-sandbox.png");

await scenario("blackhole");
await page.waitForTimeout(8000);
await shot("17-black-hole.png");

await scenario("slow");
await page.waitForTimeout(600);
const earth = await screenOf("earth");
await page.locator("#hotbar .tool").nth(8).click();
if (earth) {
  await page.mouse.move(earth.x - 36, earth.y - 28);
  await page.mouse.down();
  await page.mouse.move(earth.x + 42, earth.y + 34, { steps: 16 });
  await page.mouse.up();
}
await page.waitForTimeout(600);
await shot("18-laser.png");

await page.click("#restart");
await page.waitForTimeout(400);
const earth2 = await screenOf("earth");
if (earth2) await page.mouse.click(earth2.x, earth2.y);
await page.waitForTimeout(2800);
await page.locator("#hotbar .tool").nth(7).click();
const e3 = await screenOf("earth");
if (e3) {
  await page.mouse.move(e3.x - 20, e3.y);
  await page.mouse.down();
  await page.mouse.move(e3.x + 80, e3.y + 30, { steps: 12 });
  await page.mouse.up();
}
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(2200);
await shot("23-supernova.png");

await scenario("moonbirth");
const t0 = Date.now();
while (Date.now() - t0 < 70000) {
  const sep = await page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((b) => b.id === "mars");
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  });
  if (sep < 12000) break;
  await page.waitForTimeout(500);
}
await page.locator("#hotbar .tool").nth(19).click();
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(300);
await shot("24-xray.png");

await browser.close();
console.log("reshots2 done");
