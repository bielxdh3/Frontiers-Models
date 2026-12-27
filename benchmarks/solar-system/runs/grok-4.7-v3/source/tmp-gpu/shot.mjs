import { chromium } from "playwright";
import fs from "fs";

const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("console", (msg) => console.log("CONSOLE", msg.type(), msg.text()));
page.on("pageerror", (err) => console.log("PAGEERROR", err.message));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(8000);
fs.mkdirSync("verification", { recursive: true });
await page.screenshot({ path: "verification/_boot.png" });
const loadHidden = await page.locator("#load").evaluate((el) => el.hidden);
const gpuHidden = await page.locator("#gpu-missing").evaluate((el) => el.hidden);
console.log({ loadHidden, gpuHidden, title: await page.title() });
await browser.close();
