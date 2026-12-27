import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?cap=1", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.waitForTimeout(2200);
await page.screenshot({ path: "verification/01-opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(700);
await page.screenshot({ path: "verification/02-overview.png" });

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
  await page.waitForTimeout(500);
}
async function fly(id, parent) {
  await overview();
  if (parent) {
    const pp = await screenOf(parent);
    if (pp) {
      await page.mouse.click(pp.x, pp.y);
      await page.waitForTimeout(2800);
    }
  }
  const p = await screenOf(id);
  console.log("fly", id, p);
  if (!p) throw new Error("missing " + id);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(3000);
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}

await fly("sun");
await shot("03-sun-close.png");
await fly("earth");
await page.mouse.move(960, 540);
await page.mouse.down({ button: "right" });
await page.mouse.move(1180, 560, { steps: 10 });
await page.mouse.up({ button: "right" });
await shot("04-earth-terminator.png");
await fly("jupiter");
await shot("05-jupiter.png");
await fly("saturn");
await shot("06-saturn.png");
await page.mouse.move(960, 540);
await page.mouse.wheel(0, -900);
await page.waitForTimeout(800);
await shot("07-inside-rings.png");
await fly("io", "jupiter");
await shot("08-io.png");
await overview();
await page.click("#scale-prop");
await page.waitForTimeout(400);
await shot("09-proportional.png");
await page.click("#scale-exp");
await fly("mars");
await page.mouse.down({ button: "right" });
await page.mouse.move(1100, 620, { steps: 8 });
await page.mouse.up({ button: "right" });
await shot("25-mars.png");
await fly("enceladus", "saturn");
await shot("26-enceladus.png");

await overview();
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await shot("10-sandbox.png");

async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(150);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}
async function waitSep(limit, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const sep = await page.evaluate(() => {
      const app = window.__orbit;
      const a = app.bodies.find((b) => b.id === "earth");
      const b = app.bodies.find((b) => b.id === "mars" || b.kind === "blackhole");
      if (!a || !b) return 1e12;
      return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    });
    if (sep < limit) return sep;
    await page.waitForTimeout(300);
  }
  return null;
}

await scenario("moonbirth");
await waitSep(14000, 80000);
await shot("11-before-contact.png");
await waitSep(10000, 40000);
await page.waitForTimeout(2500);
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(200);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(8000);
await shot("13-debris-disc.png");

await scenario("grazing");
await waitSep(10000, 80000);
await page.waitForTimeout(6000);
await shot("15-grazing.png");

await scenario("fast");
await waitSep(10000, 80000);
await page.waitForTimeout(4500);
await shot("16-shattered.png");

await scenario("blackhole");
await page.waitForTimeout(12000);
await shot("17-black-hole.png");

await scenario("slow");
await page.waitForTimeout(400);
const earth = await screenOf("earth");
await page.locator("#hotbar .tool").nth(8).click();
if (earth) {
  await page.mouse.move(earth.x - 70, earth.y - 10);
  await page.mouse.down();
  await page.mouse.move(earth.x + 80, earth.y + 16, { steps: 18 });
  await page.mouse.up();
}
await page.waitForTimeout(700);
await shot("18-laser.png");

await page.locator("#hotbar .tool").nth(7).click();
await page.mouse.move(620, 430);
await page.mouse.down();
await page.mouse.move(860, 430, { steps: 8 });
await page.mouse.move(860, 620, { steps: 8 });
await page.mouse.move(620, 620, { steps: 8 });
await page.mouse.move(620, 430, { steps: 8 });
await page.mouse.up();
await shot("22-sculpt.png");

await page.click("#restart");
await page.waitForTimeout(400);
await overview();
await page.locator("#hotbar .tool").nth(17).click();
const sun = await screenOf("sun");
if (sun) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(4500);
await shot("23-supernova.png");

await scenario("moonbirth");
await waitSep(10500, 80000);
await page.locator("#hotbar .tool").nth(19).click();
const hit = await screenOf("earth");
if (hit) await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(300);
await shot("24-xray.png");

await page.click("#clear");
await page.waitForTimeout(200);
await page.locator("#hotbar .tool").nth(4).click();
await page.mouse.click(960, 500);
await page.waitForTimeout(500);
await shot("19-empty-space.png");

await page.setViewportSize({ width: 1280, height: 720 });
await page.waitForTimeout(300);
await shot("20-ui-1280.png");
await page.setViewportSize({ width: 2560, height: 1440 });
await page.waitForTimeout(300);
await shot("21-ui-2560.png");

const gpu = await page.evaluate(async () => {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  const info = adapter?.info ?? {};
  return { vendor: info.vendor, architecture: info.architecture, device: info.device, description: info.description, ua: navigator.userAgent };
});
console.log("gpu", JSON.stringify(gpu));
await browser.close();
console.log("capture done");
