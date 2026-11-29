export const GEMINI_API_KEY = () => (process.env.GEMINI_API_KEY ?? "").trim();
export const GEMINI_MODEL = () => (process.env.GEMINI_MODEL ?? "").trim() || "gemini-flash-latest";
/** Fast lightweight model tried first for Live Guard chunks. */
export const GUARD_MODEL = () => (process.env.GUARD_MODEL ?? "").trim() || "gemini-3.1-flash-lite";

/** One structured call carries the whole analysis, so it gets a longer per-attempt timeout. */
export const LIVE_STEP_TIMEOUT_MS = 25_000;
/** Whole live pipeline budget; after this the sample falls back to cached demo data (route maxDuration is 60s). */
export const LIVE_TOTAL_BUDGET_MS = 50_000;
/** Live Guard chunk calls are short and must feel instant: tight per-attempt timeout and overall budget. */
export const GUARD_STEP_TIMEOUT_MS = 8_000;
export const GUARD_TOTAL_BUDGET_MS = 14_000;

/** Models tried in order: GEMINI_MODEL first, then these fallbacks. */
export const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
export const modelChain = () => [...new Set([GEMINI_MODEL(), ...FALLBACK_MODELS])];
/** Guard chain: lightweight model first, then the main models. */
export const guardModelChain = () => [...new Set([GUARD_MODEL(), GEMINI_MODEL(), ...FALLBACK_MODELS])];

/** KAVACH_DEMO_MODE=1 forces Demo mode even when a key is present. */
export const demoForced = () => ["1", "true", "yes"].includes((process.env.KAVACH_DEMO_MODE ?? "").trim().toLowerCase());
export const hasLiveKey = () => GEMINI_API_KEY().length > 0 && !demoForced();
