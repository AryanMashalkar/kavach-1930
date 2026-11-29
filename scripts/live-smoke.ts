/* Live smoke test: npm run smoke  (needs GEMINI_API_KEY; loads .env.local). Never prints the key. */
import { SAMPLES } from "../data/samples";
import { modelChain } from "../lib/config";
import { runPipeline } from "../lib/pipeline";
import { createGeminiProvider } from "../lib/providers/gemini";

async function main() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  console.log("model chain:", modelChain().join(" > "));
  const sample = SAMPLES.find((s) => s.id === (process.argv[2] ?? "upi-qr"))!;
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
main().catch((e) => {
  console.error("SMOKE FAILED:", String(e.message).slice(0, 300));
  process.exit(1);
});
