/* Run with: npm run test. Verifies quote verification, PII guard, data files and every sample's pipeline output. */
import assert from "node:assert/strict";
import { SAMPLES } from "../data/samples";
import { factBase, playbook } from "../lib/data";
import { runPipeline } from "../lib/pipeline";
import { extractSuspects, maskPii } from "../lib/pii";
import { createDemoProvider } from "../lib/providers/demo";
import { isVerbatim, verifyQuotes } from "../lib/quotes";
import type { Provider } from "../lib/providers/types";

let passed = 0;
const ok = (name: string, fn: () => void | Promise<void>) =>
  Promise.resolve(fn()).then(() => {
    passed++;
    console.log(`  ok  ${name}`);
  });

async function main() {
  const transcript = "[00:01] Caller: You are under digital arrest. Transfer money now.";

  await ok("verbatim quote is kept", () => assert.ok(isVerbatim("under digital arrest", transcript)));
  await ok("fabricated quote is dropped", () => {
    const { kept, dropped } = verifyQuotes(
      [{ quote: "under digital arrest" }, { quote: "I will personally deliver the money to the RBI" }],
      transcript,
    );
    assert.equal(kept.length, 1);
    assert.equal(dropped.length, 1);
    assert.equal(dropped[0].quote, "I will personally deliver the money to the RBI");
  });
  await ok("paraphrased / re-cased quote is dropped", () => assert.equal(verifyQuotes([{ quote: "you are UNDER DIGITAL ARREST" }], transcript).kept.length, 0));

  await ok("PII guard masks Aadhaar, PAN, card, victim account", () => {
    const r = maskPii("Aadhaar 4000 1111 2222, PAN ABCDE1234F, card 4000 1111 2222 3333, my savings account 50100234567890.");
    assert.equal(r.count, 4);
    assert.ok(!/\d{4} \d{4}/.test(r.text) && !r.text.includes("ABCDE1234F") && !r.text.includes("50100234567890"));
  });
  await ok("PII guard keeps suspect identifiers", () => {
    const t = "Send to safe account 50100234567890 or rbi.safe@fakebank, call 98XXXXXX00, visit https://x-verify.example.in/a";
    assert.equal(maskPii(t).text, t);
    const s = extractSuspects(t);
    assert.deepEqual(s.phones, ["98XXXXXX00"]);
    assert.deepEqual(s.upi_ids, ["rbi.safe@fakebank"]);
    assert.deepEqual(s.urls, ["https://x-verify.example.in/a"]);
  });

  await ok("data files meet requirements", () => {
    assert.ok(playbook.patterns.length >= 12 && playbook.version && playbook.updated);
    for (const p of playbook.patterns) for (const k of ["id", "name_en", "name_hi", "markers", "ask", "severity"] as const) assert.ok(p[k] !== undefined, `${p.id}.${k}`);
    assert.ok(factBase.facts.length >= 6);
    for (const f of factBase.facts) assert.match(f.source_url, /^https:\/\//);
  });

  for (const s of SAMPLES) {
    await ok(`sample ${s.id}: pipeline output`, async () => {
      const events: string[] = [];
      const r = await runPipeline({ kind: "text", text: s.intake.transcript }, createDemoProvider(s, 0), (e) => e.type === "step" && e.status === "done" && events.push(e.agent), s.id);
      assert.deepEqual(events, ["intake", "pattern", "verifier", "scorer", "action", "pii"]);
      assert.equal(r.quotes_dropped, 0, "cached quotes must all verify");
      assert.equal(r.quotes_verified, s.score.evidence.length);
      for (const e of r.evidence) assert.ok(r.transcript.includes(e.quote), `quote in transcript: ${e.quote}`);
      assert.ok(!/4000 1111 2222|50100234567890/.test(JSON.stringify(r)), "victim ids masked");
      if (s.id === "genuine-bank") {
        assert.equal(r.verdict, "LIKELY SAFE");
        assert.ok(r.score < 30);
      } else {
        assert.equal(r.verdict, "SCAM");
        assert.ok(r.score >= 60);
        assert.ok(r.suspects.phones.length && r.suspects.upi_ids.length + r.suspects.urls.length > 0);
        assert.ok(r.facts.length >= 1 && r.complaint);
      }
    });
  }

  await ok("fabricated quote from a provider is dropped by the pipeline", async () => {
    const s = SAMPLES[0];
    const base = createDemoProvider(s, 0);
    const lying: Provider = {
      ...base,
      score: async () => ({
        ...s.score,
        evidence: [...s.score.evidence, { kind: "flag", quote: "This sentence was never said on the call", fact_id: null, why_en: "x", why_hi: "x" }],
      }),
    };
    const r = await runPipeline({ kind: "text", text: s.intake.transcript }, lying, () => {}, s.id);
    assert.equal(r.quotes_dropped, 1);
    assert.ok(!r.evidence.some((e) => e.quote.includes("never said")));
  });

  console.log(`\n${passed} checks passed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
