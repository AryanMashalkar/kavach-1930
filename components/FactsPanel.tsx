"use client";

import type { AnalysisResult } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { LinkIcon } from "./icons";

export function FactsPanel({ r }: { r: AnalysisResult }) {
  const { t } = useLang();
  if (r.facts.length === 0) return null;
  return (
    <section aria-label="Facts that debunk the claims" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{r.verdict === "LIKELY SAFE" ? t("facts_back") : t("true_facts")}</h2>
      <ul className="mt-3 space-y-3">
        {r.facts.map((f) => (
          <li key={f.id} data-testid="fact" className="rounded-xl border border-line p-3 text-sm">
            <p className="font-bold">{f.fact_en}</p>
            <p lang="hi" className="mt-1 text-muted">{f.fact_hi}</p>
            <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="tap mt-2 gap-1.5 font-bold text-accent-text underline">
              <LinkIcon width={16} height={16} /> {t("source")}: {f.source_name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
