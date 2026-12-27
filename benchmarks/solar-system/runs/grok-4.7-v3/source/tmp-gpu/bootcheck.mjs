import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text()); });
await page.goto("http://127.0.0.1:5173/?v=10", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(8000);
const info = await page.evaluate(() => ({
  loadHidden: document.getElementById("load")?.hidden,
  loadText: document.getElementById("load-label")?.textContent,
  sandbox: !!document.getElementById("sandbox"),
  gpu: document.getElementById("gpu-missing")?.hidden,
  orbit: !!window.__orbit,
}));
console.log(info);
await browser.close();
