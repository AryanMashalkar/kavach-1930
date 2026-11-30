/**
 * Browser check + README screenshots. Usage (server already running):
 *   BASE_URL=http://localhost:3100 CHROME_PATH=/path/to/chrome node scripts/screenshots.mjs
 * Visits every page at 375px and desktop, in both themes and both languages: fails on console errors,
 * horizontal scroll, or any non-200 page. Writes docs/screenshots/*.png.
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });
const PAGES = ["/", "/analyze", "/guard", "/rescue", "/business", "/architecture", "/eval"];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const problems = [];

for (const [name, viewport] of [["mobile", { width: 375, height: 800 }], ["desktop", { width: 1280, height: 800 }]]) {
  for (const theme of ["dark", "light"]) {
    for (const lang of ["en", "hi"]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: name === "mobile" ? 2 : 1 });
      await ctx.addInitScript(([t, l]) => { localStorage.setItem("kavach-theme", t); localStorage.setItem("kavach-lang", l); }, [theme, lang]);
      for (const path of PAGES) {
        const page = await ctx.newPage();
        const errs = [];
        page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
        page.on("pageerror", (e) => errs.push(String(e)));
        const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
        if (res?.status() !== 200) problems.push(`${path} status ${res?.status()}`);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 0) problems.push(`${name}/${theme}/${lang} ${path}: horizontal overflow ${overflow}px`);
        if (errs.length) problems.push(`${name}/${theme}/${lang} ${path}: console ${errs.join(" | ").slice(0, 200)}`);
        if (theme === "dark" && lang === "en") {
          const slug = path === "/" ? "home" : path.slice(1);
          await page.screenshot({ path: `${OUT}/${slug}-${name}.png`, fullPage: false });
        }
        await page.close();
      }
      await ctx.close();
    }
  }
}
// Every internal link in the header and footer must resolve.
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(BASE + "/business", { waitUntil: "networkidle" });
const hrefs = await page.$$eval("header a[href^='/'], footer a[href^='/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
for (const h of hrefs) {
  const r = await ctx.request.get(BASE + h);
  if (r.status() !== 200) problems.push(`link ${h} -> ${r.status()}`);
}
await browser.close();
console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : `OK: ${PAGES.length} pages x 2 viewports x 2 themes x 2 langs clean; ${hrefs.length} nav/footer links resolve`);
process.exit(problems.length ? 1 : 0);
