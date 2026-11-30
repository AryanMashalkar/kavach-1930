import type { AnalysisResult } from "./types";
import type { TriageResult } from "./triage";

export type ApiEngine = "gemini-live" | "cached-sample" | "offline-rules";

/** Public response contract of POST /api/v1/analyze. */
export function fromAnalysis(r: AnalysisResult, requestId: string) {
  const engine: ApiEngine = r.mode === "live" ? "gemini-live" : "cached-sample";
  return {
    request_id: requestId,
    demo: r.mode === "demo",
    engine,
    verdict: r.verdict,
    score: r.score,
    confidence: r.confidence,
    language: r.language,
    output_lang: r.output_lang ?? "en",
    summary_en: r.summary_en,
    summary_hi: r.summary_hi,
    local: r.local ?? null,
    patterns: r.patterns,
    evidence: r.evidence.map((e) => ({ quote: e.quote, kind: e.kind, why_en: e.why_en, why_hi: e.why_hi, fact_id: e.fact_id })),
    quotes_verified: r.quotes_verified,
    quotes_dropped: r.quotes_dropped,
    facts: r.facts.map((f) => ({ id: f.id, fact_en: f.fact_en, fact_hi: f.fact_hi, source_name: f.source_name, source_url: f.source_url })),
    actions: r.actions,
    suspects: r.suspects,
    playbook_version: r.playbook_version,
  };
}

export function fromTriage(t: TriageResult, requestId: string, playbookVersion: string) {
  return {
    request_id: requestId,
    demo: true,
    engine: "offline-rules" as ApiEngine,
    verdict: t.verdict,
    score: t.score,
    confidence: t.confidence,
    language: "Auto",
    output_lang: "en",
    summary_en: t.summary_en,
    summary_hi: t.summary_hi,
    local: null,
    patterns: t.pattern_id ? [{ id: t.pattern_id, name_en: t.pattern_name_en, name_hi: t.pattern_name_hi }] : [],
    evidence: t.evidence.map((e) => ({ quote: e.quote, kind: e.kind, why_en: e.why_en, why_hi: e.why_hi, fact_id: e.fact_id })),
    quotes_verified: t.evidence.length,
    quotes_dropped: 0,
    facts: [],
    actions: t.actions,
    suspects: t.suspects,
    playbook_version: playbookVersion,
  };
}
