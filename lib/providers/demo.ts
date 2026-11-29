import type { Sample } from "@/data/samples";
import type { Provider } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Serves cached agent outputs for a built-in sample, with a short delay so each step is visible. */
export function createDemoProvider(sample: Sample, stepDelayMs = 700): Provider {
  const pause = (jitter = 0) => sleep(stepDelayMs + jitter);
  return {
    mode: "demo",
    pace: async () => { await sleep(Math.round(stepDelayMs * 0.7)); },
    async intake() {
      await pause(100);
      return sample.intake;
    },
    async pattern() {
      await pause(0);
      return sample.pattern;
    },
    async verify() {
      await pause(150);
      return sample.verify;
    },
    async score() {
      await pause(250);
      return sample.score;
    },
    async act() {
      await pause(100);
      return sample.action;
    },
  };
}
