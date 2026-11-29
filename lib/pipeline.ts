import { getFact, getPattern, playbook } from "./data";
import { extractSuspects, maskPii } from "./pii";
import { verifyQuotes } from "./quotes";
import type { Provider } from "./providers/types";
import type {
  ActionItem,
  AgentId,
  AnalysisResult,
  ComplaintDraft,
  Evidence,
  PipelineInput,
  Verdict,
} from "./types";

export type Emit = (e: import("./types").StreamEvent) => void;

export const verdictFromScore = (score: number): Verdict => (score >= 70 ? "SCAM" : score >= 30 ? "SUSPICIOUS" : "LIKELY SAFE");

const clamp = (n: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(Number(n)) ? Number(n) : lo));

async function step<T>(agent: AgentId, emit: Emit, run: () => Promise<T>, summarise: (out: T) => string): Promise<T> {
  emit({ type: "step", agent, status: "start" });
  const t0 = Date.now();
  const out = await run();
  emit({ type: "step", agent, status: "done", ms: Date.now() - t0, summary: summarise(out) });
  return out;
}

export async function runPipeline(
  input: PipelineInput,
  provider: Provider,
  emit: Emit,
  sampleId: string | null,
): Promise<AnalysisResult> {
  emit({ type: "start", mode: provider.mode });

  // 1. Intake
  const intake = await step("intake", emit, () => provider.intake(input), (o) => `${o.language} transcript, ${o.transcript.split("\n").length} lines, ${o.transcript.length} characters`);
  const raw = intake.transcript;
  if (raw.trim().length < 10) throw new Error("The input did not contain enough readable text to analyse.");

  // 2. Pattern
  const pattern = await step("pattern", emit, () => provider.pattern(raw), (o) => (o.pattern_ids.length ? `Matched ${o.pattern_ids.length} playbook pattern${o.pattern_ids.length > 1 ? "s" : ""}` : "No playbook pattern matched"));
  const patternIds = (pattern.pattern_ids ?? []).filter((id) => getPattern(id));

  // 3. Claim-Verifier (quotes must be verbatim; fact ids must exist)
  const verify = await step("verifier", emit, () => provider.verify(raw, patternIds), (o) => `${o.claims.length} authority claim${o.claims.length === 1 ? "" : "s"} checked against the fact base`);
  const claimCheck = verifyQuotes(verify.claims ?? [], raw);
  const claims = claimCheck.kept.filter((c) => getFact(c.fact_id));

  // 4. Risk Scorer + verbatim evidence verification
  let quotesDropped = claimCheck.dropped.length;
  const scored = await step(
    "scorer",
    emit,
    () => provider.score(raw, { patternIds, claims }),
    (o) => `Risk ${Math.round(clamp(o.score, 0, 100))}/100, ${o.evidence.length} evidence quote${o.evidence.length === 1 ? "" : "s"} to verify`,
  );
  const evCheck = verifyQuotes<Evidence>(scored.evidence ?? [], raw);
  quotesDropped += evCheck.dropped.length;
  let score = Math.round(clamp(scored.score, 0, 100));
  // A scam verdict must be backed by at least one verified red-flag quote.
  if (score >= 70 && !evCheck.kept.some((e) => e.kind === "flag")) score = 55;
  const verdict = verdictFromScore(score);
  const evidence = evCheck.kept.map((e) => ({ ...e, fact_id: getFact(e.fact_id)?.id ?? null }));

  // 5. Action
  const act = await step("action", emit, () => provider.act(raw, { patternIds, claims, verdict, score }), (o) => `${o.actions.length} actions ordered by urgency${o.complaint ? ", complaint drafted (EN + HI)" : ""}`);

  // 6. PII Guard (suspects come from the raw transcript; victim identifiers are masked everywhere)
  const guarded = await step("pii", emit, async () => {
    await provider.pace?.();
    return buildGuarded(raw, act, scored.summary_en, scored.summary_hi, evidence, claims);
  }, (g) => (g.piiCount ? `Masked ${g.piiCount} victim identifier${g.piiCount > 1 ? "s" : ""}; kept suspect numbers, UPI IDs and links` : "No victim identifiers found; suspect identifiers kept"));

  const facts = [...new Map([...guarded.evidence.map((e) => e.fact_id), ...claims.map((c) => c.fact_id)].filter(Boolean).map((id) => [id as string, getFact(id)!])).values()];

  return {
    mode: provider.mode,
    sample_id: sampleId,
    language: intake.language,
    transcript: guarded.transcript,
    verdict,
    score,
    confidence: clamp(scored.confidence, 0, 1),
    summary_en: guarded.summary_en,
    summary_hi: guarded.summary_hi,
    patterns: patternIds.map((id) => {
      const p = getPattern(id)!;
      return { id, name_en: p.name_en, name_hi: p.name_hi };
    }),
    evidence: guarded.evidence,
    quotes_verified: guarded.evidence.length,
    quotes_dropped: quotesDropped + guarded.droppedAfterMask,
    claims: guarded.claims.map((c) => ({ quote: c.quote, fact: getFact(c.fact_id)! })),
    facts,
    actions: guarded.actions,
    complaint: guarded.complaint,
    suspects: guarded.suspects,
    pii_masked: guarded.piiCount,
    playbook_version: `${playbook.version} (${playbook.updated})`,
  };
}

function buildGuarded(
  raw: string,
  act: { actions: ActionItem[]; complaint: { en: ComplaintDraft; hi: ComplaintDraft } | null },
  summaryEn: string,
  summaryHi: string,
  evidence: Evidence[],
  claims: { quote: string; fact_id: string }[],
) {
  const suspects = extractSuspects(raw);
  const masked = maskPii(raw);
  const piiCount = masked.count;
  const m = (s: string) => maskPii(s).text;

  // Masked quotes must still be verbatim substrings of the masked transcript.
  const maskedEvidence = evidence.map((e) => ({ ...e, quote: m(e.quote), why_en: m(e.why_en), why_hi: m(e.why_hi) }));
  const recheck = verifyQuotes(maskedEvidence, masked.text);
  const maskedClaims = verifyQuotes(claims.map((c) => ({ ...c, quote: m(c.quote) })), masked.text).kept;

  const maskDraft = (d: ComplaintDraft): ComplaintDraft => ({
    incident_datetime: m(d.incident_datetime),
    mode_of_contact: m(d.mode_of_contact),
    amount_lost: m(d.amount_lost),
    narrative: m(d.narrative),
  });
  const complaint = act.complaint ? { en: maskDraft(act.complaint.en), hi: maskDraft(act.complaint.hi) } : null;
  const actions = act.actions.map((a) => ({
    title_en: m(a.title_en),
    title_hi: m(a.title_hi),
    detail_en: m(a.detail_en),
    detail_hi: m(a.detail_hi),
  }));
  return {
    transcript: masked.text,
    summary_en: m(summaryEn),
    summary_hi: m(summaryHi),
    evidence: recheck.kept,
    droppedAfterMask: recheck.dropped.length,
    claims: maskedClaims,
    actions,
    complaint,
    suspects,
    piiCount,
  };
}
