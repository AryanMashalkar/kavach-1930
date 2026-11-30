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
  /** Aborted when this attempt times out, loses the race, or the total budget ends. Pass it to the model call. */
  signal: AbortSignal;
  remainingMs: number;
  /** Call on the first streamed token: it cancels the pending hedge, because this model is clearly alive. */
  progress: () => void;
}

export interface HedgeOptions {
  /** Start the next model in parallel when no first token or response arrives within this time. */
  hedgeMs: number;
  /** Per-attempt cap (the last model in the chain may use the whole remaining budget). */
  capMs: number;
}

/**
 * Hedged race. The primary model starts immediately. If it has produced nothing after `hedgeMs`, or fails,
 * the next model in the chain starts in parallel; the first attempt that resolves (attempts only resolve with a
 * parsed, structured result) wins and every other attempt is aborted. The deadline bounds the whole race.
 */
export function runHedged<T>(
  chain: string[],
  deadline: number,
  label: string,
  attempt: (a: Attempt) => Promise<T>,
  opts: HedgeOptions,
): Promise<{ value: T; model: string }> {
  const ordered = orderByHealth(chain);
  return new Promise((resolve, reject) => {
    const controllers = new Set<AbortController>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let next = 0;
    let pending = 0;
    let settled = false;
    let lastError: unknown;
    let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(hedgeTimer);
      timers.forEach(clearTimeout);
      controllers.forEach((c) => c.abort());
      fn();
    };

    const armHedge = () => {
      clearTimeout(hedgeTimer);
      if (next < ordered.length) hedgeTimer = setTimeout(launch, opts.hedgeMs);
    };

    function launch() {
      if (settled || next >= ordered.length) return;
      const remainingMs = deadline - Date.now();
      if (remainingMs < 500) {
        if (pending === 0) finish(() => reject(new Error(`${label}: live time budget exhausted`)));
        return;
      }
      const model = ordered[next];
      const isLast = next === ordered.length - 1;
      next++;
      pending++;
      const controller = new AbortController();
      controllers.add(controller);
      const ms = Math.max(500, isLast ? remainingMs : Math.min(opts.capMs, remainingMs));
      const timer = setTimeout(() => controller.abort(new Error(`${label} timed out`)), ms);
      timers.add(timer);
      armHedge();
      let result: Promise<T>;
      try {
        result = attempt({ model, signal: controller.signal, remainingMs: ms, progress: () => clearTimeout(hedgeTimer) });
      } catch (e) {
        result = Promise.reject(e);
      }
      result.then(
        (value) => {
          markHealthy(model);
          finish(() => resolve({ value, model }));
        },
        (e) => {
          clearTimeout(timer);
          if (settled) return;
          pending--;
          lastError = e;
          const msg = String((e as Error)?.message ?? e);
          if (isTransient(e) || /timed out|abort/i.test(msg)) markUnhealthy(model);
          if (next < ordered.length) launch();
          else if (pending === 0) finish(() => reject(lastError instanceof Error ? lastError : new Error(`${label} failed`)));
        },
      );
    }

    const budgetTimer = setTimeout(() => finish(() => reject(lastError instanceof Error ? lastError : new Error(`${label}: live time budget exhausted`))), Math.max(0, deadline - Date.now()));
    timers.add(budgetTimer);
    launch();
  });
}
