// Saves still images of the 3D project shapes for visitors without 3D or with reduced motion.
// Usage: start the site, then node scripts/make-stills.mjs http://localhost:3000
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] ?? "http://localhost:3000";
mkdirSync("public/still", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url);
await page.waitForSelector("[data-world-canvas] canvas");
await page.addStyleTag({ content: "html, body { background: transparent !important } main, header, .ring-cursor { opacity: 0 !important }" });
await page.waitForTimeout(3500);
for (const name of ["exam", "scan", "tower", "hostel"]) {
  await page.evaluate((pose) => {
    const box = document.querySelector(`[data-pose=${pose}]`).getBoundingClientRect();
    window.scrollTo(0, window.scrollY + box.top + box.height / 2 - window.innerHeight / 2);
  }, name);
  await page.waitForTimeout(1500);
  const png = await page.screenshot({ omitBackground: true, clip: { x: 651, y: 50, width: 789, height: 789 } });
  const { default: sharp } = await import("sharp");
  await sharp(png).resize(720, 720).webp({ quality: 68, alphaQuality: 60 }).toFile(`public/still/${name}.webp`);
}
await browser.close();
