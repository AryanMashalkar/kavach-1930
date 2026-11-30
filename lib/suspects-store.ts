import type { AnalysisResult } from "./types";

export const SUSPECTS_KEY = "kavach-suspects";

export interface LocalSuspect {
  value: string;
  type: "phone" | "upi" | "url";
  verdict: AnalysisResult["verdict"];
  at: string;
}

export function readSuspects(): LocalSuspect[] {
  try {
    const v = JSON.parse(localStorage.getItem(SUSPECTS_KEY) ?? "[]");
    return Array.isArray(v) ? (v as LocalSuspect[]).filter((s) => s && typeof s.value === "string") : [];
  } catch {
    return [];
  }
}

/** Keeps suspect identifiers from this browser's SCAM/SUSPICIOUS analyses so Lookup can reuse them. */
export function saveSuspects(r: Pick<AnalysisResult, "verdict" | "suspects">) {
  if (r.verdict === "LIKELY SAFE") return;
  try {
    const all = readSuspects();
    const at = new Date().toISOString();
    const add = (type: LocalSuspect["type"], values: string[]) => {
      for (const value of values) {
        const i = all.findIndex((s) => s.value.toLowerCase() === value.toLowerCase() && s.type === type);
        if (i >= 0) all.splice(i, 1);
        all.unshift({ value, type, verdict: r.verdict, at });
      }
    };
    add("phone", r.suspects.phones);
    add("upi", r.suspects.upi_ids);
    add("url", r.suspects.urls);
    localStorage.setItem(SUSPECTS_KEY, JSON.stringify(all.slice(0, 100)));
  } catch {
    /* storage unavailable */
  }
}

/** Adds identifiers (phone, UPI ID, link) captured elsewhere, such as the Decoy chat, so Suspect Lookup flags them. */
export function addSuspects(items: { type: LocalSuspect["type"]; value: string }[]) {
  try {
    const all = readSuspects();
    const at = new Date().toISOString();
    for (const { type, value } of items) {
      const i = all.findIndex((s) => s.value.toLowerCase() === value.toLowerCase() && s.type === type);
      if (i >= 0) all.splice(i, 1);
      all.unshift({ value, type, verdict: "SCAM", at });
    }
    localStorage.setItem(SUSPECTS_KEY, JSON.stringify(all.slice(0, 100)));
  } catch {
    /* storage unavailable */
  }
}
