import type { Metadata } from "next";
import { ConsoleClient, type TriagedCase } from "@/components/ConsoleClient";
import { CONSOLE_CASES } from "@/data/console-cases";
import { triageText } from "@/lib/triage";

export const metadata: Metadata = { title: "Fraud-team Console | Kavach-1930", description: "A bank analyst view: flagged calls and messages auto-triaged by Kavach, with approve, escalate and false-positive actions." };

export default function ConsolePage() {
  // Each seeded case is run through the same offline triage the API uses in demo mode.
  const cases: TriagedCase[] = CONSOLE_CASES.map((c) => ({ ...c, triage: triageText(c.text) }));
  return <ConsoleClient cases={cases} />;
}
