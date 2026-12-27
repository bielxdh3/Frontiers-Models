import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("console", (msg) => {
  if (msg.type() === "error" || msg.type() === "warning") console.log("CONSOLE", msg.type(), msg.text());
});
page.on("pageerror", (err) => console.log("PAGEERROR", err.message, err.stack));
await page.goto("http://127.0.0.1:5173/?v=4", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => document.getElementById("load")?.hidden === true, { timeout: 180000 });
await page.waitForTimeout(1600);
await page.screenshot({ path: "verification/_opening.png" });
await page.keyboard.press("Escape");
await page.waitForTimeout(800);
await page.screenshot({ path: "verification/_overview.png" });
await browser.close();
console.log("done");
