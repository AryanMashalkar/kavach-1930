/* Run with: npm run test (second half). Public API, lookup heuristics, rate limiter, triage, Academy and Pulse data. */
process.env.KAVACH_DEMO_MODE = "1"; // never call a live model from tests
import assert from "node:assert/strict";
import { SEED_BLOCKLIST } from "../data/blocklist";
import { POST, GET } from "../app/api/v1/analyze/route";
import { SANDBOX_API_KEY } from "../lib/api-keys";
import { createLimiter } from "../lib/rate-limit";
import { detectType, editDistance, lookup } from "../lib/lookup";
import { triageText } from "../lib/triage";
import { SAMPLES } from "../data/samples";
import { isVerbatim } from "../lib/quotes";

let passed = 0;
const ok = async (name: string, fn: () => void | Promise<void>) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const call = (body: unknown, headers: Record<string, string> = {}, raw?: string) =>
  POST(new Request("http://localhost/api/v1/analyze", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: raw ?? JSON.stringify(body) }));
const keyed = { "x-kavach-key": SANDBOX_API_KEY };
const SCAM_TEXT = "This is Inspector Rao from the CBI cyber cell. You are under digital arrest. Do not tell anyone, not even your family. Transfer your savings to the RBI safe account for verification now.";

async function main() {
  console.log("Public API /api/v1/analyze");
  await ok("missing key -> 401 JSON", async () => {
    const r = await call({ text: SCAM_TEXT });
    assert.equal(r.status, 401);
    assert.equal((await r.json()).error.code, "missing_api_key");
  });
  await ok("wrong key -> 401 invalid_api_key", async () => {
    const r = await call({ text: SCAM_TEXT }, { "x-kavach-key": "nope" });
    assert.equal(r.status, 401);
    assert.equal((await r.json()).error.code, "invalid_api_key");
  });
  await ok("bad JSON -> 400", async () => {
    const r = await call(null, keyed, "{not json");
    assert.equal(r.status, 400);
    assert.equal((await r.json()).error.code, "invalid_json");
  });
  await ok("empty text -> 400, wrong content type -> 415, too long -> 413, bad lang -> 400", async () => {
    assert.equal((await call({ text: "  " }, keyed)).status, 400);
    const ct = await POST(new Request("http://localhost/api/v1/analyze", { method: "POST", headers: { ...keyed, "content-type": "text/plain" }, body: "hi" }));
    assert.equal(ct.status, 415);
    assert.equal((await call({ text: "x".repeat(20_001) }, keyed)).status, 413);
    assert.equal((await call({ text: SCAM_TEXT, lang: "xx" }, keyed)).status, 400);
    assert.equal((await call({ sample_id: "nope" }, keyed)).status, 400);
  });
  await ok("free text returns verdict, score, patterns, verified quotes, actions, demo flag", async () => {
    const r = await call({ text: SCAM_TEXT }, keyed);
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.demo, true);
    assert.equal(j.verdict, "SCAM");
    assert.ok(j.score >= 70);
    assert.ok(j.patterns.length >= 1);
    assert.ok(j.evidence.length >= 1);
    for (const e of j.evidence) assert.ok(isVerbatim(e.quote, SCAM_TEXT), `quote not verbatim: ${e.quote}`);
    assert.ok(j.actions.length >= 1);
    assert.ok(r.headers.get("x-ratelimit-remaining"));
  });
  await ok("sample_id returns the cached pipeline result with demo:true", async () => {
    const j = await (await call({ sample_id: "digital-arrest", lang: "hi" }, keyed)).json();
    assert.equal(j.demo, true);
    assert.equal(j.engine, "cached-sample");
    assert.equal(j.verdict, "SCAM");
    assert.ok(j.facts.length >= 1);
  });
  await ok("benign text is not flagged", async () => {
    const j = await (await call({ text: "Your electricity bill for October is Rs 1,240, due on 12 November. Pay through the official app. We will never ask for your OTP." }, keyed)).json();
    assert.equal(j.verdict, "LIKELY SAFE");
  });
  await ok("GET describes the API without a key", async () => {
    const j = await (await GET()).json();
    assert.equal(j.version, "v1");
    assert.ok(j.sample_ids.length >= 5);
  });
  await ok("rate limit returns 429 with Retry-After", async () => {
    const key = "demo_ratelimit_test";
    let last: Response | null = null;
    // Only demo_ keys listed in KAVACH_API_KEYS pass auth; use it for an isolated bucket.
    process.env.KAVACH_API_KEYS = key;
    for (let i = 0; i < 12; i++) last = await call({ text: SCAM_TEXT }, { "x-kavach-key": key });
    assert.equal(last!.status, 429);
    assert.ok(Number(last!.headers.get("retry-after")) >= 1);
    assert.equal((await last!.json()).error.code, "rate_limited");
  });

  console.log("Rate limiter");
  await ok("sliding window frees up after the window", () => {
    let t = 0;
    const l = createLimiter(2, 1000, () => t);
    assert.ok(l.check("a").ok && l.check("a").ok);
    assert.equal(l.check("a").ok, false);
    assert.ok(l.check("b").ok);
    t = 1001;
    assert.ok(l.check("a").ok);
  });

  console.log("Suspect Lookup heuristics");
  await ok("type detection", () => {
    assert.equal(detectType("+91 98765 43210"), "phone");
    assert.equal(detectType("sbi.refund@ybl"), "upi");
    assert.equal(detectType("https://sbi-kyc.in/x"), "url");
    assert.equal(detectType("sbi-kyc.in"), "url");
    assert.equal(detectType("hello"), "unknown");
  });
  await ok("edit distance", () => {
    assert.equal(editDistance("hdfc", "hdfc"), 0);
    assert.equal(editDistance("hdfcbank", "hdfcbnak"), 2);
  });
  await ok("lookalike domain with brand + kyc is high risk", () => {
    const r = lookup("sbi-kyc-update.in");
    assert.equal(r.risk, "high");
    assert.ok(r.reasons.some((x) => /sbi\.co\.in/i.test(x.en)));
  });
  await ok("official domain is low risk", () => assert.equal(lookup("https://www.sbi.co.in/web/personal").risk, "low"));
  await ok("brand on an official-looking subdomain of a scam TLD is high risk", () => assert.equal(lookup("https://sbi.co.in.verify-now.top/login").risk, "high"));
  await ok("punycode and risky TLD are flagged", () => {
    assert.equal(lookup("xn--sbi-9ma.com").risk, "high");
    assert.ok(lookup("secure-claim.xyz").reasons.some((x) => /\.xyz/.test(x.en)));
  });
  await ok("typo-squat within edit distance is flagged", () => {
    const r = lookup("hdfcbnak.com");
    assert.ok(r.risk !== "low", `got ${r.risk}`);
  });
  await ok("UPI impersonation and random handles", () => {
    assert.equal(lookup("sbi.refund@ybl").risk, "high");
    assert.ok(["medium", "high"].includes(lookup("qwrtpsdfgh3849@xyz").risk));
    assert.equal(lookup("john.doe@okhdfcbank").risk, "low");
  });
  await ok("foreign prefix and spam series for phones", () => {
    assert.ok(["medium", "high"].includes(lookup("+92 300 1234567").risk));
    assert.ok(lookup("+91 00000 99999").reasons.some((x) => x.source === "heuristic" && x.weight > 0));
    assert.equal(lookup("+91 81234 56709").risk, "low");
  });
  await ok("community blocklist match is high risk and labelled community/demo", () => {
    const e = SEED_BLOCKLIST.find((b) => b.type === "phone")!;
    const r = lookup(e.value.replace(/\s/g, ""));
    assert.equal(r.risk, "high");
    assert.ok(r.reasons.some((x) => x.source === "community" && /Demo data/.test(x.en)));
  });
  await ok("own-analysis match is labelled 'yours'", () => {
    const r = lookup("scam-pay@ybl", { mine: [{ value: "scam-pay@ybl", type: "upi", verdict: "SCAM" }] });
    assert.ok(r.reasons.some((x) => x.source === "yours"));
    assert.equal(r.risk, "high");
  });
  await ok("every reason has English and Hindi text", () => {
    for (const i of ["sbi-kyc-update.in", "sbi.refund@ybl", "+92 300 1234567", "9876543210@ybl"]) {
      for (const x of lookup(i).reasons) assert.ok(x.en.length > 10 && /[\u0900-\u097f]/.test(x.hi));
    }
  });

  console.log("Console triage");
  await ok("every sample triages with verbatim evidence", () => {
    for (const s of SAMPLES) {
      const t = triageText(s.intake.transcript);
      for (const e of t.evidence) assert.ok(isVerbatim(e.quote, s.intake.transcript));
    }
  });

  const { runModuleChecks } = await import("./check-sprint3-data");
  passed += await runModuleChecks(ok);
  console.log(`\n${passed} sprint-3 checks passed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
