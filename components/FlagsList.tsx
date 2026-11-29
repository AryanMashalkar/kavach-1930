"use client";

import type { AnalysisResult } from "@/lib/types";
import { getFactById } from "@/lib/facts-client";
import { useLang } from "@/lib/i18n";
import { LinkIcon } from "./icons";

interface Props {
  r: AnalysisResult;
  activeIndex: number | null;
  onSelect: (index: number) => void;
}

export function FlagsList({ r, activeIndex, onSelect }: Props) {
  const safe = r.verdict === "LIKELY SAFE";
  const { t } = useLang();
  return (
    <section aria-label={safe ? "Reassuring signals" : "Red flags"} className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{safe ? t("why_safe") : t("red_flags")}</h2>
      <p className="mt-1 text-sm text-muted">{t("tap_hint")}</p>
      {r.evidence.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{t("no_evidence")}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {r.evidence.map((e, i) => {
            const open = activeIndex === i;
            const fact = getFactById(r, e.fact_id);
            return (
              <li key={i} className={`rounded-xl border ${open ? "border-accent bg-surface-2" : "border-line"}`}>
                <button
                  type="button"
                  data-testid="flag"
                  aria-expanded={open}
                  onClick={() => onSelect(i)}
                  className="flex min-h-12 w-full items-start gap-3 p-3 text-left"
                >
                  <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${e.kind === "safe" ? "bg-safe" : "bg-scam"}`} aria-hidden />
                  <span className="font-semibold">&ldquo;{e.quote}&rdquo;</span>
                </button>
                {open && (
                  <div data-testid="flag-detail" className="space-y-2 border-t border-line px-3 pb-3 pt-2 text-sm">
                    <p>{e.why_en}</p>
                    <p lang="hi" className="text-muted">{e.why_hi}</p>
                    {fact && (
                      <div className="rounded-lg bg-bg p-2.5">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-accent-text">{e.kind === "safe" ? t("consistent_with") : t("the_fact")}</p>
                        <p className="mt-1">{fact.fact_en}</p>
                        <p lang="hi" className="mt-1 text-muted">{fact.fact_hi}</p>
                        <a href={fact.source_url} target="_blank" rel="noopener noreferrer" className="tap mt-2 gap-1.5 font-bold text-accent-text underline">
                          <LinkIcon width={16} height={16} /> {fact.source_name}
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
