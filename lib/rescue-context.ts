import type { ComplaintDraft, Suspects } from "./types";

const CTX_KEY = "kavach-rescue-ctx";
const STATE_KEY = "kavach-rescue-state";

/** What the Rescue page knows about the scam the user just checked (carried over from the verdict or the Guard alarm). */
export interface RescueContext {
  source: "analysis" | "guard";
  patterns: { name_en: string; name_hi: string }[];
  suspects: Suspects;
  complaint: { en: ComplaintDraft; hi: ComplaintDraft } | null;
}

export function saveRescueContext(ctx: RescueContext) {
  try {
    sessionStorage.setItem(CTX_KEY, JSON.stringify(ctx));
  } catch {
    /* storage unavailable */
  }
}

export function loadRescueContext(): RescueContext | null {
  try {
    const raw = sessionStorage.getItem(CTX_KEY);
    return raw ? (JSON.parse(raw) as RescueContext) : null;
  } catch {
    return null;
  }
}

export interface RescueState {
  amount: string;
  /** datetime-local value, e.g. 2026-11-30T14:05 */
  time: string;
  ticks: Record<string, boolean>;
}

export const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function loadRescueState(): RescueState {
  try {
    const v = JSON.parse(localStorage.getItem(STATE_KEY) ?? "null") as Partial<RescueState> | null;
    if (v && typeof v.time === "string" && v.time) {
      return { amount: typeof v.amount === "string" ? v.amount : "", time: v.time, ticks: v.ticks && typeof v.ticks === "object" ? v.ticks : {} };
    }
  } catch {
    /* fall through to default */
  }
  return { amount: "", time: toLocalInput(new Date()), ticks: {} };
}

export function saveRescueState(s: RescueState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
