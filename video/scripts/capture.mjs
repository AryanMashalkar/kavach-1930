// Kavach capture: the video-shotcraft three-piece kit (2x full-page textures +
// element cutouts + layout.json), adapted from assets/scripts/capture-template.mjs
// to playwright-core and to Kavach's interactive demo flows.
// Usage: app running in demo mode on :3300, then `node scripts/capture.mjs`
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:3300";
const OUT = path.resolve("public/textures");
const LAYOUT = path.resolve("src/layout.json");
const ONLY = process.argv[2]; // optional: capture a single page key
fs.mkdirSync(OUT, { recursive: true });
const layout = fs.existsSync(LAYOUT) ? JSON.parse(fs.readFileSync(LAYOUT, "utf8")) : {};

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
});
const ctx = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 2,
  reducedMotion: "no-preference",
});
await ctx.addInitScript(() => {
  try { navigator.vibrate = () => true; } catch {}
  try { localStorage.setItem("kavach-theme", "dark"); } catch {}
});
const page = await ctx.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const settle = async (ms = 600) => { await page.evaluate(() => document.fonts.ready); await wait(ms); };

async function go(p) {
  await page.goto(BASE + p, { waitUntil: "networkidle" });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await settle(900);
}
async function bbox(sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
  }, sel);
}
async function full(key, name) {
  await page.evaluate(() => scrollTo(0, 0));
  await settle(400);
  const pageH = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
  layout[key] = layout[key] || { boxes: {} };
  layout[key].pageH = pageH;
  console.log("full", name, pageH);
}
async function view(name) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("view", name);
}
async function cut(key, name, sel, opts = {}) {
  const loc = page.locator(sel).first();
  if (!(await loc.count())) { console.log("MISSING", sel); return; }
  await loc.screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: !!opts.transparent });
  layout[key].boxes[name] = await bbox(sel);
  console.log("cut", name, JSON.stringify(layout[key].boxes[name]));
}
async function box(key, name, sel) {
  layout[key].boxes[name] = await bbox(sel);
}

const flows = {
  async home() {
    await go("/");
    await full("home", "home");
  },
  async guard() {
    await go("/guard");
    await full("guard", "guard-idle");
    for (const s of ["guard-gauge", "guard-transcript", "guard-sim", "guard-score"]) await box("guard", s, `[data-testid="${s}"]`);
    await page.getByTestId("guard-sim").click();
    // Sample the climbing meter as a sequence of viewport frames
    const t0 = Date.now();
    let i = 0;
    while (i < 14) {
      await wait(1500);
      if (await page.getByTestId("alarm-overlay").count()) break;
      await page.evaluate(() => scrollTo(0, 0));
      await view(`guard-step-${i}`);
      i++;
    }
    layout.guard.steps = i;
    await page.getByTestId("alarm-overlay").waitFor({ timeout: 45000 });
    await wait(900);
    await view("guard-alarm");
    await cut("guard", "alarm-card", '[data-testid="alarm-overlay"] > *');
    console.log("guard took", Date.now() - t0);
  },
  async guard86() {
    // Final meter state (86/100) that triggers the alarm: run the sim, dismiss the overlay, capture the page.
    await go("/guard");
    await page.getByTestId("guard-sim").click();
    await page.getByTestId("alarm-overlay").waitFor({ timeout: 45000 });
    await wait(600);
    await page.getByTestId("alarm-close").click();
    await wait(900);
    await page.evaluate(() => scrollTo(0, 0));
    await view("guard-step-7");
  },
  async decoy() {
    await go("/decoy");
    await full("decoy", "decoy-idle");
    await page.getByTestId("watch-demo").click();
    await wait(7000);
    await page.evaluate(() => scrollTo(0, 0));
    await view("decoy-mid");
    await wait(11000);
    await full("decoy", "decoy");
    for (const s of ["chat-log", "intel-panel", "wasted-chip", "decoy-card"]) await box("decoy", s, `[data-testid="${s}"]`);
    await cut("decoy", "intel-panel", '[data-testid="intel-panel"]');
    await cut("decoy", "chat-log", '[data-testid="chat-log"]');
    await page.getByTestId("stop-demo").click().catch(() => {});
  },
  async qr() {
    await go("/qr");
    await full("qr", "qr-idle");
    await box("qr", "sample", '[data-testid="qr-sample-scam-refund"]');
    await page.getByTestId("qr-sample-scam-refund").click();
    await page.getByTestId("qr-result").waitFor({ timeout: 15000 });
    await settle(1500);
    await full("qr", "qr");
    for (const s of ["qr-result", "qr-verdict", "qr-fields", "qr-flags", "qr-msg"]) await box("qr", s, `[data-testid="${s}"]`);
    await cut("qr", "qr-verdict", '[data-testid="qr-verdict"]');
    await cut("qr", "qr-result", '[data-testid="qr-result"]');
  },
  async xray() {
    await go("/xray");
    await page.getByTestId("xray-example").first().click();
    await page.getByTestId("xray-report").waitFor({ timeout: 20000 });
    await settle(1500);
    await full("xray", "xray");
    for (const s of ["xray-report", "xray-verdict", "xray-chain", "xray-rdap", "xray-tls", "xray-brand", "xray-reasons"]) await box("xray", s, `[data-testid="${s}"]`);
    await cut("xray", "xray-chain", '[data-testid="xray-chain"]');
    await cut("xray", "xray-rdap", '[data-testid="xray-rdap"]');
    await cut("xray", "xray-verdict", '[data-testid="xray-verdict"]');
  },
  async console() {
    await go("/console");
    await full("console", "console");
    for (const s of ["console-stats", "campaign-graph", "campaign-cards", "export-stix", "case-list"]) await box("console", s, `[data-testid="${s}"]`);
    await cut("console", "campaign-graph", '[data-testid="campaign-graph"]');
    await cut("console", "campaign-card", '[data-testid="campaign-card"]');
  },
  async business() {
    await go("/business");
    await full("business", "business");
    for (const s of ["biz-market", "biz-revenue", "biz-unit", "biz-compare", "biz-stat"]) await box("business", s, `[data-testid="${s}"]`);
    await cut("business", "biz-unit", '[data-testid="biz-unit"]');
  },
  async security() {
    await go("/security");
    await full("security", "security");
    for (const s of ["owasp-list", "security-toolkit"]) await box("security", s, `[data-testid="${s}"]`);
    await cut("security", "owasp-list", '[data-testid="owasp-list"]');
  },
};

for (const [k, fn] of Object.entries(flows)) {
  if (ONLY && ONLY !== k) continue;
  try { await fn(); } catch (e) { console.log("FAIL", k, e.message.split("\n")[0]); }
  fs.writeFileSync(LAYOUT, JSON.stringify(layout, null, 1));
}
await browser.close();
console.log("done");
