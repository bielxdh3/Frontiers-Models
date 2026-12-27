import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?diag=tools3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.keyboard.press("Escape");

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    const vis = body && app.view.visuals.get(body.id);
    if (!vis) return null;
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, pred);
}
async function flyEarth() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(250);
  for (let i = 0; i < 6; i++) {
    const earth = await screenOf("earth");
    if (!earth) continue;
    await page.mouse.dblclick(earth.x, earth.y);
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      if (!(await page.evaluate(() => window.__orbit.flying))) break;
      await page.waitForTimeout(100);
    }
    if (await page.evaluate(() => window.__orbit.follow === "earth" && window.__orbit.dist < 80000)) return;
  }
}
const tools = page.locator("#hotbar .tool");
await flyEarth();
await tools.nth(6).click();
let t = await screenOf("earth");
await page.mouse.move(t.x, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 160, t.y, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: "tmp-gpu/fixshots/ring3.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(8).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 60, t.y);
await page.mouse.down();
await page.mouse.move(t.x + 70, t.y + 10, { steps: 16 });
await page.waitForTimeout(400);
await page.mouse.up();
await page.waitForTimeout(300);
await page.screenshot({ path: "tmp-gpu/fixshots/laser3.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(9).click();
t = await screenOf("earth");
await page.mouse.move(t.x - 80, t.y - 20);
await page.mouse.down();
await page.mouse.move(t.x + 80, t.y + 24, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(200);
await page.screenshot({ path: "tmp-gpu/fixshots/slice3.png" });

await page.click("#restart");
await page.waitForTimeout(300);
await flyEarth();
await tools.nth(18).click();
t = await screenOf("earth");
await page.mouse.click(t.x, t.y);
await page.waitForTimeout(300);
console.log(await page.evaluate(() => {
  let live = 0;
  const p = window.__orbit.sph.particles;
  for (let i = 0; i < window.__orbit.sph.count; i++) if (p[i * 20 + 3] > 0) live++;
  return live;
}));
await page.screenshot({ path: "tmp-gpu/fixshots/am3.png" });
await browser.close();
