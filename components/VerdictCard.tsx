"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { saveRescueContext } from "@/lib/rescue-context";
import type { AnalysisResult, Verdict } from "@/lib/types";
import { ExplainParents } from "./ExplainParents";
import { AlertIcon, CheckCircleIcon, CheckIcon, WarnIcon } from "./icons";
import { RiskMeter } from "./RiskMeter";

const STYLE: Record<Verdict, { color: string; soft: string; Icon: typeof AlertIcon; hi: string }> = {
  SCAM: { color: "text-scam", soft: "bg-scam-soft", Icon: AlertIcon, hi: "यह ठगी है" },
  SUSPICIOUS: { color: "text-warn", soft: "bg-warn-soft", Icon: WarnIcon, hi: "संदिग्ध" },
  "LIKELY SAFE": { color: "text-safe", soft: "bg-safe-soft", Icon: CheckCircleIcon, hi: "शायद सुरक्षित" },
};

export function VerdictCard({ r }: { r: AnalysisResult }) {
  const s = STYLE[r.verdict];
  const { t } = useLang();
  const risky = r.verdict !== "LIKELY SAFE";
  const parentsText = [r.summary_hi, ...r.actions.slice(0, 2).map((a) => a.title_hi)].join(" ");
  const toRescue = () =>
    saveRescueContext({
      source: "analysis",
      patterns: r.patterns.map((p) => ({ name_en: p.name_en, name_hi: p.name_hi })),
      suspects: r.suspects,
      complaint: r.complaint,
    });
  return (
    <section aria-label="Verdict" className="card overflow-hidden rise">
      <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5 ${s.soft}`}>
        <div className={`flex items-center gap-3 ${s.color}`}>
          <s.Icon width={34} height={34} />
          <div>
            <p data-testid="verdict-label" className="text-2xl font-extrabold leading-none tracking-tight">
              {r.verdict}
            </p>
            <p lang="hi" className="mt-1 text-base font-bold">{s.hi}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.mode === "demo" && (
            <span data-testid="demo-badge" title="This is a cached result for a built-in fictional sample" className="rounded-full border border-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-accent-text">
              {t("demo_mode")}
            </span>
          )}
          <span data-testid="quotes-verified" className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-extrabold text-ink">
            <CheckIcon width={14} height={14} className="text-safe" />
            <span className="num">{r.quotes_verified}</span> {t("quotes_verified")}
          </span>
        </div>
      </div>

      <div className="grid gap-5 p-4 sm:grid-cols-[240px_1fr] sm:p-5">
        <div>
          <RiskMeter score={r.score} />
          <p className="mt-3 text-sm text-muted">
            {t("confidence")} <span className="num font-bold text-ink">{Math.round(r.confidence * 100)}%</span>
          </p>
        </div>
        <div>
          <p className="text-base font-semibold">{r.summary_en}</p>
          <p lang="hi" className="mt-2 text-base text-muted">{r.summary_hi}</p>
          {r.patterns.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{r.patterns.length > 1 ? t("pattern_many") : t("pattern_one")}</p>
              <ul className="mt-2 space-y-2">
                {r.patterns.map((p) => (
                  <li key={p.id} data-testid="pattern" className="rounded-xl border border-line bg-bg p-2.5 text-sm">
                    <span className="font-bold">{p.name_en}</span>
                    <span lang="hi" className="block text-muted">{p.name_hi}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="no-print mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {risky && (
              <Link href="/rescue" onClick={toRescue} data-testid="sent-money" className="btn btn-primary">
                {t("sent_money")}
              </Link>
            )}
            <ExplainParents text={parentsText} />
          </div>
        </div>
      </div>
    </section>
  );
}
