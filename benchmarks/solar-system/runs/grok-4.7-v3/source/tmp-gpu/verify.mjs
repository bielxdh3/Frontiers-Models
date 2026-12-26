import { chromium } from "playwright";
import fs from "node:fs";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));

async function boot() {
  await page.goto("http://127.0.0.1:5173/?verify=1", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}
async function skipOpening() {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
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
async function clickBody(id) {
  const p = await screenOf(id);
  if (!p || p.z > 1) throw new Error("body not on screen: " + id);
  await page.mouse.click(p.x, p.y);
}
async function fly(id) {
  const overview = page.locator("#overview");
  if (await overview.count()) {
    await overview.click();
    await page.waitForTimeout(400);
  }
  await clickBody(id);
  await page.waitForTimeout(3200);
}
async function enterSandbox() {
  await page.click("#sandbox");
  await page.waitForTimeout(300);
  const skip = page.locator("#tut-skip");
  if (await skip.count()) await skip.click();
}
async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}
async function tool(index) {
  const buttons = page.locator("#hotbar .tool");
  await buttons.nth(index).click();
  await page.waitForTimeout(150);
}
async function waitSep(limit, ms = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const sep = await page.evaluate(() => {
      const app = window.__orbit;
      const a = app.bodies.find((b) => b.id === "earth");
      const b = app.bodies.find((b) => b.id === "mars");
      if (!a || !b) return 1e12;
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    });
    if (sep < limit) return sep;
    await page.waitForTimeout(700);
  }
  return null;
}

await boot();
await page.waitForTimeout(1600);
await shot("01-opening.png");
await skipOpening();
await shot("02-overview.png");

await fly("sun");
await shot("03-sun-close.png");
await page.keyboard.press("Escape");
await page.click("#overview").catch(() => {});
await page.waitForTimeout(400);

await fly("earth");
await shot("04-earth-terminator.png");
await fly("jupiter");
await shot("05-jupiter.png");
await fly("saturn");
await shot("06-saturn.png");
for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -240);
await page.waitForTimeout(500);
await shot("07-inside-rings.png");
await fly("io");
await shot("08-io.png");
await fly("mars");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1100, 500, { steps: 8 });
await page.mouse.up({ button: "right" });
await shot("25-mars.png");
await fly("enceladus");
await shot("26-enceladus.png");

await page.click("#scale-prop");
await page.waitForTimeout(400);
await page.keyboard.press("Escape");
await shot("09-proportional.png");
await page.click("#scale-exp");

await enterSandbox();
await shot("10-sandbox.png");

await scenario("moonbirth");
await waitSep(14500);
await shot("11-before-contact.png");
await waitSep(10000);
await page.waitForTimeout(800);
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(250);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(9000);
await shot("13-debris-disc.png");

await scenario("grazing");
await waitSep(10000);
await page.waitForTimeout(6000);
await shot("15-grazing.png");

await scenario("fast");
await waitSep(10000);
await page.waitForTimeout(2500);
await shot("16-shattered.png");

await scenario("blackhole");
await page.waitForTimeout(5000);
await shot("17-black-hole.png");

await scenario("slow");
await tool(8);
const earth = await screenOf("earth");
if (earth) {
  await page.mouse.move(earth.x - 40, earth.y);
  await page.mouse.down();
  await page.mouse.move(earth.x + 50, earth.y + 10, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(800);
await shot("18-laser.png");

await page.click("#clear");
await page.waitForTimeout(300);
await tool(4);
await page.mouse.click(960, 500);
await page.waitForTimeout(500);
await shot("19-empty-space.png");

await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(300);
await shot("20-ui-1280.png");
await page.setViewportSize({ width: 2560, height: 1440 });
await page.waitForTimeout(300);
await shot("21-ui-2560.png");
await page.setViewportSize({ width: 1920, height: 1080 });

await page.click("#restart");
await page.waitForTimeout(400);
await tool(7);
await page.mouse.move(900, 480);
await page.mouse.down();
await page.mouse.move(1040, 520, { steps: 10 });
await page.mouse.up();
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(300);
await tool(17);
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(2500);
await shot("23-supernova.png");

await scenario("moonbirth");
await waitSep(11000);
await tool(19);
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(400);
await shot("24-xray.png");

const gpu = await page.evaluate(async () => {
  const adapter = await navigator.gpu.requestAdapter();
  const info = adapter?.info ?? {};
  return { vendor: info.vendor, architecture: info.architecture, device: info.device, description: info.description, ua: navigator.userAgent };
});
fs.writeFileSync("verification/_gpu.json", JSON.stringify(gpu, null, 2));
console.log("gpu", gpu);
await browser.close();
console.log("stills done");
