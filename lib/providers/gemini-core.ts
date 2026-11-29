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

/** Models that recently failed transiently are tried last for a while, so later requests skip an overloaded model fast. */
const unhealthyUntil = new Map<string, number>();
const UNHEALTHY_MS = 120_000;
export const markHealthy = (model: string) => unhealthyUntil.delete(model);
export const markUnhealthy = (model: string) => unhealthyUntil.set(model, Date.now() + UNHEALTHY_MS);
export function orderByHealth(chain: string[]): string[] {
  const now = Date.now();
  const healthy = chain.filter((m) => (unhealthyUntil.get(m) ?? 0) <= now);
  return [...healthy, ...chain.filter((m) => !healthy.includes(m))];
}

export interface Attempt {
  model: string;
  /** True for the last model in the chain: it may use all of the remaining budget. */
  isLast: boolean;
  remainingMs: number;
}

/** Per-attempt timeout: capped for early models so a hung one cannot eat the whole budget. */
export const attemptTimeout = (a: Attempt, cap: number) => Math.max(1000, a.isLast ? a.remainingMs : Math.min(cap, a.remainingMs));

/**
 * Tries each model in turn until `attempt` resolves. A 429/503 gets one short retry on the same model;
 * a timeout or any other error moves straight to the next model. The deadline bounds the whole chain.
 */
export async function runChain<T>(chain: string[], deadline: number, label: string, attempt: (a: Attempt) => Promise<T>): Promise<{ value: T; model: string }> {
  const ordered = orderByHealth(chain);
  let lastError: unknown;
  for (let i = 0; i < ordered.length; i++) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 1000) throw new Error(`${label}: live time budget exhausted`);
      try {
        const value = await attempt({ model: ordered[i], isLast: i === ordered.length - 1, remainingMs });
        markHealthy(ordered[i]);
        return { value, model: ordered[i] };
      } catch (e) {
        lastError = e;
        const msg = String((e as Error)?.message ?? e);
        const timedOut = /timed out|abort/i.test(msg);
        if (isTransient(e) || timedOut) markUnhealthy(ordered[i]);
        if (timedOut || !isTransient(e) || tryNo === 1) break;
        await sleep(800);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`${label} failed`);
}
