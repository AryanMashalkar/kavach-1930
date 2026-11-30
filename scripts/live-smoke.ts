/* Live smoke test: npm run smoke  (needs GEMINI_API_KEY; loads .env.local). Never prints the key. */
import { SAMPLES } from "../data/samples";
import { modelChain } from "../lib/config";
import { runPipeline } from "../lib/pipeline";
import { createGeminiProvider } from "../lib/providers/gemini";
import { analyzeChunkLive } from "../lib/providers/gemini-guard";
import { simTranscript } from "../data/simcall";

/** npm run smoke -- --timing : 3 live text checks, prints each latency plus median and max. */
async function timing() {
  const ids = SAMPLES.filter((s) => s.intake.transcript).slice(0, 3).map((s) => s.id);
  const ms: number[] = [];
  for (const id of ids) {
    const sample = SAMPLES.find((s) => s.id === id)!;
    const t0 = Date.now();
    const r = await runPipeline({ kind: "text", text: sample.intake.transcript }, createGeminiProvider(), () => {}, null);
    const dt = Date.now() - t0;
    ms.push(dt);
    console.log(`${id}: mode=${r.mode} verdict=${r.verdict} score=${r.score} ${dt}ms`);
  }
  const sorted = [...ms].sort((a, b) => a - b);
  console.log(`timing: n=${ms.length} median=${sorted[Math.floor(sorted.length / 2)]}ms max=${sorted[sorted.length - 1]}ms`);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  console.log("model chain:", modelChain().join(" > "));
  if (process.argv.includes("--timing")) return timing();
  const sample = SAMPLES.find((s) => s.id === ((process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "upi-qr")))!;
  const runs = process.argv.includes("--twice") ? 2 : 1;
  for (let i = 0; i < runs; i++) {
    console.log(`--- run ${i + 1} ---`);
    const t0 = Date.now();
    const r = await runPipeline(
      { kind: "text", text: sample.intake.transcript },
      createGeminiProvider(),
      (e) => e.type === "step" && e.status === "done" && console.log(` ${e.agent} ${e.ms}ms: ${e.summary}`),
      null,
    );
    console.log(`mode=${r.mode} verdict=${r.verdict} score=${r.score} quotes=${r.quotes_verified} dropped=${r.quotes_dropped} patterns=${r.patterns.map((p) => p.id).join(",")} total=${Date.now() - t0}ms`);
    console.log("summary_hi:", r.summary_hi.slice(0, 80));
  }
  if (process.argv.includes("--guard")) {
    const g0 = Date.now();
    const g = await analyzeChunkLive(simTranscript(3));
    console.log(`guard chunk: model=${g.model} score=${g.out.score} flags=${g.out.flags.length} total=${Date.now() - g0}ms`);
  }
}
main().catch((e) => {
  console.error("SMOKE FAILED:", String(e.message).slice(0, 300));
  process.exit(1);
});
