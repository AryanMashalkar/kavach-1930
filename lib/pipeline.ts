import { getFact, getPattern, playbook } from "./data";
import { INJECTION_FLAG, boostForInjection, scanForInjection } from "./injection";
import { isLocalOutLang } from "./types";
import { extractSuspects, maskPii } from "./pii";
import { verifyQuotes } from "./quotes";
import type { Provider } from "./providers/types";
import type {
  ActionItem,
  AgentId,
  AnalysisResult,
  ComplaintDraft,
  Evidence,
  FullOut,
  PipelineInput,
  SectionId,
  Verdict,
} from "./types";

export type Emit = (e: import("./types").StreamEvent) => void;

export const verdictFromScore = (score: number): Verdict => (score >= 70 ? "SCAM" : score >= 30 ? "SUSPICIOUS" : "LIKELY SAFE");

const clamp = (n: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(Number(n)) ? Number(n) : lo));

async function runSections(raw: string, provider: Provider, emit: Emit): Promise<FullOut> {
  const order: SectionId[] = ["pattern", "verifier", "scorer", "action"];
  const summaries: Record<SectionId, (p: Partial<FullOut>) => string> = {
    pattern: (p) => {
      const n = (p.pattern_ids ?? []).length;
      return n ? `Matched ${n} playbook pattern${n > 1 ? "s" : ""}` : "No playbook pattern matched";
    },
    verifier: (p) => `${(p.claims ?? []).length} authority claim${(p.claims ?? []).length === 1 ? "" : "s"} checked against the fact base`,
    scorer: (p) => `Risk ${Math.round(clamp(p.score, 0, 100))}/100, ${(p.evidence ?? []).length} evidence quote${(p.evidence ?? []).length === 1 ? "" : "s"} to verify`,
    action: (p) => `${(p.actions ?? []).length} actions ordered by urgency${p.complaint ? ", complaint drafted (EN + HI)" : ""}`,
  };
  const done = new Set<SectionId>();
  let mark = Date.now();
  const reveal = (section: SectionId, partial: Partial<FullOut>) => {
    if (done.has(section)) return;
    done.add(section);
    const now = Date.now();
    emit({ type: "step", agent: AGENT_OF[section], status: "done", ms: now - mark, summary: summaries[section](partial) });
    mark = now;
    const next = order[order.indexOf(section) + 1];
    if (next) emit({ type: "step", agent: AGENT_OF[next], status: "start" });
  };
  emit({ type: "step", agent: AGENT_OF.pattern, status: "start" });
  const full = await provider.analyze(raw, reveal);
  // A provider that returns everything at once still reveals the steps in order.
  for (const section of order) reveal(section, full);
  return full;
}

const AGENT_OF: Record<SectionId, AgentId> = { pattern: "pattern", verifier: "verifier", scorer: "scorer", action: "action" };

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
  // Untrusted text: normalise (invisible characters, look-alike letters) and scan for attempts to steer the AI.
  const scan = scanForInjection(intake.transcript);
  const raw = scan.normalized;
  if (raw.trim().length < 10) throw new Error("The input did not contain enough readable text to analyse.");

  // 2-5. ONE structured model call returns pattern, claims, score, evidence, actions and complaint.
  // The four trace steps are revealed as each section is parsed from the result (real per-section timing).
  const sections = await runSections(raw, provider, emit);

  const patternIds = (sections.pattern_ids ?? []).filter((id) => getPattern(id));

  // Claim-Verifier: quotes must be verbatim; fact ids must exist.
  const claimCheck = verifyQuotes(sections.claims ?? [], raw);
  const claims = claimCheck.kept.filter((c) => getFact(c.fact_id));

  // Risk Scorer: verbatim evidence verification and verdict derived from the score.
  let quotesDropped = claimCheck.dropped.length;
  const evCheck = verifyQuotes<Evidence>(sections.evidence ?? [], raw);
  quotesDropped += evCheck.dropped.length;
  if (scan.detected) {
    const sig = scan.signals.find((x) => raw.includes(x.quote)) ?? null;
    if (sig) evCheck.kept.push({ quote: sig.quote, kind: "flag", why_en: `${INJECTION_FLAG.label_en}: ${sig.label_en}. ${INJECTION_FLAG.why_en}`, why_hi: `${INJECTION_FLAG.label_hi}: ${sig.label_hi}। ${INJECTION_FLAG.why_hi}`, fact_id: null });
  }
  let score = Math.round(clamp(sections.score, 0, 100));
  if (scan.detected) score = boostForInjection(score);
  // A scam verdict must be backed by at least one verified red-flag quote.
  if (score >= 70 && !evCheck.kept.some((e) => e.kind === "flag")) score = 55;
  const verdict = verdictFromScore(score);
  const evidence = evCheck.kept.map((e) => ({ ...e, fact_id: getFact(e.fact_id)?.id ?? null }));

  // Action: a LIKELY SAFE verdict never carries a complaint.
  const act = {
    actions: sections.actions ?? [],
    complaint: verdict === "LIKELY SAFE" ? null : (sections.complaint ?? null),
  };
  const scored = { summary_en: sections.summary_en ?? "", summary_hi: sections.summary_hi ?? "", confidence: sections.confidence };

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
    output_lang: input.outLang ?? "en",
    local: localOutput(input.outLang, sections),
    ...(scan.detected ? { injection: { detected: true, signals: scan.signals.map((x) => ({ label_en: x.label_en, label_hi: x.label_hi, quote: x.quote })) } } : {}),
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

/** Live-mode explanation in a non-EN/HI language, PII-masked. Absent in demo mode or when the model omitted it. */
function localOutput(outLang: string | undefined, s: FullOut): AnalysisResult["local"] {
  if (!isLocalOutLang(outLang) || !s.summary_local) return undefined;
  const m = (x: string) => maskPii(x ?? "").text;
  return {
    lang: outLang!,
    summary: m(s.summary_local),
    actions: (s.actions_local ?? []).filter((a) => a && a.title).map((a) => ({ title: m(a.title), detail: m(a.detail) })),
  };
}
