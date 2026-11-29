import { GoogleGenAI, type Schema } from "@google/genai";
import { GEMINI_API_KEY } from "../config";

export const isTransient = (e: unknown) =>
  /(429|500|502|503|504)|overload|high demand|unavailable|rate|quota|resource_exhausted|timed out/i.test(String((e as Error)?.message ?? e));

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const createClient = () => new GoogleGenAI({ apiKey: GEMINI_API_KEY() });

export const BASE_RULES = `You are part of Kavach-1930, a scam-detection system protecting Indian families from "digital arrest" and UPI scams. Input may be Hindi, English or Hinglish. Return only JSON matching the schema. Never invent facts. All "quote" fields MUST be copied character for character from the transcript.`;

export interface CallOptions {
  ai: GoogleGenAI;
  model: string;
  label: string;
  system: string;
  parts: object[];
  schema: Schema;
  timeoutMs: number;
  maxOutputTokens?: number;
}

export function requestConfig(o: CallOptions, signal: AbortSignal) {
  return {
    systemInstruction: `${BASE_RULES}\n${o.system}`,
    responseMimeType: "application/json",
    responseSchema: o.schema,
    temperature: 0.1,
    abortSignal: signal,
    ...(o.maxOutputTokens ? { maxOutputTokens: o.maxOutputTokens } : {}),
  };
}

/**
 * Tries each model in the chain (one short retry on transient errors) until `attempt` resolves.
 * Non-transient errors move to the next model immediately; the deadline bounds the whole chain.
 */
export async function runChain<T>(chain: string[], deadline: number, label: string, attempt: (model: string, index: number) => Promise<T>, start = 0): Promise<{ value: T; index: number }> {
  let lastError: unknown;
  for (let i = start; i < chain.length; i++) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      if (Date.now() >= deadline) throw new Error(`${label}: live time budget exhausted`);
      try {
        return { value: await attempt(chain[i], i), index: i };
      } catch (e) {
        lastError = e;
        if (!isTransient(e) || tryNo === 1) break;
        await sleep(800);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`${label} failed`);
}
