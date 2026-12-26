import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("console", (msg) => {
  if (msg.type() === "error") console.log("CONSOLE", msg.text());
});
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/?v=3", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 60000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: "verification/_opening.png" });
const opening = await page.evaluate(() => {
  const app = window.__orbit;
  return app && { opening: app.opening, openingT: app.openingT, contact: app.contactSlow, scale: app.scale };
});
console.log("opening", opening);
await page.keyboard.press("Escape");
await page.waitForTimeout(900);
const overview = await page.evaluate(() => {
  const app = window.__orbit;
  const earth = app.view.visuals.get("earth");
  const sun = app.view.visuals.get("sun");
  return {
    contact: app.contactSlow,
    dist: app.dist,
    cam: app.view.camera.position.toArray(),
    earthScale: earth?.group.scale.x,
    sunScale: sun?.group.scale.x,
    earthPos: earth?.group.position.toArray(),
  };
});
console.log("overview", overview);
await page.screenshot({ path: "verification/_overview.png" });
await browser.close();
console.log("done");
