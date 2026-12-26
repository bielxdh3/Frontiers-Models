import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?tools=recheck", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.click("#sandbox");
await page.waitForTimeout(250);
const tut = page.locator("#tut-skip");
if (await tut.count()) await tut.click();

async function screenOf(pred) {
  return page.evaluate((fn) => {
    const app = window.__orbit;
    const body = app.bodies.find((b) => b.alive && (b.id === fn || b.nameId === fn));
    if (!body) return null;
    const vis = app.view.visuals.get(body.id);
    const p = vis.group.position.clone().project(app.view.camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }, pred);
}
async function flyEarth() {
  await page.locator("#overview").click({ force: true });
  await page.waitForTimeout(300);
  const earth = await screenOf("earth");
  await page.mouse.dblclick(earth.x, earth.y);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    if (!(await page.evaluate(() => window.__orbit.flying))) break;
    await page.waitForTimeout(100);
  }
}
async function restart() {
  await page.keyboard.press("Escape");
  await page.click("#restart");
  await page.waitForTimeout(400);
  await flyEarth();
}

const tools = page.locator("#hotbar .tool");
await flyEarth();
await page.locator("#speed").fill("20");

await tools.nth(9).click();
let t = await screenOf("earth");
await page.mouse.move(t.x - 80, t.y - 10);
await page.mouse.down();
await page.mouse.move(t.x + 80, t.y + 16, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(700);
console.log("slice", await page.evaluate(() => ({ particles: window.__orbit.sph.count, opened: window.__orbit.bodies.find((b) => b.id === "earth")?.opened })));
await page.screenshot({ path: "tmp-gpu/fixshots/tools/r-slice.png" });
await restart();
await page.locator("#speed").fill("20");

await tools.nth(10).click();
t = await screenOf("earth");
await page.mouse.move(t.x, t.y + 6);
await page.mouse.down();
await page.waitForTimeout(1200);
await page.mouse.up();
await page.waitForTimeout(900);
console.log("bomb", await page.evaluate(() => ({ particles: window.__orbit.sph.count, heat: window.__orbit.bodies.find((b) => b.id === "earth")?.heat })));
await page.screenshot({ path: "tmp-gpu/fixshots/tools/r-bomb.png" });
await restart();

await tools.nth(17).click();
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(400);
const sun = await screenOf("sun");
console.log("sun", sun);
if (sun) await page.mouse.click(sun.x, sun.y);
await page.waitForTimeout(5000);
console.log("nova", await page.evaluate(() => ({ nova: !!window.__orbit.supernova, r: window.__orbit.supernova?.r, particles: window.__orbit.sph.count })));
await page.screenshot({ path: "tmp-gpu/fixshots/tools/r-supernova.png" });
await browser.close();
