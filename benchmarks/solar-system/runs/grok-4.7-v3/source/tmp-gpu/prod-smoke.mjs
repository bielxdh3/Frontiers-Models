import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const failed = [];
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("requestfailed", (r) => failed.push(r.url() + " " + r.failure()?.errorText));
await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 240000 });
const gpuMissing = await page.locator("#gpu-missing").evaluate((el) => !el.hidden);
const adapter = await page.evaluate(async () => {
  const a = await navigator.gpu?.requestAdapter();
  return a ? { vendor: a.info?.vendor, architecture: a.info?.architecture } : null;
});
await page.screenshot({ path: "tmp-gpu/fixshots/prod-opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(1200);
await page.screenshot({ path: "tmp-gpu/fixshots/prod-overview.png" });
await page.click("#sandbox");
await page.waitForTimeout(400);
const skip = page.locator("#tut-skip");
if (await skip.count()) await skip.click();
await page.waitForTimeout(800);
await page.screenshot({ path: "tmp-gpu/fixshots/prod-sandbox.png" });
const ui = await page.evaluate(() => ({
  sandbox: !!document.getElementById("hotbar"),
  tools: document.querySelectorAll("#hotbar .tool").length,
  loadHidden: document.getElementById("load")?.hidden === true,
}));
console.log(JSON.stringify({ gpuMissing, adapter, ui, failed }, null, 2));
await browser.close();
