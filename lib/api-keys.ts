/** Public sandbox key, documented on /developers. It only reaches the rate-limited demo API. */
export const SANDBOX_API_KEY = "demo_kavach_sandbox_2036";

/** Extra keys can be supplied with KAVACH_API_KEYS (comma-separated). Only demo_ prefixed keys are accepted. */
export function validKeys(): string[] {
  const extra = (process.env.KAVACH_API_KEYS ?? "").split(",").map((k) => k.trim()).filter((k) => k.startsWith("demo_"));
  return [SANDBOX_API_KEY, ...extra];
}

export type KeyCheck = { ok: true; key: string } | { ok: false; reason: "missing" | "invalid" };

export function checkApiKey(header: string | null): KeyCheck {
  const key = (header ?? "").trim();
  if (!key) return { ok: false, reason: "missing" };
  return validKeys().includes(key) ? { ok: true, key } : { ok: false, reason: "invalid" };
}
