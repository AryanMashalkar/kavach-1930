import type { Metadata } from "next";
import { AnalyzeClient } from "@/components/AnalyzeClient";
import { SAMPLES } from "@/data/samples";
import { playbook } from "@/lib/data";

export const metadata: Metadata = { title: "Analyze a call or message | Kavach-1930" };

export default function AnalyzePage() {
  const samples = SAMPLES.map(({ id, label_en, label_hi, blurb_en, kind }) => ({ id, label_en, label_hi, blurb_en, kind }));
  return <AnalyzeClient samples={samples} playbookVersion={playbook.version} playbookUpdated={playbook.updated} />;
}
