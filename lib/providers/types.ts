import type { ActionOut, IntakeOut, PatternOut, PipelineInput, ScoreOut, VerifyOut } from "../types";

export interface ScoreContext {
  patternIds: string[];
  claims: { quote: string; fact_id: string }[];
}

/** One implementation per backend (cached demo data, live Gemini). The pipeline is identical for both. */
export interface Provider {
  mode: "demo" | "live";
  intake(input: PipelineInput): Promise<IntakeOut>;
  pattern(transcript: string): Promise<PatternOut>;
  verify(transcript: string, patternIds: string[]): Promise<VerifyOut>;
  score(transcript: string, ctx: ScoreContext): Promise<ScoreOut>;
  act(transcript: string, ctx: ScoreContext & { verdict: string; score: number }): Promise<ActionOut>;
}
