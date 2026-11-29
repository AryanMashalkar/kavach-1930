import type { Verdict } from "./types";

const KEY = "kavach-impact";
/** 2024 average reported loss per incident: Rs 22,845.73 crore over 36,37,288 incidents (about Rs 62,800). */
export const AVG_LOSS_RS = 62_800;

export interface Impact {
  checks: number;
  scams: number;
}

export function readImpact(): Impact {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Impact> | null;
    return { checks: Math.max(0, Number(v?.checks) || 0), scams: Math.max(0, Number(v?.scams) || 0) };
  } catch {
    return { checks: 0, scams: 0 };
  }
}

/** Counts one completed analysis in this browser. SCAM verdicts also count as a scam caught. */
export function recordCheck(verdict: Verdict) {
  try {
    const cur = readImpact();
    localStorage.setItem(KEY, JSON.stringify({ checks: cur.checks + 1, scams: cur.scams + (verdict === "SCAM" ? 1 : 0) }));
  } catch {
    /* storage unavailable */
  }
}

export const formatRupees = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;
