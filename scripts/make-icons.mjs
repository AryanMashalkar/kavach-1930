// Renders the PWA icons from the app's shield mark. Run once: node scripts/make-icons.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const exe = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const mark = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%"><rect width="32" height="32" fill="#0b1b3f"/><g transform="translate(${16 - 16 * pad} ${16 - 16 * pad}) scale(${pad})"><path d="M16 5l9 3.4v7.1c0 5-3.6 9-9 10-5.4-1-9-5-9-10V8.4L16 5z" fill="#ff9933"/><path d="M12 15.5l3 3 5-6" fill="none" stroke="#0b1b3f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
const jobs = [
  ["icon-192.png", 192, 1],
  ["icon-512.png", 512, 1],
  // Maskable icons keep the mark inside the central 80% safe zone.
  ["maskable-512.png", 512, 0.78],
  ["apple-touch-icon.png", 180, 1],
];
mkdirSync("public/icons", { recursive: true });
const browser = await chromium.launch({ executablePath: exe });
for (const [name, size, pad] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0;background:#0b1b3f">${mark(pad)}</body>`);
  await page.screenshot({ path: `public/icons/${name}` });
  await page.close();
}
await browser.close();
console.log("icons written");
