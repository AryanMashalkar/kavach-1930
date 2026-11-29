import { SIM_CHUNKS, matchSimChunks, simTranscript } from "@/data/simcall";
import { hasLiveKey } from "./config";
import { getPattern } from "./data";
import type { GuardFlag, GuardResponse } from "./guard-types";
import { maskPii } from "./pii";
import { verdictFromScore } from "./pipeline";
import { analyzeChunkLive } from "./providers/gemini-guard";
import { verifyQuotes } from "./quotes";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clampScore = (n: unknown) => Math.min(100, Math.max(0, Math.round(Number.isFinite(Number(n)) ? Number(n) : 0)));

function patternsFor(ids: string[]) {
  return [...new Set(ids)].flatMap((id) => {
    const p = getPattern(id);
    return p && p.id !== "benign_bank_notice" ? [{ id, name_en: p.name_en, name_hi: p.name_hi }] : [];
  });
}

/** Keeps only flags whose quote is a verbatim substring of the transcript (same rule as the Analyze pipeline). */
function verifiedFlags(flags: GuardFlag[], transcript: string): GuardFlag[] {
  return verifyQuotes(flags, transcript).kept;
}

/** Cached chunk-level progression for the scripted call (also the demo-mode behaviour). */
function simulatedResponse(count: number, started: number): GuardResponse {
  const chunk = SIM_CHUNKS[count - 1];
  const transcript = simTranscript(count);
  const cumulative = SIM_CHUNKS.slice(0, count).flatMap((c) => c.flags);
  const flags = verifiedFlags(cumulative, transcript);
  // A SCAM score needs at least one verified red-flag quote, exactly like the Analyze pipeline.
  const score = chunk.score >= 70 && flags.length === 0 ? 55 : chunk.score;
  return {
    mode: "demo",
    simulated: true,
    transcript,
    score,
    verdict: verdictFromScore(score),
    flags,
    patterns: patternsFor(chunk.pattern_ids),
    ms: Date.now() - started,
  };
}

export interface GuardInput {
  transcript: string;
  audio?: { mimeType: string; data: Buffer };
}

/** Analyses one chunk of the rolling transcript. Never throws; failures come back as a note with the previous state intact. */
export async function analyzeGuardChunk(input: GuardInput): Promise<GuardResponse> {
  const started = Date.now();
  const sim = input.audio ? 0 : matchSimChunks(input.transcript);
  if (sim > 0) {
    await sleep(350); // the scripted call keeps a believable per-chunk analysis latency
    return simulatedResponse(sim, started);
  }

  const base: GuardResponse = {
    mode: hasLiveKey() ? "live" : "demo",
    simulated: false,
    transcript: input.transcript,
    score: 0,
    verdict: "LIKELY SAFE",
    flags: [],
    patterns: [],
    ms: 0,
  };

  if (!hasLiveKey()) {
    return { ...base, ms: Date.now() - started, note: "Demo mode: no Gemini key is active, so real call audio is not analysed. Use \"Simulate live scam call\" to see the Guard in action." };
  }

  try {
    const { out, model } = await analyzeChunkLive(input.transcript, input.audio);
    const segment = maskPii(String(out.segment ?? "").trim()).text;
    const transcript = [input.transcript.trim(), segment].filter(Boolean).join("\n");
    const maskedFlags = (out.flags ?? []).map((f) => ({ ...f, quote: maskPii(f.quote).text }));
    const flags = verifiedFlags(maskedFlags, transcript);
    let score = clampScore(out.score);
    if (score >= 70 && flags.length === 0) score = 55;
    return {
      ...base,
      mode: "live",
      model,
      transcript,
      segment,
      score,
      verdict: verdictFromScore(score),
      flags,
      patterns: patternsFor(out.pattern_ids ?? []),
      ms: Date.now() - started,
    };
  } catch (e) {
    console.error("[guard] chunk analysis failed:", (e as Error).message);
    return { ...base, ms: Date.now() - started, note: "The AI service was busy for this chunk. Still listening; the next chunk will be analysed." };
  }
}
