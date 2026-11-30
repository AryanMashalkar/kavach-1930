import type { Metadata } from "next";
import { DevelopersClient } from "@/components/DevelopersClient";
import { fromTriage } from "@/lib/api-format";
import { playbook } from "@/lib/data";
import { triageText } from "@/lib/triage";

export const metadata: Metadata = { title: "Developers: Kavach API | Kavach-1930", description: "Screen suspicious calls and messages with one JSON call. Sandbox key, curl example, request and response reference." };

const EXAMPLE = "This is Inspector Rao from the CBI cyber cell. You are under digital arrest. Do not tell anyone. Transfer your savings to the RBI safe account for verification now.";

export default function DevelopersPage() {
  // The documented response is a real response produced by the same code path, not hand-written.
  const sample = JSON.stringify(fromTriage(triageText(EXAMPLE), "req_a1b2c3d4", `${playbook.version} (${playbook.updated})`), null, 2);
  return <DevelopersClient sampleResponse={sample} />;
}
