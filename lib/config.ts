export const GEMINI_API_KEY = () => (process.env.GEMINI_API_KEY ?? "").trim();
export const GEMINI_MODEL = () => (process.env.GEMINI_MODEL ?? "").trim() || "gemini-flash-latest";
export const LIVE_STEP_TIMEOUT_MS = 20_000;
/** Whole live pipeline budget; after this the sample falls back to cached demo data (route maxDuration is 60s). */
export const LIVE_TOTAL_BUDGET_MS = 50_000;

/** Models tried in order: GEMINI_MODEL first, then these fallbacks. */
export const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
export const modelChain = () => [...new Set([GEMINI_MODEL(), ...FALLBACK_MODELS])];

/** KAVACH_DEMO_MODE=1 forces Demo mode even when a key is present. */
export const demoForced = () => ["1", "true", "yes"].includes((process.env.KAVACH_DEMO_MODE ?? "").trim().toLowerCase());
export const hasLiveKey = () => GEMINI_API_KEY().length > 0 && !demoForced();
