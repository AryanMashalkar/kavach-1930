export type AgentId = "intake" | "pattern" | "verifier" | "scorer" | "action" | "pii";

export const AGENTS: { id: AgentId; name: string; blurb: string }[] = [
  { id: "intake", name: "Intake", blurb: "Normalises audio, image or text into a transcript" },
  { id: "pattern", name: "Pattern", blurb: "Matches the scam playbook" },
  { id: "verifier", name: "Claim-Verifier", blurb: "Checks authority claims against the fact base" },
  { id: "scorer", name: "Risk Scorer", blurb: "Scores risk and verifies evidence quotes" },
  { id: "action", name: "Action", blurb: "Writes the do-this-now list and complaint draft" },
  { id: "pii", name: "PII Guard", blurb: "Masks the victim's identifiers" },
];

export type Verdict = "SCAM" | "SUSPICIOUS" | "LIKELY SAFE";
export type Lang = "en" | "hi";

export interface PlaybookPattern {
  id: string;
  name_en: string;
  name_hi: string;
  markers: string[];
  ask: string;
  severity: number;
}

export interface Fact {
  id: string;
  claim_en: string;
  claim_hi: string;
  fact_en: string;
  fact_hi: string;
  keywords: string[];
  source_name: string;
  source_url: string;
}

export interface Evidence {
  quote: string;
  kind: "flag" | "safe";
  why_en: string;
  why_hi: string;
  fact_id: string | null;
}

export interface ActionItem {
  title_en: string;
  title_hi: string;
  detail_en: string;
  detail_hi: string;
}

export interface ComplaintDraft {
  incident_datetime: string;
  mode_of_contact: string;
  amount_lost: string;
  narrative: string;
}

/** Raw (pre-PII-guard) outputs of each agent. Live Gemini and cached demo data share these shapes. */
export interface IntakeOut {
  transcript: string;
  language: string;
}
export interface PatternOut {
  pattern_ids: string[];
}
export interface ClaimCheck {
  quote: string;
  fact_id: string;
}
export interface VerifyOut {
  claims: ClaimCheck[];
}
export interface ScoreOut {
  score: number;
  confidence: number;
  summary_en: string;
  summary_hi: string;
  evidence: Evidence[];
}
export interface ActionOut {
  actions: ActionItem[];
  complaint: { en: ComplaintDraft; hi: ComplaintDraft } | null;
}

/** The single structured result of the one live model call (all agent sections together). */
export interface FullOut {
  pattern_ids: string[];
  claims: ClaimCheck[];
  score: number;
  confidence: number;
  summary_en: string;
  summary_hi: string;
  evidence: Evidence[];
  actions: ActionItem[];
  complaint: { en: ComplaintDraft; hi: ComplaintDraft } | null;
  /** Only present when an output language other than EN/HI was requested from the live model. */
  summary_local?: string;
  actions_local?: { title: string; detail: string }[];
}
/** Sections of the single result, revealed in this order as they are parsed. */
export type SectionId = "pattern" | "verifier" | "scorer" | "action";

export interface Suspects {
  phones: string[];
  upi_ids: string[];
  urls: string[];
}

export interface AnalysisResult {
  /** Present when the input tried to manipulate AI checkers (prompt-injection pre-scan). */
  injection?: { detected: true; signals: { label_en: string; label_hi: string; quote: string }[] };
  mode: "demo" | "live";
  sample_id: string | null;
  language: string;
  transcript: string;
  verdict: Verdict;
  score: number;
  confidence: number;
  summary_en: string;
  summary_hi: string;
  patterns: { id: string; name_en: string; name_hi: string }[];
  evidence: Evidence[];
  quotes_verified: number;
  quotes_dropped: number;
  claims: { quote: string; fact: Fact }[];
  facts: Fact[];
  actions: ActionItem[];
  complaint: { en: ComplaintDraft; hi: ComplaintDraft } | null;
  suspects: Suspects;
  pii_masked: number;
  playbook_version: string;
  /** Requested output language code (en, hi, mr, ta, te, bn). */
  output_lang?: string;
  /** Live-mode explanation in a language other than EN/HI. */
  local?: { lang: string; summary: string; actions: { title: string; detail: string }[] };
}

export type StreamEvent =
  | { type: "start"; mode: "demo" | "live" }
  | { type: "step"; agent: AgentId; status: "start" }
  | { type: "step"; agent: AgentId; status: "done"; ms: number; summary: string }
  | { type: "fallback"; reason: string }
  | { type: "result"; data: AnalysisResult }
  | { type: "error"; code: "demo_only" | "ai_unavailable" | "invalid_input"; message: string };

export type PipelineInput =
  | { kind: "text"; text: string; sampleId?: string; outLang?: string }
  | { kind: "audio" | "image"; mimeType: string; data: Buffer; fileName: string; outLang?: string };

/** Analysis-output languages. EN and HI are always in the result; the rest need the live model. */
export const OUT_LANGS = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
] as const;
export const outLangName = (code: string | undefined) => OUT_LANGS.find((l) => l.code === code)?.name;
export const isLocalOutLang = (code: string | undefined) => !!code && code !== "en" && code !== "hi" && OUT_LANGS.some((l) => l.code === code);

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_GUARD_CHUNK_BYTES = 6 * 1024 * 1024;
export const AUDIO_TYPES = ["audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/wav", "audio/x-wav", "audio/wave", "audio/ogg", "audio/webm", "video/webm"];
export const AUDIO_EXTS = ["mp3", "m4a", "wav", "ogg", "webm"];
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp"];
