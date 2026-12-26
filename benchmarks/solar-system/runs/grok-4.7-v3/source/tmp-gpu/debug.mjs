import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 60000 });
await page.waitForTimeout(1200);
const info = await page.evaluate(() => {
  const canvas = document.querySelector("canvas");
  return {
    canvas: canvas ? { w: canvas.width, h: canvas.height, cw: canvas.clientWidth, ch: canvas.clientHeight } : null,
    loadHidden: document.getElementById("load")?.hidden,
  };
});
console.log(info);
await page.screenshot({ path: "verification/_debug.png" });
await browser.close();
