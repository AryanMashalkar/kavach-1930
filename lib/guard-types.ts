import type { SimFlag } from "@/data/simcall";
import type { Verdict } from "./types";

export type GuardFlag = SimFlag;

/** Response of POST /api/guard for one analysed chunk of the rolling transcript. */
export interface GuardResponse {
  mode: "demo" | "live";
  /** Model that produced this result (live only). */
  model?: string;
  /** Set when the chunk is part of the scripted simulation. */
  simulated: boolean;
  /** Full rolling transcript after this chunk (masked). */
  transcript: string;
  /** Transcribed text of the audio chunk (live mic only). */
  segment?: string;
  score: number;
  verdict: Verdict;
  /** Cumulative flags for the whole rolling transcript; every quote is a verbatim substring of `transcript`. */
  flags: GuardFlag[];
  patterns: { id: string; name_en: string; name_hi: string }[];
  /** Human-readable note, e.g. why a mic chunk was not analysed. */
  note?: string;
  ms: number;
}

export const GUARD_MIN_ALARM_SCORE = 70;
