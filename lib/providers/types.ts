import type { FullOut, IntakeOut, PipelineInput, SectionId } from "../types";

/** Called as each section of the single structured result has been parsed (partial = everything parsed so far). */
export type SectionHandler = (section: SectionId, partial: Partial<FullOut>) => void;

/** One implementation per backend (cached demo data, live Gemini). The pipeline is identical for both. */
export interface Provider {
  mode: "demo" | "live";
  /** Optional pause used by the demo provider so the local PII Guard step is visible. */
  pace?(): Promise<void>;
  /** Normalises audio / image into a transcript. Text input is handled locally with no model call. */
  intake(input: PipelineInput): Promise<IntakeOut>;
  /** ONE structured call returning pattern match, claim checks, score, quotes, actions and bilingual complaint. */
  analyze(transcript: string, onSection: SectionHandler): Promise<FullOut>;
}
