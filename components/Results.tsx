"use client";

import { useState } from "react";
import type { AnalysisResult } from "@/lib/types";
import { ActionsList } from "./ActionsList";
import { ComplaintCard } from "./ComplaintCard";
import { FactsPanel } from "./FactsPanel";
import { FlagsList } from "./FlagsList";
import { TranscriptView } from "./TranscriptView";
import { VerdictCard } from "./VerdictCard";

export function Results({ r }: { r: AnalysisResult }) {
  const [active, setActive] = useState<number | null>(null);

  const select = (i: number) => {
    setActive(i);
    const el = document.getElementById(`quote-${i}`);
    if (el) {
      el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      el.focus({ preventScroll: true });
    }
  };

  return (
    <div className="space-y-4" data-testid="results" data-sample={r.sample_id ?? ""}>
      <VerdictCard r={r} />
      <FlagsList r={r} activeIndex={active} onSelect={select} />
      <TranscriptView transcript={r.transcript} evidence={r.evidence} activeIndex={active} />
      <FactsPanel r={r} />
      <ActionsList actions={r.actions} safe={r.verdict === "LIKELY SAFE"} />
      <ComplaintCard r={r} />
    </div>
  );
}
