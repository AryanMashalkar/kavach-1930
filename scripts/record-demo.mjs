// Records the Kavach-1930 demo walkthrough as a video, driving the real app in demo mode.
// Usage: start the app (KAVACH_DEMO_MODE=1 npm start -- -p 3300), then:
//   node scripts/record-demo.mjs [baseUrl] [outDir]
// Output: <outDir>/kavach-demo.webm (1280x720). Upload as-is or convert to mp4.
import { chromium } from "playwright-core";
import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const BASE = process.argv[2] || "http://localhost:3300";
const OUT = process.argv[3] || "docs/video";
const TMP = join(OUT, "_raw");
const SIZE = { width: 1280, height: 720 };
mkdirSync(TMP, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
});
const context = await browser.newContext({
  viewport: SIZE,
  deviceScaleFactor: 1,
  recordVideo: { dir: TMP, size: SIZE },
  permissions: ["clipboard-read", "clipboard-write"],
});
// Silence the alarm tone and vibration in the headless recording; the visuals stay identical.
await context.addInitScript(() => {
  try { navigator.vibrate = () => true; } catch {}
  localStorage.setItem("kavach-theme", "dark");
});
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

/** Lower-third caption that survives until replaced. */
async function caption(title, sub = "") {
  await page.evaluate(([t, s]) => {
    let el = document.getElementById("__demo_cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__demo_cap";
      el.style.cssText =
        "position:fixed;left:24px;bottom:24px;z-index:2147483647;max-width:760px;padding:14px 20px;" +
        "border-radius:14px;background:rgba(8,15,35,.92);color:#fff;font:600 22px/1.3 system-ui,sans-serif;" +
        "box-shadow:0 10px 30px rgba(0,0,0,.45);border-left:6px solid #f59e0b;pointer-events:none;transition:opacity .3s";
      document.body.appendChild(el);
    }
    el.innerHTML = t + (s ? `<div style="font-weight:500;font-size:16px;opacity:.85;margin-top:4px">${s}</div>` : "");
  }, [title, sub]);
}

/** Full-screen title card. */
async function card(title, sub, ms) {
  await page.setContent(`<!doctype html><html><body style="margin:0;height:100vh;display:flex;flex-direction:column;
    align-items:center;justify-content:center;background:radial-gradient(circle at 30% 20%,#1e3a8a,#070d1f 70%);
    color:#fff;font-family:system-ui,sans-serif;text-align:center">
    <div style="font-size:64px;font-weight:800;letter-spacing:-1px">${title}</div>
    <div style="margin-top:18px;font-size:26px;opacity:.88;max-width:960px;line-height:1.4">${sub}</div>
    </body></html>`);
  await wait(ms);
}

async function go(path) {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await wait(600);
}

async function smoothScroll(px, steps = 12) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, px / steps);
    await wait(60);
  }
}

// 0. Hook
await card(
  "Kavach-1930",
  "An AI shield against “digital arrest” and UPI scams for Bharat<br><span style='font-size:20px;opacity:.75'>BUILD 2036 · Frontier 03: Digital Infrastructure</span>",
  4500,
);

// 1. Landing
await go("/");
await caption("India lost thousands of crores to cyber fraud in 2024", "Kavach checks a call, chat, screenshot, link or QR in seconds, in Hindi or English");
await wait(3500);
await smoothScroll(700);
await wait(2500);

// 2. Decoy: the hero
await go("/decoy");
await caption("Kavach Decoy: AI that wastes the scammer’s time", "“Kamla Devi ji” stalls the scammer and extracts their UPI IDs, numbers and links");
await page.getByTestId("watch-demo").click();
await wait(16000);
await page.getByTestId("intel-panel").scrollIntoViewIfNeeded().catch(() => {});
await caption("Intel extracted automatically", "One click adds it to the blocklist and the 1930 complaint. Kavach never sends money or OTPs.");
await wait(4500);
await page.getByTestId("stop-demo").click().catch(() => {});

// 3. Live Call Guard
await go("/guard");
await caption("Live Call Guard: put a suspicious call on speaker", "The risk meter climbs as red flags appear in real time");
await page.getByTestId("guard-sim").click();
await page.getByTestId("alarm-overlay").waitFor({ timeout: 45000 });
await caption("HANG UP NOW", "Full-screen alarm the moment it becomes a scam");
await wait(4000);
await page.getByTestId("alarm-hung").click();
await wait(1500);

// 4. Analyze a sample with evidence and complaint
await go("/analyze");
await caption("Deep analysis: verdict, verified evidence, auto-drafted complaint", "Every highlighted quote is checked word-for-word against the transcript: no hallucinated evidence");
const chip = page.locator('[data-testid^="sample-"], [data-testid="sample-chip"]').first();
await chip.click();
await wait(7000);
await smoothScroll(900, 16);
await wait(3500);
await smoothScroll(900, 16);
await wait(3000);

// 5. QR scanner
await go("/qr");
await caption("QR / UPI scanner", "“Scan to receive money” is a lie: Kavach shows the QR will SEND money from you");
await page.getByTestId("qr-sample-scam-refund").click();
await page.getByTestId("qr-result").waitFor({ timeout: 15000 });
await page.getByTestId("qr-result").scrollIntoViewIfNeeded();
await wait(5500);

// 6. Link X-ray
await go("/xray");
await caption("Link X-ray: SSRF-safe link inspection", "Redirect chain, domain age via RDAP, TLS, and brand-impersonation check");
await page.getByTestId("xray-example").first().click();
await page.getByTestId("xray-report").waitFor({ timeout: 20000 });
await page.getByTestId("xray-report").scrollIntoViewIfNeeded();
await wait(5500);

// 7. Bank fraud console with fraud-ring graph
await go("/console");
await caption("For banks: fraud-team console", "Auto-triaged cases, scam campaigns linked into fraud rings, STIX 2.1 export");
await wait(2500);
await page.getByTestId("campaign-graph").scrollIntoViewIfNeeded().catch(() => {});
await page.getByTestId("graph-node").first().hover().catch(() => {});
await wait(5000);

// 8. Business
await go("/business");
await caption("The business: B2B API for banks, UPI apps and telcos", "Plus enterprise training and B2G with cyber cells. Every figure is sourced or marked as an estimate.");
await wait(3000);
await smoothScroll(1400, 20);
await wait(3000);

// 9. Proof: security and eval
await go("/security");
await caption("Built like a security company", "Prompt-injection defence, OWASP LLM Top 10 mapping, SSRF guard, privacy by design");
await wait(3500);
await go("/eval");
await caption("Live evaluation on advisory-modelled cases", "Including adversarial attacks. Errors are reported, not hidden.");
await wait(4500);

// 10. Close
await card(
  "Kavach-1930",
  "Hang up. Report. Recover.<br><span style='font-size:20px;opacity:.75'>Helpline 1930 · cybercrime.gov.in</span>",
  4500,
);

const video = page.video();
await context.close();
await browser.close();
const raw = await video.path();
const dest = join(OUT, "kavach-demo.webm");
rmSync(dest, { force: true });
renameSync(raw, dest);
for (const f of readdirSync(TMP)) rmSync(join(TMP, f), { force: true });
rmSync(TMP, { recursive: true, force: true });
console.log("wrote", dest);
