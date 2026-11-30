import { FALLBACK_MODELS } from "./config";

/** Shown on /architecture: the configured model first (GEMINI_MODEL), then the built-in fallbacks. */
export const GEMINI_FALLBACKS = ["GEMINI_MODEL (env)", ...FALLBACK_MODELS];
