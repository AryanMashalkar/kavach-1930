import type { AnalysisResult, Fact } from "./types";

/** Facts travel inside the result, so the client never imports the full fact base. */
export function getFactById(r: AnalysisResult, id: string | null): Fact | undefined {
  return id ? r.facts.find((f) => f.id === id) : undefined;
}
