/* Run with: npm run test. Verifies quote verification, PII guard, data files and every sample's pipeline output. */
import assert from "node:assert/strict";
import { SAMPLES } from "../data/samples";
import { factBase, playbook } from "../lib/data";
import { runPipeline } from "../lib/pipeline";
import { extractSuspects, maskPii } from "../lib/pii";
import { createDemoProvider } from "../lib/providers/demo";
import { isVerbatim, verifyQuotes } from "../lib/quotes";
import type { Provider } from "../lib/providers/types";
import { SIM_CHUNKS, matchSimChunks, simTranscript } from "../data/simcall";
import { analyzeGuardChunk } from "../lib/guard-service";
import { completedMembers } from "../lib/stream-json";
import { validateUpload } from "../lib/upload";
import { POST as analyzePost } from "../app/api/analyze/route";
import { POST as guardPost } from "../app/api/guard/route";
import { MAX_UPLOAD_BYTES } from "../lib/types";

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
    const t = "Send to safe account 50100234567890 or rbi.safe@fakebank, call +91 00000 12345, visit https://x-verify.example.in/a";
    assert.equal(maskPii(t).text, t);
    const s = extractSuspects(t);
    assert.deepEqual(s.phones, ["+91 00000 12345"]);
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
      analyze: async (t, on) => {
        const full = await base.analyze(t, on);
        return { ...full, evidence: [...full.evidence, { kind: "flag", quote: "This sentence was never said on the call", fact_id: null, why_en: "x", why_hi: "x" }] };
      },
    };
    const r = await runPipeline({ kind: "text", text: s.intake.transcript }, lying, () => {}, s.id);
    assert.equal(r.quotes_dropped, 1);
    assert.ok(!r.evidence.some((e) => e.quote.includes("never said")));
  });

  await ok("live path makes ONE model call and reveals the trace steps in order", async () => {
    const s = SAMPLES[0];
    const base = createDemoProvider(s, 0);
    let analyzeCalls = 0;
    const counting: Provider = { ...base, analyze: async (t, on) => { analyzeCalls++; return base.analyze(t, on); } };
    const order: string[] = [];
    await runPipeline({ kind: "text", text: s.intake.transcript }, counting, (e) => e.type === "step" && order.push(`${e.agent}:${e.status}`), s.id);
    assert.equal(analyzeCalls, 1);
    assert.deepEqual(order.filter((o) => o.endsWith(":done")), ["intake:done", "pattern:done", "verifier:done", "scorer:done", "action:done", "pii:done"]);
    assert.ok(order.indexOf("verifier:start") > order.indexOf("pattern:done"));
  });

  await ok("a provider that returns everything at once still reveals every step once", async () => {
    const s = SAMPLES[1];
    const base = createDemoProvider(s, 0);
    const burst: Provider = { ...base, analyze: async (t, on) => { const f = await base.analyze(t, () => {}); void on; return f; } };
    const done: string[] = [];
    await runPipeline({ kind: "text", text: s.intake.transcript }, burst, (e) => e.type === "step" && e.status === "done" && done.push(e.agent), s.id);
    assert.deepEqual(done, ["intake", "pattern", "verifier", "scorer", "action", "pii"]);
  });

  await ok("streamed JSON: members are reported only once complete", () => {
    const text = '{"pattern_ids":["a","b"],"claims":[{"quote":"x, y","fact_id":"f"}],"score":97,"confidence":0.9,"summary_en":"Hi \\"there\\"","evidence":[{"quote":"abc"';
    const m = completedMembers(text);
    assert.deepEqual(m.pattern_ids, ["a", "b"]);
    assert.equal((m.claims as unknown[]).length, 1);
    assert.equal(m.score, 97);
    assert.ok(!("evidence" in m));
    assert.ok(!("confidence" in completedMembers('{"score":97,"confidence":0.')));
  });

  await ok("sample suspect numbers are unmasked, fictional and non-dialable (+91 0xxxx)", async () => {
    for (const s of SAMPLES.filter((x) => x.id !== "genuine-bank")) {
      const r = await runPipeline({ kind: "text", text: s.intake.transcript }, createDemoProvider(s, 0), () => {}, s.id);
      assert.ok(r.suspects.phones.length >= 1, `${s.id} has a suspect phone`);
      for (const ph of r.suspects.phones) {
        assert.match(ph, /^\+91 0\d{4} \d{5}$/, ph);
        assert.ok(!/[6-9]\d{9}/.test(ph.replace(/\D/g, "").slice(2)), "no dialable mobile prefix");
      }
      assert.ok(r.transcript.includes(r.suspects.phones[0]), "number is unmasked in transcript");
    }
  });

  await ok("guard simulation: chunk progression rises, crosses SCAM, flags quote the transcript", async () => {
    let prev = -1;
    let firstScam = 0;
    for (let n = 1; n <= SIM_CHUNKS.length; n++) {
      assert.equal(matchSimChunks(simTranscript(n)), n);
      const r = await analyzeGuardChunk({ transcript: simTranscript(n) });
      assert.ok(r.simulated && r.mode === "demo");
      assert.ok(r.score >= prev, `monotonic at chunk ${n}`);
      prev = r.score;
      for (const f of r.flags) assert.ok(r.transcript.includes(f.quote), `flag quote in transcript: ${f.quote}`);
      if (r.verdict === "SCAM" && !firstScam) firstScam = n;
    }
    assert.ok(firstScam >= 4 && firstScam < SIM_CHUNKS.length, "alarm fires mid-call, not at the first chunk");
    assert.ok(prev >= 90);
  });

  await ok("guard route: JSON chunk works, empty input and wrong type are 4xx", async () => {
    const good = await guardPost(new Request("http://x/api/guard", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transcript: simTranscript(3) }) }));
    assert.equal(good.status, 200);
    assert.equal(((await good.json()) as { flags: unknown[] }).flags.length >= 3, true);
    assert.equal((await guardPost(new Request("http://x/api/guard", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }))).status, 400);
    assert.equal((await guardPost(new Request("http://x/api/guard", { method: "POST", headers: { "content-type": "text/plain" }, body: "hi" }))).status, 415);
  });

  await ok("upload validation: size, type and disguised files are rejected (4xx, readable message)", () => {
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    assert.ok(validateUpload({ name: "a.wav", type: "audio/wav", size: 1000 }, wav).ok);
    assert.equal(validateUpload({ name: "a.wav", type: "audio/wav", size: MAX_UPLOAD_BYTES + 1 }, wav).status, 413);
    assert.equal(validateUpload({ name: "a.exe", type: "application/x-msdownload", size: 10 }, new Uint8Array([0x4d, 0x5a, 0, 0])).status, 415);
    const text = new TextEncoder().encode("this is just a plain text file pretending to be audio");
    assert.equal(validateUpload({ name: "a.mp3", type: "audio/mpeg", size: text.length }, text).status, 415);
    assert.equal(validateUpload({ name: "a.mp3", type: "text/plain", size: 500 }, wav).status, 415);
    assert.equal(validateUpload({ name: "a.mp3", type: "", size: 0 }, new Uint8Array()).status, 400);
    assert.ok(validateUpload({ name: "rec.webm", type: "audio/webm;codecs=opus", size: 500 }, new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2])).ok);
  });

  await ok("analyze route enforces upload limits itself: 16 MB and disguised files give 4xx JSON", async () => {
    const send = async (name: string, type: string, bytes: Uint8Array | string) => {
      const form = new FormData();
      form.append("file", new File([bytes as BlobPart], name, { type }));
      const res = await analyzePost(new Request("http://x/api/analyze", { method: "POST", body: form }));
      return { status: res.status, ct: res.headers.get("content-type") ?? "", body: (await res.json()) as { message: string } };
    };
    const big = await send("big.mp3", "audio/mpeg", new Uint8Array(16 * 1024 * 1024).fill(0x55));
    assert.equal(big.status, 413);
    assert.match(big.ct, /application\/json/);
    assert.match(big.body.message, /15 MB/);
    const exe = await send("tool.exe", "application/x-msdownload", new Uint8Array([0x4d, 0x5a, 0x90, 0]));
    assert.equal(exe.status, 415);
    const disguised = await send("call.mp3", "audio/mpeg", "plain text pretending to be a call recording");
    assert.equal(disguised.status, 415);
    assert.ok(disguised.body.message.length > 10);
    const wrongType = await analyzePost(new Request("http://x/api/analyze", { method: "POST", headers: { "content-type": "text/plain" }, body: "x" }));
    assert.equal(wrongType.status, 415);
  });

  console.log(`\n${passed} checks passed`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
