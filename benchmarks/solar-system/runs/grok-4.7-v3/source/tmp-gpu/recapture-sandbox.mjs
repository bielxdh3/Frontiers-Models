import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://127.0.0.1:5173/?sb=2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
await page.click("#sandbox");
await page.waitForTimeout(250);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();

async function scenario(id) {
  await page.click("#scenarios");
  await page.waitForTimeout(200);
  await page.click(`[data-sc="${id}"]`);
  await page.waitForTimeout(400);
}
async function sepNow() {
  return page.evaluate(() => {
    const app = window.__orbit;
    const a = app.bodies.find((b) => b.id === "earth");
    const b = app.bodies.find((x) => x.id === "mars" || x.kind === "blackhole");
    if (!a || !b) return { sep: 1e12, particles: app.sph.count, paused: app.clock.paused };
    return { sep: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), particles: app.sph.count, paused: app.clock.paused, deformed: a.deformed };
  });
}
async function waitSep(limit, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await sepNow();
    if (s.sep < limit) return s;
    await page.waitForTimeout(200);
  }
  return sepNow();
}
async function shot(name) {
  await page.screenshot({ path: `verification/${name}` });
  console.log("shot", name);
}

await scenario("moonbirth");
console.log("approach", await waitSep(14000, 90000));
await shot("11-before-contact.png");
console.log("contact", await waitSep(9780, 70000));
await page.waitForTimeout(2500);
console.log("contact later", await sepNow());
await shot("12-contact.png");
await page.keyboard.press("p");
await page.waitForTimeout(250);
await shot("14-particles.png");
await page.keyboard.press("p");
await page.waitForTimeout(16000);
await shot("13-debris-disc.png");

await scenario("grazing");
console.log("grazing", await waitSep(9800, 90000));
await page.waitForTimeout(18000);
console.log("grazing after", await sepNow());
await shot("15-grazing.png");

await scenario("fast");
console.log("fast", await waitSep(9800, 90000));
await page.waitForTimeout(6000);
await shot("16-shattered.png");

await page.click("#restart");
await page.waitForTimeout(400);
await page.locator("#overview").click({ force: true });
await page.waitForTimeout(500);
await page.locator("#hotbar .tool").nth(17).click();
const sun = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("sun");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.click(sun.x, sun.y);
const n0 = Date.now();
while (Date.now() - n0 < 30000) {
  const info = await page.evaluate(() => ({ r: window.__orbit.supernova?.r ?? 0, paused: window.__orbit.clock.paused, sun: window.__orbit.bodies.find((b) => b.kind === "star")?.radius, rim: window.__orbit.view.shellRim.visible, scale: window.__orbit.view.shell.scale.x }));
  console.log("nova", info);
  if (info.r > 1.7e8) break;
  await page.waitForTimeout(400);
}
await shot("23-supernova.png");

await scenario("moonbirth");
console.log("xray wait", await waitSep(9900, 90000));
await page.waitForTimeout(2000);
await page.locator("#hotbar .tool").nth(19).click();
const hit = await page.evaluate(() => {
  const app = window.__orbit;
  const vis = app.view.visuals.get("earth");
  const p = vis.group.position.clone().project(app.view.camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
});
await page.mouse.click(hit.x, hit.y);
await page.waitForTimeout(500);
await shot("24-xray.png");
await browser.close();
console.log("sandbox recapture done");
