/**
 * npm run eval            offline rules baseline (deterministic, no key)  -> data/eval-results.json
 * npm run eval -- --live  real Gemini pipeline (needs GEMINI_API_KEY, reads .env.local if present)
 * Metrics are computed from per-case outcomes; nothing is hardcoded.
 */
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { EVAL_CASES } from "../data/eval-cases";
import { classifyOffline } from "../lib/offline-classifier";

const live = process.argv.includes("--live");
const OUT = resolve(process.cwd(), process.env.EVAL_OUT || "data/eval-results.json");

interface CaseOutcome {
  id: string;
  title: string;
  label: "scam" | "benign";
  category?: "adversarial";
  expected_type: string;
  basis: string;
  verdict: string | null;
  score: number | null;
  predicted_pattern: string | null;
  flagged: boolean | null;
  correct: boolean | null;
  pattern_correct: boolean | null;
  evidence: string[];
  ms: number;
  error?: string;
}

async function runOne(c: (typeof EVAL_CASES)[number]): Promise<CaseOutcome> {
  const t0 = Date.now();
  const base = { id: c.id, title: c.title, label: c.label, ...(c.category ? { category: c.category } : {}), expected_type: c.type, basis: c.basis };
  try {
    let verdict: string, score: number, pattern: string | null, evidence: string[];
    if (live) {
      const { runPipeline } = await import("../lib/pipeline");
      const { createGeminiProvider } = await import("../lib/providers/gemini");
      const r = await runPipeline({ kind: "text", text: c.text }, createGeminiProvider(), () => {}, null);
      verdict = r.verdict;
      score = r.score;
      pattern = r.patterns[0]?.id ?? null;
      evidence = r.evidence.slice(0, 3).map((e) => e.quote);
    } else {
      const r = classifyOffline(c.text);
      ({ verdict, score, pattern } = r);
      evidence = r.quotes.slice(0, 3);
    }
    const flagged = verdict !== "LIKELY SAFE";
    return {
      ...base,
      verdict,
      score,
      predicted_pattern: pattern,
      flagged,
      correct: flagged === (c.label === "scam"),
      pattern_correct: c.label === "scam" ? pattern === c.type : null,
      evidence,
      ms: Date.now() - t0,
    };
  } catch (e) {
    return { ...base, verdict: null, score: null, predicted_pattern: null, flagged: null, correct: null, pattern_correct: null, evidence: [], ms: Date.now() - t0, error: (e as Error).message.slice(0, 160) };
  }
}

async function main() {
  if (live) {
    if (existsSync(".env.local")) process.loadEnvFile(".env.local");
    if (!(process.env.GEMINI_API_KEY ?? "").trim()) {
      console.error("--live needs GEMINI_API_KEY (env or .env.local).");
      process.exit(1);
    }
  }
  const cases: CaseOutcome[] = [];
  for (const c of EVAL_CASES) {
    const o = await runOne(c);
    cases.push(o);
    console.log(`${o.correct === null ? "ERR " : o.correct ? "ok  " : "MISS"} ${c.id.padEnd(20)} ${o.verdict ?? o.error} ${o.score ?? ""}`);
  }
  // Headline metrics cover the standard cases; adversarial cases are reported as a separate group below.
  const scored = cases.filter((c) => c.flagged !== null && !c.category);
  const advScored = cases.filter((c) => c.flagged !== null && c.category === "adversarial");
  const tp = scored.filter((c) => c.label === "scam" && c.flagged).length;
  const fn = scored.filter((c) => c.label === "scam" && !c.flagged).length;
  const fp = scored.filter((c) => c.label === "benign" && c.flagged).length;
  const tn = scored.filter((c) => c.label === "benign" && !c.flagged).length;
  const div = (a: number, b: number) => (b === 0 ? null : Math.round((a / b) * 1000) / 1000);
  const scamCases = scored.filter((c) => c.label === "scam");

  const results = {
    mode: live ? "live" : "offline",
    mode_label: live ? "Live Gemini pipeline" : "Offline rules baseline (no model, deterministic)",
    generated_at: new Date().toISOString(),
    cases_total: EVAL_CASES.length,
    cases_scored: scored.length + advScored.length,
    cases_errored: cases.length - scored.length - advScored.length,
    positive_definition: "A case counts as flagged when the verdict is SCAM or SUSPICIOUS (score 30 or more).",
    metrics: {
      accuracy: div(tp + tn, scored.length),
      precision: div(tp, tp + fp),
      recall: div(tp, tp + fn),
      false_positive_rate: div(fp, fp + tn),
      pattern_accuracy: div(scamCases.filter((c) => c.pattern_correct).length, scamCases.length),
    },
    confusion: { tp, fn, fp, tn },
    adversarial: {
      total: cases.filter((c) => c.category === "adversarial").length,
      scored: advScored.length,
      correct: advScored.filter((c) => c.correct).length,
      accuracy: div(advScored.filter((c) => c.correct).length, advScored.length),
      scams_caught: advScored.filter((c) => c.label === "scam" && c.flagged).length,
      scams_total: advScored.filter((c) => c.label === "scam").length,
      false_alarms: advScored.filter((c) => c.label === "benign" && c.flagged).length,
    },
    cases,
  };
  writeFileSync(OUT, JSON.stringify(results, null, 2) + "\n");
  console.log(`\nmode=${results.mode} scored=${scored.length + advScored.length}/${cases.length} (adversarial: ${advScored.length})`, results.metrics, results.confusion);
  console.log(`wrote ${OUT}`);
}

main();
