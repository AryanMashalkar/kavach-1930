import playbookJson from "@/data/playbook.json";
import factsJson from "@/data/facts.json";
import type { Fact, PlaybookPattern } from "./types";

export const playbook = playbookJson as { version: string; updated: string; patterns: PlaybookPattern[] };
export const factBase = factsJson as { version: string; updated: string; facts: Fact[] };

export const getPattern = (id: string) => playbook.patterns.find((p) => p.id === id);
export const getFact = (id: string | null | undefined) => (id ? factBase.facts.find((f) => f.id === id) : undefined);
