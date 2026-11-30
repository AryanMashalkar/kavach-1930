/* Tests for Link X-ray: page reading, RDAP parsing, brand heuristics, verdicts and the cached demo reports. */
import assert from "node:assert/strict";
import { parseRdap } from "../lib/rdap";
import { DEMO_EXAMPLES, demoReportFor, inspectUrl, normalizeInput, offlineBrandJudgement } from "../lib/xray";
import { readPage } from "../lib/xray-page";

let n = 0;
const t = async (name: string, fn: () => void | Promise<void>) => {
  try {
    await fn();
    n++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${(e as Error).stack}`);
    process.exit(1);
  }
};

async function main() {
  await t("page reader returns title, visible text and signals without running scripts", () => {
    const html = `<html><head><title> Bank &amp; KYC </title><script>var secret='hidden'; eval(atob('x'))</script></head><body><h1>Update KYC</h1><style>.a{}</style><form action="https://collector.example.test/post"><input type="password" name="pw"><input name="otp_code"></form><!-- comment --></body></html>`;
    const p = readPage(html, "https://bank-login.example.org/");
    assert.equal(p.title, "Bank & KYC");
    assert.ok(p.text.includes("Update KYC"));
    assert.ok(!p.text.includes("secret") && !p.text.includes("comment"));
    const ids = p.signals.map((s) => s.id);
    for (const id of ["password_field", "sensitive_input", "cross_domain_form", "obfuscated_js"]) assert.ok(ids.includes(id), id);
  });
  await t("RDAP events become an age in days and a registrar", () => {
    const now = Date.parse("2026-11-30T00:00:00Z");
    const r = parseRdap("example.com", { events: [{ eventAction: "registration", eventDate: "2026-11-20T00:00:00Z" }, { eventAction: "expiration", eventDate: "2027-11-20T00:00:00Z" }], entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Fictional Registrar"]]] }] }, now);
    assert.equal(r?.age_days, 10);
    assert.equal(r?.registrar, "Fictional Registrar");
    assert.equal(parseRdap("x.com", { nothing: true }), null);
  });
  await t("offline brand check flags an imitation but not the genuine domain", () => {
    const fake = offlineBrandJudgement("sbi-kyc.example-scam.test", "SBI Net Banking", "State Bank of India: your account will be blocked, enter your OTP to verify KYC");
    assert.equal(fake.impersonates, "SBI");
    assert.equal(fake.verdict, "phishing");
    const real = offlineBrandJudgement("www.sbi.co.in", "SBI Net Banking", "State Bank of India: login");
    assert.equal(real.impersonates, null);
  });
  await t("input normalisation adds https and keeps odd schemes for the guard to refuse", () => {
    assert.equal(normalizeInput("example.com/x"), "https://example.com/x");
    assert.equal(normalizeInput("file:///etc/passwd"), "file:///etc/passwd");
    assert.equal(normalizeInput("two words"), null);
    assert.equal(normalizeInput("x".repeat(3000)), null);
  });
  await t("the three cached demo reports are labelled demo and give high, high and low risk", () => {
    const [a, b, c] = DEMO_EXAMPLES.map((e) => demoReportFor(e.url)!);
    assert.ok(a.demo && b.demo && c.demo);
    assert.equal(a.risk.level, "high");
    assert.equal(b.risk.level, "high");
    assert.equal(c.risk.level, "low");
    assert.equal(a.chain.length, 3);
    assert.equal(a.rdap.age_days, 3);
    assert.ok(a.reasons.some((r) => r.source === "brand"));
    assert.ok(b.tls.status === "none");
    for (const r of [a, b, c]) for (const x of r.reasons) assert.ok(x.en && x.hi, "reasons have EN and HI");
  });
  await t("a link to a private address is refused without any network request and reported", async () => {
    for (const u of ["http://127.0.0.1/", "http://0x7f.0.0.1/admin", "http://169.254.169.254/latest/meta-data/", "http://[::1]/"]) {
      const r = await inspectUrl(u);
      assert.equal(r.stopped?.code, "private_ip", u);
      assert.equal(r.page, null);
      assert.ok(r.chain[0].blocked);
    }
  });
  console.log(`xray: ${n} tests passed`);
}
main();
