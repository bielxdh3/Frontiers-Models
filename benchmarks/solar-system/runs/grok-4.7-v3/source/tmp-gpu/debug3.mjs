import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://127.0.0.1:5173/?v=2", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__orbit && document.getElementById("load")?.hidden === true, { timeout: 60000 });
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
const info = await page.evaluate(async () => {
  const app = window.__orbit;
  const mod = await import("/src/sim.ts");
  const factors = mod.visualFactors({ mode: app.scale, camDist: 2e9, nearestRadius: 6371, contact: app.contactSlow });
  return { scale: app.scale, contact: app.contactSlow, factors, mode: app.mode };
});
console.log(info);
await browser.close();
