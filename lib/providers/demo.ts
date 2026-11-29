import type { Sample } from "@/data/samples";
import type { FullOut } from "../types";
import type { Provider } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Serves cached agent outputs for a built-in sample, revealing each section with a short delay so every step is visible. */
export function createDemoProvider(sample: Sample, stepDelayMs = 700): Provider {
  return {
    mode: "demo",
    pace: async () => { await sleep(Math.round(stepDelayMs * 0.7)); },
    async intake() {
      await sleep(stepDelayMs + 100);
      return sample.intake;
    },
    async analyze(_transcript, onSection) {
      const full: FullOut = {
        pattern_ids: sample.pattern.pattern_ids,
        claims: sample.verify.claims,
        ...sample.score,
        actions: sample.action.actions,
        complaint: sample.action.complaint,
      };
      await sleep(stepDelayMs);
      onSection("pattern", { pattern_ids: full.pattern_ids });
      await sleep(stepDelayMs + 150);
      onSection("verifier", { pattern_ids: full.pattern_ids, claims: full.claims });
      await sleep(stepDelayMs + 250);
      onSection("scorer", { ...full, actions: undefined, complaint: undefined });
      await sleep(stepDelayMs + 100);
      onSection("action", full);
      return full;
    },
  };
}
