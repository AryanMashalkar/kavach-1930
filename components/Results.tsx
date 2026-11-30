"use client";

import { useState } from "react";
import type { AnalysisResult } from "@/lib/types";
import { ActionsList } from "./ActionsList";
import { fromAnalysis } from "@/lib/complaint";
import { useLang } from "@/lib/i18n";
import { ComplaintView } from "./ComplaintView";
import { FamilyShield } from "./FamilyShield";
import { FactsPanel } from "./FactsPanel";
import { FlagsList } from "./FlagsList";
import { TranscriptView } from "./TranscriptView";
import { VerdictCard } from "./VerdictCard";
import { LocalOutputCard } from "./LocalOutputCard";

export function Results({ r }: { r: AnalysisResult }) {
  const [active, setActive] = useState<number | null>(null);
  const { t } = useLang();
  const complaint = fromAnalysis(r);
  const risky = r.verdict !== "LIKELY SAFE";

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
      <div className="no-print space-y-4">
        <VerdictCard r={r} />
        <LocalOutputCard r={r} />
        {risky && (
          <FamilyShield
            info={{ verdict: r.verdict, score: r.score, summary_en: r.summary_en, summary_hi: r.summary_hi, suspects: r.suspects }}
          />
        )}
        <FlagsList r={r} activeIndex={active} onSelect={select} />
        <TranscriptView transcript={r.transcript} evidence={r.evidence} activeIndex={active} />
        <FactsPanel r={r} />
        <ActionsList actions={r.actions} safe={!risky} />
      </div>
      {complaint ? (
        <ComplaintView base={complaint} filenameBase={`kavach-complaint-${r.sample_id ?? "check"}`} />
      ) : (
        <section aria-label="Complaint draft" className="no-print card p-4 sm:p-5">
          <h2 className="text-lg font-extrabold">{t("c_title")}</h2>
          <p className="mt-2 text-sm text-muted">{t("c_none_needed")}</p>
        </section>
      )}
    </div>
  );
}
